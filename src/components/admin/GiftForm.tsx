import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { moneyToInput, parseMoney } from '@/lib/money';
import { cleanText, isHttpUrl } from '@/lib/validation';
import { saveProduct } from '@/services/products';
import { uploadImage, validateImageFile } from '@/services/storage';
import type { AdminProduct, Category } from '@/types/domain';

const MAX_STORES = 10;

interface StoreRow {
  key: number;
  storeName: string;
  url: string;
}

interface Props {
  /** Produto em edição (null = novo). */
  editing: AdminProduct | null;
  categories: Category[];
  onSaved: () => void;
  onCancelEdit: () => void;
  onManageCategories: () => void;
}

let rowKey = 0;
const emptyRow = (): StoreRow => ({ key: ++rowKey, storeName: '', url: '' });

/** Formulário de cadastro/edição de presente (produto + imagem + links de lojas). */
export function GiftForm({ editing, categories, onSaved, onCancelEdit, onManageCategories }: Props) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [active, setActive] = useState(true);
  const [price, setPrice] = useState('');
  const [stores, setStores] = useState<StoreRow[]>([emptyRow()]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Preenche o formulário ao começar/terminar uma edição.
  useEffect(() => {
    setError(null);
    if (editing) {
      setName(editing.name);
      setCategoryId(editing.categoryId);
      setDescription(editing.description);
      setImageUrl(editing.imageUrl ?? '');
      setActive(editing.active);
      setPrice(moneyToInput(editing.estimatedPrice));
      setStores(editing.stores.length ? editing.stores.map((s) => ({ key: ++rowKey, ...s })) : [emptyRow()]);
    } else {
      setName(''); setCategoryId(''); setDescription(''); setImageUrl(''); setActive(true); setPrice(''); setStores([emptyRow()]);
    }
    if (fileInput.current) fileInput.current.value = '';
  }, [editing]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return setError(problem);
    setError(null);
    setUploading(true);
    try {
      setImageUrl(await uploadImage(file, 'products'));
    } catch (e) {
      setError(toAppError(e, 'Falha no envio da imagem. Tente novamente.').message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  function updateStore(key: number, patch: Partial<StoreRow>) {
    setStores((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving || uploading) return;

    const cleanName = cleanText(name);
    if (cleanName.length < 2) return setError('Informe o nome do presente.');
    if (cleanName.length > 120) return setError('O nome do presente deve ter no máximo 120 caracteres.');
    if (!categoryId) return setError('Escolha uma categoria.');
    const img = imageUrl.trim();
    if (img && !isHttpUrl(img)) return setError('A URL da imagem deve começar com http:// ou https://.');
    if (description.trim().length > 500) return setError('A descrição deve ter no máximo 500 caracteres.');
    const parsedPrice = parseMoney(price);
    if (parsedPrice === 'invalid') return setError('Preço estimado inválido. Use apenas números, por exemplo 129,90.');

    const finalStores: { storeName: string; url: string }[] = [];
    for (const row of stores) {
      const storeName = cleanText(row.storeName);
      const url = row.url.trim();
      if (!storeName && !url) continue;
      if (!storeName || !url) return setError('Preencha o nome e o link de cada loja, ou remova a linha.');
      if (!isHttpUrl(url)) return setError(`O link da loja "${storeName}" deve começar com http:// ou https://.`);
      finalStores.push({ storeName, url });
    }

    setSaving(true);
    setError(null);
    try {
      await saveProduct({
        id: editing?.id ?? null,
        name: cleanName,
        description: description.trim(),
        categoryId,
        imageUrl: img || null,
        active,
        estimatedPrice: parsedPrice,
        stores: finalStores,
      });
      toast.success(editing ? 'Presente atualizado.' : 'Presente cadastrado.');
      onSaved();
    } catch (err) {
      setError(toAppError(err, 'Não foi possível salvar o presente.').message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="gift-form-title" className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6">
      <h2 id="gift-form-title" className="font-headline text-headline-md text-light-on-surface mb-5">
        {editing ? 'Editar presente' : 'Novo presente'}
      </h2>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="gift-name" className={field.label}>Nome do produto *</label>
          <input id="gift-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={field.input} placeholder="Ex.: Jogo de panelas antiaderente" />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="gift-category" className={field.label}>Categoria *</label>
            <button type="button" onClick={onManageCategories} className="font-label text-label-sm text-light-primary hover:underline">Gerenciar categorias</button>
          </div>
          <select id="gift-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={field.input}>
            <option value="">Selecione…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="gift-price" className={field.label}>Preço estimado <span className="text-light-outline font-normal">(opcional)</span></label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-body text-body-md text-light-outline pointer-events-none" aria-hidden="true">R$</span>
            <input
              id="gift-price" type="text" inputMode="decimal" autoComplete="off" value={price}
              onChange={(e) => setPrice(e.target.value)} placeholder="0,00" aria-describedby="gift-price-hint"
              className={`${field.input} pl-11 tabular-nums`}
            />
          </div>
          <p id="gift-price-hint" className={field.hint}>Valor aproximado, em reais. Os convidados podem ordenar e filtrar a lista por ele.</p>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="gift-desc" className={field.label}>Descrição <span className="text-light-outline font-normal">(opcional)</span></label>
          <textarea id="gift-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={500} className={field.input} placeholder="Detalhes que ajudem na escolha: tamanho, cor, quantidade…" />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className={field.label}>Imagem <span className="text-light-outline font-normal">(opcional)</span></span>
          <div className="flex items-center gap-gutter-md">
            <div className="w-20 h-20 rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
              {imageUrl && isHttpUrl(imageUrl) ? (
                <img src={imageUrl} alt="Pré-visualização do presente" className="w-full h-full object-cover" />
              ) : (
                <Icon name="image" className="text-[28px] text-light-outline" />
              )}
            </div>
            <div className="flex flex-col items-start gap-gutter-xs min-w-0">
              <label className="inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md cursor-pointer hover:bg-light-surface-container focus-within:outline focus-within:outline-2 focus-within:outline-light-primary">
                <Icon name="upload_file" className="text-[18px]" />
                <span>{uploading ? 'Enviando…' : 'Enviar foto'}</span>
                <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={uploading} onChange={(e) => void handleFile(e.target.files?.[0])} />
              </label>
              {imageUrl && (
                <button type="button" onClick={() => setImageUrl('')} className="font-label text-label-sm text-light-error hover:underline">Remover imagem</button>
              )}
            </div>
          </div>
          <label htmlFor="gift-image-url" className={`${field.hint} mt-1`}>Ou cole a URL de uma imagem</label>
          <input id="gift-image-url" type="url" inputMode="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={field.input} placeholder="https://…" />
        </div>

        <fieldset className="flex flex-col gap-gutter-sm">
          <legend className={`${field.label} mb-1`}>Onde encontrar <span className="text-light-outline font-normal">(links de lojas, opcional)</span></legend>
          {stores.map((row, i) => (
            <div key={row.key} className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-xs items-center">
              <input aria-label={`Nome da loja ${i + 1}`} value={row.storeName} onChange={(e) => updateStore(row.key, { storeName: e.target.value })} maxLength={60} placeholder="Loja" className={`${field.input} sm:col-span-4`} />
              <input aria-label={`Link da loja ${i + 1}`} type="url" inputMode="url" value={row.url} onChange={(e) => updateStore(row.key, { url: e.target.value })} placeholder="https://…" className={`${field.input} sm:col-span-7`} />
              <button
                type="button" aria-label={`Remover loja ${i + 1}`}
                onClick={() => setStores((rows) => (rows.length === 1 ? [emptyRow()] : rows.filter((r) => r.key !== row.key)))}
                className={`${btn.icon} sm:col-span-1 justify-self-end text-light-error hover:bg-light-error-container/50`}
              >
                <Icon name="delete" className="text-[18px]" />
              </button>
            </div>
          ))}
          {stores.length < MAX_STORES && (
            <button type="button" onClick={() => setStores((rows) => [...rows, emptyRow()])} className="self-start inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline">
              <Icon name="add" className="text-[18px]" /> Adicionar loja
            </button>
          )}
        </fieldset>

        <label className="flex items-start gap-gutter-sm cursor-pointer">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="mt-1 rounded border-light-outline-variant text-light-primary focus:ring-light-primary" />
          <span>
            <span className={field.label}>Visível para os convidados</span>
            <span className={`${field.hint} block`}>Desmarque para ocultar o presente da lista sem apagá-lo.</span>
          </span>
        </label>

        {error && <p role="alert" className={field.error}>{error}</p>}

        <div className="flex items-center gap-gutter-sm pt-1">
          <button type="submit" disabled={saving || uploading} className={btn.primary}>
            {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar presente'}
          </button>
          {editing && <button type="button" onClick={onCancelEdit} className={btn.ghost}>Cancelar edição</button>}
        </div>
      </form>
    </section>
  );
}

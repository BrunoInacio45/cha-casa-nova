import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { useToast } from '@/contexts/ToastContext';
import { toAppError } from '@/lib/errors';
import { cleanText } from '@/lib/validation';
import { createCategory, deleteCategory, renameCategory } from '@/services/categories';
import type { Category } from '@/types/domain';

interface Props {
  open: boolean;
  categories: Category[];
  /** Quantos produtos usam cada categoria (id → total). */
  usage: Map<string, number>;
  onClose: () => void;
  onChanged: () => void;
}

/** CRUD de categorias. Excluir categoria com produtos é bloqueado (aqui e no banco). */
export function CategoryManager({ open, categories, usage, onClose, onChanged }: Props) {
  const toast = useToast();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      toast.success(success);
      onChanged();
    } catch (e) {
      setError(toAppError(e, 'Não foi possível concluir a ação.').message);
    } finally {
      setBusy(false);
    }
  }

  function validName(raw: string): string | null {
    const name = cleanText(raw);
    if (name.length < 2) {
      setError('Digite um nome de categoria com pelo menos 2 letras.');
      return null;
    }
    if (name.length > 40) {
      setError('O nome da categoria deve ter no máximo 40 caracteres.');
      return null;
    }
    return name;
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const name = validName(newName);
    if (!name) return;
    await run(async () => {
      await createCategory(name);
      setNewName('');
    }, 'Categoria criada.');
  }

  async function handleRename(id: string) {
    const name = validName(editName);
    if (!name) return;
    await run(async () => {
      await renameCategory(id, name);
      setEditingId(null);
    }, 'Categoria renomeada.');
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy="cat-title" className="max-w-lg">
      <div className="flex flex-col gap-gutter-md">
        <ModalHeader
          id="cat-title" title="Categorias" onClose={onClose}
          description="Organize os presentes por ambiente da casa. Uma categoria com presentes não pode ser excluída."
        />

        <form onSubmit={handleCreate} noValidate className="flex gap-gutter-sm items-end">
          <div className="flex-1 flex flex-col gap-gutter-xs">
            <label htmlFor="cat-new" className={field.label}>Nova categoria</label>
            <input id="cat-new" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} className={field.input} placeholder="Ex.: Jardim" />
          </div>
          <button type="submit" disabled={busy} className={btn.primary}>Adicionar</button>
        </form>

        {error && <p role="alert" className={field.error}>{error}</p>}

        <ul className="divide-y divide-light-outline-variant/40 border border-light-outline-variant/60 rounded-lg max-h-72 overflow-y-auto">
          {categories.length === 0 && <li className="p-4 font-body text-body-md text-light-on-surface-variant">Nenhuma categoria ainda.</li>}
          {categories.map((c) => {
            const count = usage.get(c.id) ?? 0;
            const editing = editingId === c.id;
            return (
              <li key={c.id} className="p-3 flex items-center gap-gutter-sm">
                {editing ? (
                  <>
                    <input
                      aria-label={`Novo nome para ${c.name}`} value={editName} onChange={(e) => setEditName(e.target.value)}
                      maxLength={40} className={`${field.input} flex-1 py-1.5`}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleRename(c.id); } if (e.key === 'Escape') setEditingId(null); }}
                    />
                    <button type="button" disabled={busy} onClick={() => void handleRename(c.id)} className={btn.tonal}>Salvar</button>
                    <button type="button" onClick={() => { setEditingId(null); setError(null); }} className={btn.ghost}>Cancelar</button>
                  </>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-body-md text-light-on-surface truncate">{c.name}</p>
                      <p className="font-label text-label-sm text-light-outline">{count === 0 ? 'Nenhum presente' : count === 1 ? '1 presente' : `${count} presentes`}</p>
                    </div>
                    <button type="button" aria-label={`Renomear ${c.name}`} onClick={() => { setEditingId(c.id); setEditName(c.name); setError(null); }} className={btn.icon}>
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button
                      type="button" disabled={busy || count > 0}
                      aria-label={count > 0 ? `${c.name} não pode ser excluída: tem presentes` : `Excluir ${c.name}`}
                      title={count > 0 ? 'Tem presentes vinculados' : undefined}
                      onClick={() => void run(() => deleteCategory(c.id), 'Categoria excluída.')}
                      className={`${btn.icon} text-light-error hover:bg-light-error-container/50 disabled:opacity-30 disabled:hover:bg-transparent`}
                    >
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}

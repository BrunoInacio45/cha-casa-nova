import { Modal } from '@/components/ui/Modal';
import { ModalHeader } from '@/components/ui/ModalHeader';
import { Icon } from '@/components/ui/Icon';
import { isHttpUrl } from '@/lib/validation';
import type { Store } from '@/types/domain';

interface Props {
  open: boolean;
  onClose: () => void;
  productName: string;
  stores: Store[];
}

/** "Onde encontrar?": links das lojas cadastradas para o produto, abrindo em nova aba. */
export function StoresModal({ open, onClose, productName, stores }: Props) {
  const safeStores = stores.filter((s) => isHttpUrl(s.url));
  return (
    <Modal open={open} onClose={onClose} labelledBy="stores-title">
      <div className="flex flex-col gap-gutter-md">
        <ModalHeader id="stores-title" title="Onde encontrar?" description={productName} onClose={onClose} />
        {safeStores.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant py-4 text-center text-pretty">
            Ainda não indicamos uma loja para este presente. Fique à vontade para escolher onde comprar!
          </p>
        ) : (
          <ul className="flex flex-col gap-gutter-sm">
            {safeStores.map((store) => (
              <li key={store.id}>
                <a
                  href={store.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-lg bg-light-surface-container-low hover:bg-light-surface-container border border-light-outline-variant/50 transition-colors duration-state-change"
                >
                  <span className="font-body text-title-md text-light-on-surface">{store.store_name}</span>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary">
                    Acessar <Icon name="open_in_new" className="text-[16px]" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

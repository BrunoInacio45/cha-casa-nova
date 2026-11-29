import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { btn } from '@/components/ui/styles';
import { formatBRL } from '@/lib/format';
import type { Gift } from '@/types/domain';

interface Props {
  gift: Gift;
  onReserve: (gift: Gift) => void;
  onShowStores: (gift: Gift) => void;
}

/** Card do presente (grade). Reservado continua visível, com o botão desabilitado. */
export function GiftCard({ gift, onReserve, onShowStores }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const reserved = gift.isReserved;

  return (
    <article
      className={`bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg overflow-hidden flex flex-col justify-between transition-transform duration-state-change ease-state-change ${
        reserved ? '' : 'hover:-translate-y-0.5'
      }`}
    >
      <div>
        {/* Celular/tablet: quadrada. Computador (4 por linha): mais baixa, para a imagem ocupar menos. */}
        <div className="aspect-square lg:aspect-[4/3] bg-light-surface-container-low overflow-hidden relative">
          {gift.imageUrl && !imageFailed ? (
            <img
              src={gift.imageUrl}
              alt={gift.name}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              className={`w-full h-full object-cover ${reserved ? 'grayscale-[25%] opacity-80' : ''}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-light-outline" role="img" aria-label={gift.name}>
              <Icon name="redeem" className="text-[40px]" />
            </div>
          )}
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-light-surface/90 text-light-on-surface-variant font-label text-label-sm border border-light-outline-variant/50">
            {gift.categoryName}
          </span>
        </div>
        <div className="p-4 flex flex-col gap-gutter-xs">
          <h3 className="font-body text-title-md text-light-on-surface">{gift.name}</h3>
          {gift.description && (
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">{gift.description}</p>
          )}
          {gift.estimatedPrice !== null && (
            <p className="font-body text-body-md text-light-on-surface mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-semibold tabular-nums">{formatBRL(gift.estimatedPrice)}</span>
              <span className="text-light-outline font-label text-label-sm whitespace-nowrap">preço estimado</span>
            </p>
          )}
        </div>
      </div>
      <footer className="px-4 pb-4 pt-2 flex flex-col gap-gutter-xs">
        {reserved ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-3 rounded-full bg-light-surface-container-high text-light-on-surface-variant font-label text-label-md cursor-not-allowed"
          >
            {gift.isMine ? 'Você vai levar ❤️' : 'Já escolhido ❤️'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onReserve(gift)}
            className="w-full py-2.5 px-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
          >
            Vou levar!
            <span className="sr-only"> {gift.name}</span>
          </button>
        )}
        <button type="button" onClick={() => onShowStores(gift)} className={btn.soft}>
          Onde encontrar?
          <span className="sr-only"> {gift.name}</span>
        </button>
      </footer>
    </article>
  );
}

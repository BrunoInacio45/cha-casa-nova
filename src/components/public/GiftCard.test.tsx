import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GiftCard } from './GiftCard';
import type { Gift } from '@/types/domain';

const base: Gift = {
  id: 'g1', name: 'Jogo de panelas', description: 'Antiaderente', imageUrl: null,
  categoryId: 'c1', categoryName: 'Cozinha', stores: [], isReserved: false, isMine: false, estimatedPrice: null,
};

describe('GiftCard', () => {
  it('disponível: botão "Vou levar!" chama onReserve', () => {
    const onReserve = vi.fn();
    render(<GiftCard gift={base} onReserve={onReserve} onShowStores={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /vou levar/i }));
    expect(onReserve).toHaveBeenCalledWith(base);
  });

  it('reservado por outra pessoa: "Já escolhido ❤️" desabilitado e sem "Vou levar!"', () => {
    render(<GiftCard gift={{ ...base, isReserved: true }} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.getByRole('button', { name: /já escolhido/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /vou levar/i })).toBeNull();
  });

  it('reservado por mim: indica que eu vou levar', () => {
    render(<GiftCard gift={{ ...base, isReserved: true, isMine: true }} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.getByRole('button', { name: /você vai levar/i })).toBeDisabled();
  });

  it('"Onde encontrar?" continua disponível mesmo reservado', () => {
    const onShowStores = vi.fn();
    render(<GiftCard gift={{ ...base, isReserved: true }} onReserve={vi.fn()} onShowStores={onShowStores} />);
    fireEvent.click(screen.getByRole('button', { name: /onde encontrar/i }));
    expect(onShowStores).toHaveBeenCalled();
  });

  it('sem imagem mostra um marcador acessível', () => {
    render(<GiftCard gift={base} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.getByRole('img', { name: 'Jogo de panelas' })).toBeInTheDocument();
  });
});

describe('GiftCard: preço estimado', () => {
  it('mostra o preço formatado em reais', () => {
    render(<GiftCard gift={{ ...base, estimatedPrice: 1299.9 }} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.getByText('R$ 1.299,90')).toBeInTheDocument();
    expect(screen.getByText(/preço estimado/i)).toBeInTheDocument();
  });
  it('sem preço, não mostra nada de preço', () => {
    render(<GiftCard gift={base} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.queryByText(/R\$/)).toBeNull();
    expect(screen.queryByText(/preço estimado/i)).toBeNull();
  });
  it('preço zero aparece como R$ 0,00', () => {
    render(<GiftCard gift={{ ...base, estimatedPrice: 0 }} onReserve={vi.fn()} onShowStores={vi.fn()} />);
    expect(screen.getByText('R$ 0,00')).toBeInTheDocument();
  });
});

import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GiftFiltersBar } from './GiftFiltersBar';
import { DEFAULT_FILTERS, type GiftFilters } from '@/lib/giftFilters';

const categories = [
  { id: 'c1', name: 'Cozinha' },
  { id: 'c2', name: 'Banheiro' },
];

/** Mantém o estado como a página faz, para os componentes controlados reagirem. */
function Harness({ onChangeSpy, onClearSpy, someWithoutPrice = false, initial = DEFAULT_FILTERS }: {
  onChangeSpy?: (f: GiftFilters) => void;
  onClearSpy?: () => void;
  someWithoutPrice?: boolean;
  initial?: GiftFilters;
}) {
  const [filters, setFilters] = useState<GiftFilters>(initial);
  return (
    <GiftFiltersBar
      filters={filters}
      categories={categories}
      resultCount={5}
      someWithoutPrice={someWithoutPrice}
      onChange={(f) => { onChangeSpy?.(f); setFilters(f); }}
      onClear={() => { onClearSpy?.(); setFilters({ ...DEFAULT_FILTERS, sort: filters.sort }); }}
    />
  );
}

describe('GiftFiltersBar', () => {
  it('categorias: clicar num chip filtra e marca como pressionado', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Cozinha' }));
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'c1' }));
    expect(screen.getByRole('button', { name: 'Cozinha' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('preço: o painel abre sob demanda, filtra ao digitar e o chip mostra a faixa', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    expect(screen.queryByLabelText('Preço mínimo')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    fireEvent.change(screen.getByLabelText('Preço mínimo'), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText('Preço máximo'), { target: { value: '89,90' } });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ minPrice: 50, maxPrice: 89.9 }));
    expect(screen.getByRole('button', { name: /R\$ 50 – R\$ 89,90/ })).toBeInTheDocument();
  });

  it('preço: texto inválido mostra erro, bloqueia "Pronto" e não vira filtro', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    fireEvent.change(screen.getByLabelText('Preço mínimo'), { target: { value: 'abc' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/apenas números/i);
    expect(screen.getByRole('button', { name: 'Pronto' })).toBeDisabled();
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ minPrice: null }));
  });

  it('preço: mínimo maior que o máximo avisa e bloqueia "Pronto"', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    fireEvent.change(screen.getByLabelText('Preço mínimo'), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText('Preço máximo'), { target: { value: '100' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/mínimo está maior/i);
    expect(screen.getByRole('button', { name: 'Pronto' })).toBeDisabled();
  });

  it('preço: Esc fecha o painel e descarta texto inválido', () => {
    render(<Harness />);
    const chip = screen.getByRole('button', { name: /^Preço/ });
    fireEvent.click(chip);
    fireEvent.change(screen.getByLabelText('Preço mínimo'), { target: { value: 'xx' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByLabelText('Preço mínimo')).toBeNull();
    fireEvent.click(chip);
    expect(screen.getByLabelText('Preço mínimo')).toHaveValue('');
  });

  it('preço: clicar fora fecha o painel; clicar dentro não', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    fireEvent.pointerDown(screen.getByLabelText('Preço mínimo'));
    expect(screen.getByLabelText('Preço mínimo')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByLabelText('Preço mínimo')).toBeNull();
  });

  it('preço: "Limpar" remove a faixa; aviso sobre itens sem preço aparece só com filtro de preço', () => {
    render(<Harness someWithoutPrice />);
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    expect(screen.queryByText(/ainda sem preço estimado/i)).toBeNull();
    fireEvent.change(screen.getByLabelText('Preço máximo'), { target: { value: '100' } });
    expect(screen.getByText(/ainda sem preço estimado/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(screen.getByLabelText('Preço máximo')).toHaveValue('');
    expect(screen.getByRole('button', { name: /^Preço/ })).toBeInTheDocument();
  });

  it('disponibilidade: "Só disponíveis" liga e desliga', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    const toggle = screen.getByRole('button', { name: /só disponíveis/i });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ availability: 'available' }));
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggle);
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ availability: 'all' }));
  });

  it('ordenação: começa em "Menor preço" e troca pelo seletor', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    const select = screen.getByRole('combobox', { name: /ordenar/i });
    expect(select).toHaveValue('price-asc');
    fireEvent.change(select, { target: { value: 'price-desc' } });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'price-desc' }));
  });

  it('busca: ícone abre o campo, digitar filtra e fechar limpa o texto', () => {
    const spy = vi.fn();
    render(<Harness onChangeSpy={spy} />);
    expect(screen.queryByRole('searchbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Buscar presente' }));
    const input = screen.getByRole('searchbox');
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'panela' } });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ query: 'panela' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar busca' }));
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ query: '' }));
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('"Limpar filtros" só aparece com filtro ativo e restaura tudo (menos a ordenação)', () => {
    const clear = vi.fn();
    render(<Harness onClearSpy={clear} />);
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /só disponíveis/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Preço/ }));
    fireEvent.change(screen.getByLabelText('Preço mínimo'), { target: { value: '10' } });
    fireEvent.change(screen.getByRole('combobox', { name: /ordenar/i }), { target: { value: 'name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(clear).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
    expect(screen.getByRole('button', { name: /só disponíveis/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('combobox', { name: /ordenar/i })).toHaveValue('name');
    expect(screen.queryByLabelText('Preço mínimo')).toBeNull();
  });

  it('mostra a contagem no singular e no plural', () => {
    const { rerender } = render(
      <GiftFiltersBar filters={DEFAULT_FILTERS} categories={categories} resultCount={1} someWithoutPrice={false} onChange={vi.fn()} onClear={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('1 presente');
    rerender(
      <GiftFiltersBar filters={DEFAULT_FILTERS} categories={categories} resultCount={0} someWithoutPrice={false} onChange={vi.fn()} onClear={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum presente');
  });
});

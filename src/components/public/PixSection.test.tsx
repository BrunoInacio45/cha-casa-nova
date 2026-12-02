import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { PixSection, PixShortcut } from './PixSection';

describe('atalho para o PIX', () => {
  it('rola até a seção do PIX e leva o foco para ela', async () => {
    const settings = { pixKey: 'chave@exemplo.com', pixQrCodeUrl: null };
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(
      <ToastProvider>
        <PixShortcut settings={settings} />
        <PixSection settings={settings} />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: /ir direto/i }));

    const section = screen.getByRole('region', { name: /pix/i });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(section);
    expect(section).toHaveFocus();
  });

  it('não aparece sem PIX cadastrado', () => {
    const { container } = render(<PixShortcut settings={{ pixKey: null, pixQrCodeUrl: null }} />);
    expect(container).toBeEmptyDOMElement();
  });
});

import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { EVENT } from '@/config/event';
import { useAuth } from '@/contexts/AuthContext';
import { Icon } from '@/components/ui/Icon';
import { btn, field } from '@/components/ui/styles';
import { toAppError } from '@/lib/errors';

/** Login do painel (Supabase Auth, e-mail e senha). Não existe cadastro público. */
export function AdminLogin() {
  const { status, signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (email.trim() === '' || password === '') {
      setError('Informe o e-mail e a senha.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      if (from && from.startsWith('/admin')) navigate(from, { replace: true });
    } catch (err) {
      setError(toAppError(err, 'Não foi possível entrar. Tente novamente.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-light-outline-variant/40">
        <div className="max-w-5xl mx-auto px-page-margin sm:px-gutter-lg h-16 flex items-center justify-between">
          <Link to="/" className="font-headline text-title-md text-light-on-surface">{EVENT.couple}</Link>
          <Link to="/" className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary inline-flex items-center gap-1">
            <Icon name="open_in_new" className="text-[16px]" />
            <span>Ver convite</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-page-margin py-12">
        <div className="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-6 sm:p-8 animate-fade-up">
          <div className="w-11 h-11 rounded-full bg-light-secondary-container/70 text-light-primary flex items-center justify-center mb-4" aria-hidden="true">
            <Icon name="lock" className="text-[22px]" />
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface mb-1">Painel do casal</h1>

          {status === 'forbidden' ? (
            <div className="flex flex-col gap-gutter-md mt-2">
              <p role="alert" className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Esta conta não tem acesso ao painel. Entre com a conta do casal.
              </p>
              <button type="button" onClick={() => void signOut()} className={btn.primary}>Sair e entrar com outra conta</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md mt-4">
              <p className="font-body text-body-md text-light-on-surface-variant -mt-2">Entre com seu e-mail e senha.</p>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="admin-email" className={field.label}>E-mail</label>
                <input
                  id="admin-email" type="email" autoComplete="username" required value={email}
                  onChange={(e) => setEmail(e.target.value)} className={field.input}
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="admin-password" className={field.label}>Senha</label>
                <div className="relative">
                  <input
                    id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
                    value={password} onChange={(e) => setPassword(e.target.value)} className={`${field.input} pr-11`}
                  />
                  <button
                    type="button" onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                  </button>
                </div>
              </div>
              {error && <p role="alert" className={field.error}>{error}</p>}
              <button type="submit" disabled={submitting} className={`${btn.primary} w-full`}>
                {submitting ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

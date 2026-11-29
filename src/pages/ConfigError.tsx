import { env } from '@/config/env';
import { StateMessage } from '@/components/ui/States';

/** Mostrada quando o .env está ausente ou tem uma chave secreta (que nunca pode ir ao navegador). */
export function ConfigError() {
  return (
    <main className="min-h-screen flex items-center justify-center px-page-margin">
      <StateMessage icon="settings" title={env.secretKeyDetected ? 'Chave do Supabase inadequada' : 'Configuração pendente'}>
        {env.secretKeyDetected
          ? 'A chave informada em VITE_SUPABASE_PUBLISHABLE_KEY é uma chave secreta (service_role). Ela nunca pode ser usada no navegador. Use a chave publishable/anon e reinicie o servidor.'
          : 'Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env (veja .env.example) e reinicie o servidor.'}
      </StateMessage>
    </main>
  );
}

import { useNavigate } from 'react-router-dom';
import { StateMessage } from '@/components/ui/States';

export function NotFound() {
  const navigate = useNavigate();
  return (
    <main className="min-h-screen flex items-center justify-center px-page-margin">
      <StateMessage
        icon="map"
        title="Página não encontrada"
        action={{ label: 'Voltar ao convite', onClick: () => navigate('/') }}
      >
        O endereço que você abriu não existe. Que tal voltar para o convite?
      </StateMessage>
    </main>
  );
}

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Spinner } from '@/components/ui/States';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminLogin } from './AdminLogin';

/**
 * Porta do painel: só mostra as páginas administrativas para quem é admin.
 * Fora disso, qualquer rota /admin/* leva ao login. (A proteção real dos dados é feita
 * pelo banco; esta porta existe para a experiência de uso.)
 */
export function AdminGate() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (status === 'admin') return <AdminLayout />;
  if (location.pathname.replace(/\/$/, '') === '/admin') return <AdminLogin />;
  return <Navigate to="/admin" replace state={{ from: location.pathname }} />;
}

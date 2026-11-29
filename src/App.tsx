import { RouterProvider } from 'react-router-dom';
import { env } from '@/config/env';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { GuestProvider } from '@/contexts/GuestContext';
import { router } from '@/routes/router';
import { ConfigError } from '@/pages/ConfigError';

export default function App() {
  if (!env.isConfigured) return <ConfigError />;
  return (
    <ToastProvider>
      <AuthProvider>
        <GuestProvider>
          <RouterProvider router={router} />
        </GuestProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

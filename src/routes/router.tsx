import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/components/public/PublicLayout';
import { Home } from '@/pages/public/Home';
import { Gifts } from '@/pages/public/Gifts';
import { NotFound } from '@/pages/NotFound';

/** O painel é carregado sob demanda: convidados não baixam o código do admin. */
export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/presentes', element: <Gifts /> },
    ],
  },
  {
    path: '/admin',
    lazy: async () => ({ Component: (await import('@/pages/admin/AdminGate')).AdminGate }),
    children: [
      { index: true, lazy: async () => ({ Component: (await import('@/pages/admin/Dashboard')).Dashboard }) },
      { path: 'presentes', lazy: async () => ({ Component: (await import('@/pages/admin/AdminGifts')).AdminGifts }) },
      { path: 'convidados', lazy: async () => ({ Component: (await import('@/pages/admin/AdminGuests')).AdminGuests }) },
      { path: 'lista', lazy: async () => ({ Component: (await import('@/pages/admin/AdminGiftList')).AdminGiftList }) },
    ],
  },
  { path: '*', element: <NotFound /> },
], { basename: import.meta.env.BASE_URL });

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import AdminApp from '@/admin/AdminApp';
import { SiteSettingsProvider } from '@/content/SiteSettingsContext';
import './index.css';

const isAdminRoute = window.location.pathname === '/admin'
  || window.location.pathname.startsWith('/admin/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteSettingsProvider>
      {isAdminRoute ? <AdminApp /> : <App />}
    </SiteSettingsProvider>
  </StrictMode>
);

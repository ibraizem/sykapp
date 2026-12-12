import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import AdminApp from '@/admin/AdminApp';
import CustomerAccountApp from '@/customer/CustomerAccountApp';
import { SiteSettingsProvider } from '@/content/SiteSettingsContext';
import './index.css';

const isAdminRoute = window.location.pathname === '/admin'
  || window.location.pathname.startsWith('/admin/');
const isCustomerAccountRoute = window.location.pathname === '/compte'
  || window.location.pathname.startsWith('/compte/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteSettingsProvider>
      {isAdminRoute ? <AdminApp /> : isCustomerAccountRoute ? <CustomerAccountApp /> : <App />}
    </SiteSettingsProvider>
  </StrictMode>
);

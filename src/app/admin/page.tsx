import { AdminPageClient } from './admin-client';

export const metadata = {
  title: 'Administration — Thunder 3D',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPageClient />;
}

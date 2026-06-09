import { Metadata } from 'next';
import { StockClient } from './gestion-client';

export const metadata: Metadata = {
  title: 'Gestion de Stock | Thunder 3D',
  robots: { index: false, follow: false }, // Don't index this page
};

export default function GestionPage() {
  return <StockClient />;
}

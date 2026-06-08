import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Stock | Thunder 3D',
  robots: { index: false, follow: false },
};

export default function StockLayout({ children }: { children: React.ReactNode }) {
  return children;
}

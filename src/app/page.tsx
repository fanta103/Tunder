import { HomeClient } from './home-client';

// Server Component — minimal, no data fetching
// Data is fetched client-side via React Query + /api/products?slim=1
// This avoids embedding 49KB+ of product data in the HTML (duplicate of API fetch)
export default function Home() {
  return <HomeClient />;
}

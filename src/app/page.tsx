import { db } from '@/lib/db';
import { HomeClient } from './home-client';

// Server Component — fetches data on the server for SEO
export default async function Home() {
  let products: any[] = [];
  let categories: any[] = [];

  try {
    const [productsData, categoriesData] = await Promise.all([
      db.product.findMany({
        orderBy: { id: 'asc' },
        include: {
          colors: { orderBy: { id: 'asc' } },
          media: { orderBy: { order: 'asc' } },
        },
      }),
      db.category.findMany({
        orderBy: { order: 'asc' },
      }),
    ]);
    products = JSON.parse(JSON.stringify(productsData));
    categories = JSON.parse(JSON.stringify(categoriesData));
  } catch (error) {
    console.error('Error fetching data for homepage:', error);
  }

  return <HomeClient products={products} categories={categories} />;
}

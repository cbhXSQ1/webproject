import { Suspense } from 'react';
import SearchBar from '@/components/SearchBar';
import ProductCard from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

const API_URL = process.env.API_URL || 'http://localhost:7001';

async function getProducts(keyword?: string) {
  const params = new URLSearchParams();
  if (keyword) params.set('keyword', keyword);
  const res = await fetch(`${API_URL}/api/products?${params.toString()}`, {
    cache: 'no-store',
  });
  return res.json();
}

async function ProductList({ keyword }: { keyword?: string }) {
  const { success, data } = await getProducts(keyword);

  if (!success || !data.items.length) {
    return <EmptyState message={keyword ? `未找到"${keyword}"相关商品` : '暂无商品'} />;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {data.items.map(
        (product: {
          id: number;
          title: string;
          price: number;
          images: string[];
          category: string;
          createdAt: string;
        }) => (
          <ProductCard key={product.id} product={product} />
        ),
      )}
    </div>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ keyword?: string }>;
}) {
  const params = await searchParams;

  return (
    <div>
      <SearchBar />
      <Suspense
        fallback={
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <ProductList keyword={params.keyword} />
      </Suspense>
    </div>
  );
}

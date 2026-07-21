import { Suspense } from 'react';
import SearchBar from '@/components/SearchBar';
import ProductCard from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import ErrorMessage from '@/components/ui/ErrorMessage';

const API_URL = process.env.API_URL || 'http://localhost:7001';

async function getProducts(keyword?: string, category?: string) {
  const params = new URLSearchParams();
  if (keyword) params.set('keyword', keyword);
  if (category) params.set('category', category);
  const res = await fetch(`${API_URL}/api/products?${params.toString()}`, {
    cache: 'no-store',
  });
  return res.json();
}

async function ProductList({ keyword, category }: { keyword?: string; category?: string }) {
  const result = await getProducts(keyword, category).catch(() => null);
  if (!result) {
    return <ErrorMessage message="获取商品列表失败，请稍后重试" />;
  }
  const { success, data } = result;

  if (!success) {
    return <ErrorMessage message="获取商品列表失败" />;
  }

  if (!data.items.length) {
    return <EmptyState message={keyword || category ? '没有匹配的商品' : '暂无商品'} />;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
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
  searchParams: Promise<{ keyword?: string; category?: string }>;
}) {
  const params = await searchParams;

  return (
    <div>
      <Suspense fallback={<div className="h-10" />}>
        <SearchBar />
      </Suspense>
      <Suspense
        fallback={
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <ProductList keyword={params.keyword} category={params.category} />
      </Suspense>
    </div>
  );
}

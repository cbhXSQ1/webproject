import { Suspense } from 'react';
import ProductDetailClient from './ProductDetailClient';
import { Skeleton } from '@/components/ui/Skeleton';
import ErrorMessage from '@/components/ui/ErrorMessage';

const API_URL = process.env.API_URL || 'http://localhost:7001';

async function getProduct(id: string) {
  const res = await fetch(`${API_URL}/api/products/${id}`, {
    cache: 'no-store',
  });
  return res.json();
}

async function ProductDetail({ id }: { id: string }) {
  const result = await getProduct(id).catch(() => null);
  if (!result) {
    return <ErrorMessage message="获取商品详情失败，请稍后重试" />;
  }
  const { success, data: product } = result;

  if (!success) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">商品不存在或已下架</p>
      </div>
    );
  }

  return <ProductDetailClient product={product} />;
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      }
    >
      <ProductDetail id={id} />
    </Suspense>
  );
}

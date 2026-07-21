'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';
import ProductCard from '@/components/ProductCard';

interface FavoriteItem {
  id: number;
  product: {
    id: number;
    title: string;
    price: number;
    images: string[];
    category: string;
    createdAt: string;
  };
}

export default function FavoritesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    api
      .get('/favorites')
      .then((res) => setItems(res.data as FavoriteItem[]))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : '获取失败'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!items.length) return <EmptyState message="暂无收藏" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的收藏</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
        {items.map((fav) => (
          <ProductCard key={fav.id} product={fav.product} />
        ))}
      </div>
    </div>
  );
}

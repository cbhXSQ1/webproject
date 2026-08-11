'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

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

  const fetchFavorites = () => {
    setLoading(true);
    api
      .get('/favorites')
      .then((res) => setItems(res.data as FavoriteItem[]))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : '获取失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFavorites();
  }, [user, authLoading]);

  const removeFavorite = async (productId: number) => {
    try {
      await api.del(`/favorites/${productId}`);
      setItems((prev) => prev.filter((item) => item.product.id !== productId));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    }
  };

  if (authLoading || loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={fetchFavorites} />;
  if (!items.length) return <EmptyState message="暂无收藏" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的收藏</h1>
      <div className="space-y-3">
        {items.map((fav) => (
          <div key={fav.id} className="bg-white rounded-lg shadow p-4 flex items-center gap-4">
            <div className="w-16 h-16 bg-gray-100 rounded shrink-0 flex items-center justify-center overflow-hidden">
              {fav.product.images?.[0] ? (
                <img
                  src={fav.product.images[0]}
                  alt={fav.product.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-gray-400">无图</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="font-medium text-gray-900 truncate cursor-pointer hover:text-blue-600"
                onClick={() => router.push(`/products/${fav.product.id}`)}
              >
                {fav.product.title}
              </p>
              <p className="text-sm text-red-500 font-bold">¥{fav.product.price}</p>
              <p className="text-xs text-gray-400">{fav.product.category}</p>
            </div>
            <button
              onClick={() => removeFavorite(fav.product.id)}
              className="px-3 py-1 text-sm text-red-500 border border-red-300 rounded hover:bg-red-50 shrink-0"
            >
              取消收藏
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'admin') { router.push('/'); return; }
    api.get('/admin/products')
      .then((res) => setProducts(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      await api.put(`/admin/products/${id}/${action}`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (authLoading || loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!products.length) return <EmptyState message="暂无待审核商品" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">商品审核</h1>
      <div className="space-y-4">
        {products.map((product: any) => (
          <div key={product.id} className="bg-white rounded-lg shadow p-4 flex justify-between items-center">
            <div>
              <p className="font-medium">{product.title}</p>
              <p className="text-sm text-gray-500">¥{product.price} | 卖家：{product.seller?.username}</p>
              <p className="text-sm text-gray-400">{product.description?.slice(0, 100)}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleAction(product.id, 'approve')}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">通过</button>
              <button onClick={() => handleAction(product.id, 'reject')}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">拒绝</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
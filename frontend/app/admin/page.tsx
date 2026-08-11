'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

interface Product {
  id: number;
  title: string;
  price: number;
  description?: string;
  category?: string;
  status: string;
  seller?: { username: string };
}

type Tab = 'pending' | 'active';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('pending');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProducts = () => {
    setLoading(true);
    setError('');
    const url = tab === 'pending' ? '/admin/products' : '/admin/products/active';
    api
      .get<Product[]>(url)
      .then((res) => setProducts(res.data as Product[]))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : '获取失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'admin') {
      router.push('/');
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProducts();
  }, [user, authLoading, tab]);

  const handleApprove = async (id: number) => {
    try {
      await api.put(`/admin/products/${id}/approve`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    }
  };

  const handleReject = async (id: number) => {
    try {
      await api.put(`/admin/products/${id}/reject`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    }
  };

  const handleDelist = async (id: number) => {
    if (!confirm('确认下架该商品？')) return;
    try {
      await api.put(`/admin/products/${id}/delist`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    }
  };

  if (authLoading) return <Spinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">商品管理</h1>

      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setTab('pending')}
          className={`px-4 py-2 rounded-lg font-medium ${
            tab === 'pending'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          待审核
        </button>
        <button
          onClick={() => setTab('active')}
          className={`px-4 py-2 rounded-lg font-medium ${
            tab === 'active'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          已上架管理
        </button>
      </div>

      {loading && <Spinner />}
      {error && <ErrorMessage message={error} onRetry={fetchProducts} />}
      {!loading && !error && !products.length && (
        <EmptyState message={tab === 'pending' ? '暂无待审核商品' : '暂无已上架商品'} />
      )}

      {!loading && !error && products.length > 0 && (
        <div className="space-y-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-lg shadow p-4 flex justify-between items-center"
            >
              <div>
                <p className="font-medium">{product.title}</p>
                <p className="text-sm text-gray-500">
                  ¥{product.price}
                  {product.category && ` | ${product.category}`}
                  {' | 卖家：'}
                  {product.seller?.username}
                </p>
                <p className="text-sm text-gray-400">{product.description?.slice(0, 100)}</p>
              </div>
              <div className="flex gap-2">
                {tab === 'pending' ? (
                  <>
                    <button
                      onClick={() => handleApprove(product.id)}
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      通过
                    </button>
                    <button
                      onClick={() => handleReject(product.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      拒绝
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleDelist(product.id)}
                    className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    下架
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

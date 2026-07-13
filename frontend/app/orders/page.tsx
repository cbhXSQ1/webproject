'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

const statusMap: Record<string, string> = {
  pending: '待处理', completed: '已完成', cancelled: '已取消',
};

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<{ asBuyer: any[]; asSeller: any[] }>({ asBuyer: [], asSeller: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }
    api.get('/orders')
      .then((res) => setData(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (authLoading || loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的订单</h1>
      {!data.asBuyer.length && !data.asSeller.length && <EmptyState message="暂无订单" />}
      {data.asBuyer.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">我购买的</h2>
          {data.asBuyer.map((order: any) => (
            <div key={order.id} className="bg-white rounded-lg shadow p-4 mb-3 flex justify-between items-center">
              <div>
                <p className="font-medium">{order.product?.title}</p>
                <p className="text-sm text-gray-500">¥{order.product?.price}</p>
              </div>
              <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
            </div>
          ))}
        </section>
      )}
      {data.asSeller.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">卖出的</h2>
          {data.asSeller.map((order: any) => (
            <div key={order.id} className="bg-white rounded-lg shadow p-4 mb-3 flex justify-between items-center">
              <div>
                <p className="font-medium">{order.product?.title}</p>
                <p className="text-sm text-gray-500">买家：{order.buyer?.username}</p>
              </div>
              <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
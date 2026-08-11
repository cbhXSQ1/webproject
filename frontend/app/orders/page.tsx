'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

const statusMap: Record<string, string> = {
  pending: '待处理',
  completed: '已完成',
  cancelled: '已取消',
};

interface OrderItem {
  id: number;
  productId?: number;
  status: string;
  createdAt: string;
  product?: { id: number; title: string; price: number; images: string[] };
  buyer?: { id: number; username: string };
}

interface OrdersData {
  asBuyer: OrderItem[];
  asSeller: OrderItem[];
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<OrdersData>({ asBuyer: [], asSeller: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [completing, setCompleting] = useState<number | null>(null);

  const fetchOrders = () => {
    setLoading(true);
    api
      .get('/orders')
      .then((res) => setData(res.data as OrdersData))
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
    fetchOrders();
  }, [user, authLoading]);

  const cancelOrder = async (id: number) => {
    if (!confirm('确认取消该订单？商品将重新上架。')) return;
    setCancelling(id);
    try {
      await api.put(`/orders/${id}/cancel`);
      fetchOrders();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    } finally {
      setCancelling(null);
    }
  };

  const completeOrder = async (id: number) => {
    if (!confirm('确认已收到商品？')) return;
    setCompleting(id);
    try {
      await api.put(`/orders/${id}/complete`);
      fetchOrders();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败');
    } finally {
      setCompleting(null);
    }
  };

  if (authLoading || loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={fetchOrders} />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的订单</h1>
      {!data.asBuyer.length && !data.asSeller.length && <EmptyState message="暂无订单" />}

      {data.asBuyer.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">我购买的</h2>
          {data.asBuyer.map((order) => (
            <div key={order.id} className="bg-white rounded-lg shadow p-4 mb-3">
              <div className="flex justify-between items-start">
                <div>
                  <p
                    className="font-medium text-gray-900 cursor-pointer hover:text-blue-600"
                    onClick={() => router.push(`/products/${order.product?.id}`)}
                  >
                    {order.product?.title}
                  </p>
                  <p className="text-sm text-red-500 font-bold">¥{order.product?.price}</p>
                  {order.product?.images?.[0] && (
                    <img
                      src={order.product.images[0]}
                      alt=""
                      className="w-12 h-12 object-cover rounded mt-2"
                    />
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
                  {order.status === 'pending' && (
                    <>
                      <button
                        onClick={() => completeOrder(order.id)}
                        disabled={completing === order.id || cancelling === order.id}
                        className="px-3 py-1 text-sm text-green-600 border border-green-300 rounded hover:bg-green-50 disabled:opacity-50"
                      >
                        {completing === order.id ? '确认中...' : '确认到货'}
                      </button>
                      <button
                        onClick={() => cancelOrder(order.id)}
                        disabled={cancelling === order.id || completing === order.id}
                        className="px-3 py-1 text-sm text-red-500 border border-red-300 rounded hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancelling === order.id ? '取消中...' : '取消订单'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {data.asSeller.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">卖出的</h2>
          {data.asSeller.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-lg shadow p-4 mb-3 flex justify-between items-center"
            >
              <div>
                <p
                  className="font-medium text-gray-900 cursor-pointer hover:text-blue-600"
                  onClick={() => router.push(`/products/${order.product?.id}`)}
                >
                  {order.product?.title}
                </p>
                <p className="text-sm text-gray-500">
                  ¥{order.product?.price} | 买家：{order.buyer?.username}
                </p>
              </div>
              <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

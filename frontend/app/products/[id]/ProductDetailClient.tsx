'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api, ApiError } from '@/lib/api';
import ErrorMessage from '@/components/ui/ErrorMessage';

interface ProductDetailProps {
  product: {
    id: number;
    title: string;
    price: number;
    images: string[];
    category: string;
    description: string;
    status: string;
    seller?: { username: string };
  };
}

export default function ProductDetailClient({ product }: ProductDetailProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [imgIndex, setImgIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const images = product.images || [];

  const prevImage = () => setImgIndex((i) => (i > 0 ? i - 1 : images.length - 1));
  const nextImage = () => setImgIndex((i) => (i < images.length - 1 ? i + 1 : 0));

  const handleBuy = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setBuying(true);
    setError('');
    try {
      await api.post('/orders', { productId: product.id });
      alert('购买成功！');
      router.push('/orders');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError('购买失败');
      }
    } finally {
      setBuying(false);
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    try {
      await api.post('/favorites', { productId: product.id });
      alert('收藏成功');
    } catch (e) {
      if (e instanceof ApiError) {
        alert(e.message);
      }
    }
  };

  const isSold = product.status === 'sold' || product.status === 'removed';
  const isAdmin = user?.role === 'admin';

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="relative h-64 bg-gray-100 rounded flex items-center justify-center">
          {images.length > 0 ? (
            <>
              <img
                src={images[imgIndex]}
                alt={product.title}
                className="w-full h-full object-cover rounded cursor-pointer"
                onClick={() => setLightbox(true)}
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full shadow flex items-center justify-center text-gray-700 hover:bg-white"
                  >
                    &lt;
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full shadow flex items-center justify-center text-gray-700 hover:bg-white"
                  >
                    &gt;
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setImgIndex(i)}
                        className={`w-2 h-2 rounded-full ${i === imgIndex ? 'bg-white' : 'bg-white/50'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <span className="text-gray-400">暂无图片</span>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{product.title}</h1>
          <p className="text-3xl text-red-500 font-bold mt-4">¥{product.price}</p>
          <p className="text-sm text-gray-500 mt-2">
            分类：{product.category || '未分类'} | 卖家：{product.seller?.username}
          </p>
          <p className="text-gray-700 mt-4">{product.description || '暂无描述'}</p>
          {error && <ErrorMessage message={error} onRetry={() => setError('')} />}
          {!isAdmin && (
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleBuy}
                disabled={buying || isSold}
                className={`px-6 py-2 rounded-lg text-white font-medium ${
                  isSold ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isSold ? '已售出' : buying ? '购买中...' : '立即购买'}
              </button>
              <button
                onClick={handleFavorite}
                disabled={isSold}
                className="px-6 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50"
              >
                收藏
              </button>
            </div>
          )}
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightbox(false)}
        >
          <button
            className="absolute top-4 right-4 text-white text-3xl hover:text-gray-300"
            onClick={() => setLightbox(false)}
          >
            x
          </button>
          <img
            src={images[imgIndex]}
            alt={product.title}
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/20 rounded-full text-white text-xl hover:bg-white/40"
              >
                &lt;
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/20 rounded-full text-white text-xl hover:bg-white/40"
              >
                &gt;
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    onClick={(e) => {
                      e.stopPropagation();
                      setImgIndex(i);
                    }}
                    className={`w-2.5 h-2.5 rounded-full ${i === imgIndex ? 'bg-white' : 'bg-white/40'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

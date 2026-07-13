import Link from 'next/link';
import Image from 'next/image';

interface ProductCardProps {
  product: {
    id: number;
    title: string;
    price: number;
    images: string[];
    category: string;
    createdAt: string;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <Link href={`/products/${product.id}`}>
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow overflow-hidden">
        <div className="relative h-40 bg-gray-100 flex items-center justify-center">
          {product.images?.[0] ? (
            <Image
              src={product.images[0]}
              alt={product.title}
              fill
              sizes="25vw"
              className="object-cover"
            />
          ) : (
            <span className="text-gray-400">暂无图片</span>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-medium text-gray-900 truncate">{product.title}</h3>
          <div className="flex items-center justify-between mt-2">
            <span className="text-red-500 font-bold text-lg">¥{product.price}</span>
            <span className="text-xs text-gray-400">{product.category}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

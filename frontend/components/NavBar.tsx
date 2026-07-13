'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

export default function NavBar() {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-blue-600">
          校园二手
        </Link>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm text-gray-600">{user.username}</span>
              <Link href="/publish" className="text-sm text-blue-600 hover:underline">
                发布
              </Link>
              <Link href="/favorites" className="text-sm text-blue-600 hover:underline">
                收藏
              </Link>
              <Link href="/orders" className="text-sm text-blue-600 hover:underline">
                订单
              </Link>
              {user.role === 'admin' && (
                <Link href="/admin" className="text-sm text-red-600 hover:underline">
                  审核
                </Link>
              )}
              <button onClick={logout} className="text-sm text-gray-500 hover:underline">
                退出
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-blue-600 hover:underline">
                登录
              </Link>
              <Link href="/register" className="text-sm text-blue-600 hover:underline">
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

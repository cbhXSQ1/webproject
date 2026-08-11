'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

export default function NavBar() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-3xl font-bold text-blue-600">
          校园二手
        </Link>
        <div className="flex items-center gap-5">
          {user ? (
            <>
              <span className="text-2xl text-gray-600">{user.username}</span>
              {!isAdmin && (
                <Link href="/publish" className="text-2xl text-blue-600 hover:underline">
                  发布
                </Link>
              )}
              {!isAdmin && (
                <>
                  <Link href="/favorites" className="text-2xl text-blue-600 hover:underline">
                    收藏
                  </Link>
                  <Link href="/orders" className="text-2xl text-blue-600 hover:underline">
                    订单
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link href="/admin" className="text-2xl text-red-600 hover:underline">
                  管理
                </Link>
              )}
              <button onClick={logout} className="text-2xl text-gray-500 hover:underline">
                退出
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-2xl text-blue-600 hover:underline">
                登录
              </Link>
              <Link href="/register" className="text-2xl text-blue-600 hover:underline">
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import ProductCard from '@/components/ProductCard';

describe('ProductCard', () => {
  afterEach(() => {
    cleanup();
  });

  const product = {
    id: 1,
    title: '二手书',
    price: 20,
    images: [],
    category: '书籍',
    createdAt: '2024-01-01',
  };

  it('渲染商品标题和价格', () => {
    render(<ProductCard product={product} />);
    expect(screen.getByText('二手书')).toBeInTheDocument();
    expect(screen.getByText('¥20')).toBeInTheDocument();
    expect(screen.getByText('书籍')).toBeInTheDocument();
  });

  it('无图片时显示占位文字', () => {
    render(<ProductCard product={product} />);
    expect(screen.getByText('暂无图片')).toBeInTheDocument();
  });
});

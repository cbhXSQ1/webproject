import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import EmptyState from '@/components/ui/EmptyState';

describe('EmptyState', () => {
  it('渲染默认文案', () => {
    render(<EmptyState />);
    expect(screen.getByText('暂无数据')).toBeInTheDocument();
  });

  it('渲染自定义文案', () => {
    render(<EmptyState message="暂无商品" />);
    expect(screen.getByText('暂无商品')).toBeInTheDocument();
  });
});

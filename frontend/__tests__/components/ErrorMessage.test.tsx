import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ErrorMessage from '@/components/ui/ErrorMessage';

describe('ErrorMessage', () => {
  it('渲染错误信息', () => {
    render(<ErrorMessage message="请求失败" />);
    expect(screen.getByText('请求失败')).toBeInTheDocument();
  });

  it('点击重试按钮', () => {
    const onRetry = vi.fn();
    render(<ErrorMessage message="错误" onRetry={onRetry} />);
    fireEvent.click(screen.getByText('重试'));
    expect(onRetry).toHaveBeenCalled();
  });
});

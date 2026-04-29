import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputPanel } from '@/components/InputPanel';

describe('InputPanel', () => {
  it('renders textarea and submit button', () => {
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    expect(screen.getByPlaceholderText(/会议纪要/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toBeTruthy();
  });

  it('button disabled when text is empty', () => {
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toHaveProperty('disabled', true);
  });

  it('button disabled when disabled prop is true', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={true} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, '测试文本');
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toHaveProperty('disabled', true);
  });

  it('calls onSubmit with text when form submitted', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<InputPanel onSubmit={onSubmit} disabled={false} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, '今日会议讨论了Q2业绩');
    await user.click(screen.getByRole('button', { name: /生成记忆卡片/ }));
    expect(onSubmit).toHaveBeenCalledWith('今日会议讨论了Q2业绩');
  });

  it('fills example text on click', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    await user.click(screen.getByText(/示例/));
    const textarea = screen.getByPlaceholderText(/会议纪要/) as HTMLTextAreaElement;
    expect(textarea.value.length).toBeGreaterThan(0);
  });

  it('shows character count', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, 'AB');
    expect(screen.getByText('2 / 8000')).toBeTruthy();
  });
});

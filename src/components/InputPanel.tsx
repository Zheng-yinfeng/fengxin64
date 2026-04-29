'use client';
import { useState } from 'react';

const EXAMPLE = `今日产品评审会议纪要：

1. Q2版本规划：确认6月中旬上线新用户引导流程，王磊负责交互设计，下周三出初稿。
2. 技术痛点讨论：后端API响应时间在高峰期接近3秒，张浩提出引入Redis缓存层方案，预计两周完成。
3. 数据分析：上月新增用户留存率下降5个百分点，李明建议优化首次使用体验。`;

interface Props {
  onSubmit: (text: string) => void;
  disabled: boolean;
}

export function InputPanel({ onSubmit, disabled }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !disabled) {
      onSubmit(text.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">MemFlow</h1>
        <span className="text-xs text-gray-500">{text.length} / 8000</span>
      </div>

      <textarea
        className="flex-1 w-full resize-none rounded-xl bg-gray-900 border border-gray-700 p-4 text-sm
                   placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
        placeholder="粘贴会议纪要或长文本..."
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 8000))}
        disabled={disabled}
      />

      <button
        type="button"
        className="text-xs text-gray-500 hover:text-blue-400 transition-colors text-left"
        onClick={() => setText(EXAMPLE)}
      >
        试试示例文本 →
      </button>

      <button
        type="submit"
        disabled={!text.trim() || disabled}
        className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700
                   disabled:text-gray-500 text-white font-medium transition-colors"
      >
        生成记忆卡片
      </button>
    </form>
  );
}

import React from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ current, total }) => {
  const progress = Math.min((current / total) * 100, 100);

  return (
    <div className="w-full bg-slate-200 rounded-full h-2 mb-6">
      <div 
        className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
        style={{ width: `${progress}%` }}
      />
      <div className="mt-2 text-xs text-slate-400 font-medium text-right uppercase tracking-wider">
        第 {current} 题 / 共 {total} 题
      </div>
    </div>
  );
};
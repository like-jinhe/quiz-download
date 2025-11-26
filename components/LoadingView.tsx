import React from 'react';

interface LoadingViewProps {
  text: string;
  subtext?: string;
}

export const LoadingView: React.FC<LoadingViewProps> = ({ text, subtext }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] fade-in">
      <div className="relative w-16 h-16 mb-8">
        <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
      </div>
      <h2 className="text-xl font-semibold text-slate-800 mb-2">{text}</h2>
      {subtext && <p className="text-slate-500 text-sm animate-pulse">{subtext}</p>}
    </div>
  );
};
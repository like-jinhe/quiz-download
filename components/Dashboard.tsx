import React from 'react';
import { QuizHistoryItem } from '../types';
import { TrendingUp, Award, Crown } from 'lucide-react';

interface DashboardProps {
  history: QuizHistoryItem[];
}

export const Dashboard: React.FC<DashboardProps> = ({ history }) => {
  if (!history || history.length === 0) return null;

  // Calculate stats
  const totalTests = history.length;
  const avgScore = Math.round(history.reduce((acc, curr) => acc + (curr.score / curr.total) * 100, 0) / totalTests);
  const maxScore = Math.max(...history.map(h => (h.score / h.total) * 100));

  // Determine Level
  // 0-2 tests: Intern, 3-5: Senior, 5-10: Manager, 10+: VP
  let levelTitle = "职场小白";
  let levelColor = "bg-slate-500";
  if (totalTests > 2) { levelTitle = "资深骨干"; levelColor = "bg-emerald-500"; }
  if (totalTests > 5) { levelTitle = "部门总监"; levelColor = "bg-indigo-500"; }
  if (totalTests > 10) { levelTitle = "公司合伙人"; levelColor = "bg-amber-500"; }

  // Simple SVG Chart data
  // Take last 7 attempts
  const recentHistory = history.slice(-7);
  const chartHeight = 60;
  const chartWidth = 200;
  
  const points = recentHistory.map((h, i) => {
    const x = (i / (Math.max(recentHistory.length - 1, 1))) * chartWidth;
    const scorePct = (h.score / h.total);
    const y = chartHeight - (scorePct * chartHeight);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-100 p-6 shadow-sm mb-8">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="text-indigo-600" size={20} />
        <h3 className="font-bold text-slate-800">脑力进化仪表盘</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Level Card */}
        <div className="bg-slate-50 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs text-slate-400 uppercase font-bold">当前职级</span>
            <div className="flex items-center gap-2 mt-1">
              <span className={`w-3 h-3 rounded-full ${levelColor}`}></span>
              <span className="text-xl font-bold text-slate-800">{levelTitle}</span>
            </div>
            <p className="text-xs text-slate-400 mt-2">累计测试 {totalTests} 次</p>
          </div>
          <Crown className="absolute right-[-10px] bottom-[-10px] text-slate-200 opacity-50" size={64} />
        </div>

        {/* Stats Card */}
        <div className="bg-slate-50 rounded-xl p-4 flex flex-col justify-between">
           <span className="text-xs text-slate-400 uppercase font-bold">高光时刻</span>
           <div className="flex items-end gap-2">
             <span className="text-2xl font-bold text-slate-800">{maxScore}</span>
             <span className="text-sm text-slate-400 mb-1">/ 100分</span>
           </div>
           <div className="w-full bg-slate-200 h-1 rounded-full mt-3 overflow-hidden">
             <div className="bg-indigo-500 h-full" style={{ width: `${maxScore}%` }}></div>
           </div>
        </div>

        {/* Brain Wave Chart */}
        <div className="bg-slate-50 rounded-xl p-4 flex flex-col justify-between overflow-hidden">
          <span className="text-xs text-slate-400 uppercase font-bold">近期波动 (Brain Wave)</span>
          <div className="flex-1 flex items-end mt-2">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-12 overflow-visible">
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polyline 
                fill="none" 
                stroke="#6366f1" 
                strokeWidth="2" 
                points={points} 
                vectorEffect="non-scaling-stroke"
              />
              {recentHistory.map((h, i) => {
                 const x = (i / (Math.max(recentHistory.length - 1, 1))) * chartWidth;
                 const scorePct = (h.score / h.total);
                 const y = chartHeight - (scorePct * chartHeight);
                 return (
                    <circle key={i} cx={x} cy={y} r="3" className="fill-indigo-600" />
                 );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
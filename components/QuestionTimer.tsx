import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

interface QuestionTimerProps {
  duration: number; // seconds
  onTimeUp: () => void;
  isActive: boolean;
  keyProp: number; // specific key to force reset
}

export const QuestionTimer: React.FC<QuestionTimerProps> = ({ duration, onTimeUp, isActive, keyProp }) => {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    setTimeLeft(duration);
  }, [duration, keyProp]);

  useEffect(() => {
    if (!isActive) return;
    if (timeLeft <= 0) {
      onTimeUp();
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [isActive, timeLeft, onTimeUp]);

  // Calculate color based on time left
  const getColor = () => {
    const percentage = timeLeft / duration;
    if (percentage > 0.5) return 'text-emerald-500 bg-emerald-500';
    if (percentage > 0.2) return 'text-amber-500 bg-amber-500';
    return 'text-rose-500 bg-rose-500';
  };

  const widthPercentage = (timeLeft / duration) * 100;

  return (
    <div className="w-full flex items-center gap-3 mb-6">
      <Timer size={18} className={`${getColor().split(' ')[0]} transition-colors duration-300`} />
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${getColor().split(' ')[1]}`}
          style={{ width: `${widthPercentage}%` }}
        />
      </div>
      <span className={`text-sm font-mono font-bold w-8 text-right ${getColor().split(' ')[0]}`}>
        {timeLeft}s
      </span>
    </div>
  );
};
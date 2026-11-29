import React from 'react';
import { cn } from '../../utils/cn';

interface ScoreGaugeProps {
  score: number;
  maxScore?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  maxScore = 10,
  label,
  size = 'md',
  showLabel = true,
}) => {
  const normalizedScore = Math.max(0, Math.min(score, maxScore));
  const percentage = (normalizedScore / maxScore) * 100;

  const getColor = (val: number) => {
    if (val >= 8) return 'text-emerald-500 stroke-emerald-500';
    if (val >= 6) return 'text-indigo-500 stroke-indigo-500';
    if (val >= 4) return 'text-amber-500 stroke-amber-500';
    return 'text-rose-500 stroke-rose-500';
  };

  const getBgTrack = () => 'stroke-slate-200 dark:stroke-slate-800';

  const sizeDimensions = {
    sm: { dimension: 50, stroke: 5, fontSize: 'text-sm' },
    md: { dimension: 80, stroke: 7, fontSize: 'text-xl' },
    lg: { dimension: 120, stroke: 10, fontSize: 'text-3xl' },
  }[size];

  const radius = (sizeDimensions.dimension - sizeDimensions.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative inline-flex items-center justify-center">
        <svg
          width={sizeDimensions.dimension}
          height={sizeDimensions.dimension}
          className="transform -rotate-90"
        >
          <circle
            cx={sizeDimensions.dimension / 2}
            cy={sizeDimensions.dimension / 2}
            r={radius}
            className={cn('fill-none', getBgTrack())}
            strokeWidth={sizeDimensions.stroke}
          />
          <circle
            cx={sizeDimensions.dimension / 2}
            cy={sizeDimensions.dimension / 2}
            r={radius}
            className={cn('fill-none transition-all duration-1000 ease-out', getColor(normalizedScore))}
            strokeWidth={sizeDimensions.stroke}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={cn('font-bold tracking-tight', sizeDimensions.fontSize, getColor(normalizedScore))}>
            {normalizedScore.toFixed(1)}
          </span>
          {size !== 'sm' && (
            <span className="text-[10px] text-slate-400 -mt-1 font-medium">/{maxScore}</span>
          )}
        </div>
      </div>
      {showLabel && label && (
        <span className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
        </span>
      )}
    </div>
  );
};

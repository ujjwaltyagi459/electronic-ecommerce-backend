import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

export default function StatCard({ title, value, change, isPositive = true, icon: Icon, iconBg = 'bg-brand-50 text-brand-600' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 break-words text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {change && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold">
          {isPositive ? (
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <TrendingDown className="h-3.5 w-3.5 text-rose-600" />
          )}
          <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
            {change}
          </span>
          <span className="font-normal text-slate-400">vs last month</span>
        </div>
      )}
    </div>
  );
}

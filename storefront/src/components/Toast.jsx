import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Toast() {
  const { toast } = useStore();
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-navy-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
      ) : (
        <Info className="h-4 w-4 text-brand-400 shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}

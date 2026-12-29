import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

export default function Toast() {
  const { toast } = useAdmin();
  if (!toast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-navy-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
      {toast.type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
      ) : (
        <Info className="h-4 w-4 text-brand-400 shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}

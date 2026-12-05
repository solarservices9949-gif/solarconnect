import React from 'react';
import { Bell, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LiveToast() {
  const { toast, dismissToast } = useAuth();
  if (!toast) return null;

  return (
    <div className="fixed bottom-20 right-5 z-50 max-w-sm rounded-xl border border-emerald-200 bg-navy-900 p-4 text-white shadow-2xl">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-solar-yellow/20 p-2 text-solar-yellow">
          <Bell className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold text-solar-yellow">{toast.title}</p>
          <p className="mt-0.5 text-xs text-slate-200">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="rounded p-1 text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

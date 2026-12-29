import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

export default function ProfilePage() {
  const { showToast } = useAdmin();
  const [name, setName] = useState('Admin User');
  const [email, setEmail] = useState('admin@bhoomimart.in');
  const [role] = useState('Store Manager');

  const handleSave = (e) => {
    e.preventDefault();
    showToast('Admin profile saved');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Admin Profile</h1>
        <p className="text-sm text-slate-500">Manage your administrator profile settings.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-xl font-extrabold text-white">
            AD
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{name}</h2>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mt-0.5">
              <ShieldCheck className="h-4 w-4" />
              {role}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600">Display Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              Update Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

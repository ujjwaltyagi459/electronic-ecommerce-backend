import React from 'react';
import { History } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

export default function LoginActivityPage() {
  const { loginActivity } = useAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Login Activity</h1>
        <p className="text-sm text-slate-500">
          Recorded sign-in and sign-out events for the admin console.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loginActivity.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <History className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">No login events recorded yet</p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              Session events will appear here after signing in or out.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loginActivity.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{evt.user}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          evt.event.includes('Logout')
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {evt.event}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {new Date(evt.timestamp).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{evt.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

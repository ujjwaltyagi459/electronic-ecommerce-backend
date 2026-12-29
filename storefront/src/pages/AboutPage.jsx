import React from 'react';
import { ShieldCheck, Image as ImageIcon } from 'lucide-react';
import Breadcrumb from '../components/Breadcrumb';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'About & Image Credits' }]} />

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
        <h1 className="text-3xl font-extrabold text-slate-900">
          About BHOOMIMART Storefront
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          BHOOMIMART is a modern, frontend-only e-commerce storefront focused exclusively on
          <strong> Electronics (home appliances & audio/visual)</strong>, <strong>Electrical fixtures & lighting</strong>,
          and <strong>Furniture</strong>. Mobile phones, laptops, computers, and computer accessories
          are strictly excluded by design.
        </p>

        <div className="rounded-2xl bg-slate-50 p-5 space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            Architecture & Backend Status
          </h2>
          <p className="text-sm text-slate-600">
            No backend, database, or payment gateway is connected. All catalog items, cart state,
            wishlists, and orders are persisted smoothly in your browser for fast browsing.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-5 space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ImageIcon className="h-4 w-4 text-brand-600" />
            Pexels Image Licensing
          </h2>
          <p className="text-sm text-slate-600">
            Product and banner images are sourced from{' '}
            <a
              href="https://www.pexels.com/license/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand-600 hover:underline"
            >
              Pexels
            </a>{' '}
            under the Pexels License or created as local studio product renders and saved inside <code>public/assets/products/</code> and <code>public/assets/banners/</code>.
            A full photo ID and URL reference table is maintained in <code>public/assets/IMAGE_CREDITS.md</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

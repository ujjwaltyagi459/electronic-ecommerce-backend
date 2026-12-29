import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCategoryFallback } from '../services/mockData';

const CATEGORY_SLIDE_INTERVAL_MS = 2000;

export default function CategoryCard({ category, images = [] }) {
  const slideImages = useMemo(() => {
    const unique = [...new Set([category.image, ...images].filter(Boolean))];
    return unique.length > 0 ? unique : [getCategoryFallback(category.slug)];
  }, [category.image, category.slug, images]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slideImages.length <= 1) return;

    const tick = () => {
      if (!document.hidden) {
        setActiveIndex((prev) => (prev + 1) % slideImages.length);
      }
    };

    const timer = setInterval(tick, CATEGORY_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [slideImages.length]);

  const safeIndex = activeIndex >= slideImages.length ? 0 : activeIndex;

  return (
    <Link
      to={`/products?category=${category.slug}`}
      className="group flex flex-col gap-3 focus:outline-none"
      aria-label={`Browse ${category.name}`}
    >
      {/* Category Name Strictly Outside & Above Image */}
      <h3 className="text-center text-lg font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-brand-600 sm:text-xl">
        {category.name}
      </h3>

      {/* Full-Width 3:2 Landscape Image-Only Card — Zero Side White Space, Zero Overlay */}
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand-200 group-hover:shadow-lg">
        {slideImages.map((src, idx) => (
          <img
            key={`${category.slug}-${src}`}
            src={src}
            alt={category.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = getCategoryFallback(category.slug);
            }}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-in-out ${
              idx === safeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
        ))}
      </div>
    </Link>
  );
}

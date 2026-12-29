import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getCategoryFallback } from '../services/mockData';
import RatingStars from './RatingStars';
import QuantityStepper from './QuantityStepper';

const CATEGORY_BADGE_MAP = {
  electronics: 'text-blue-700 bg-blue-50',
  electrical: 'text-amber-800 bg-amber-50',
  furniture: 'text-emerald-800 bg-emerald-50',
};

export default function ProductCard({ product }) {
  const { toggleWishlist, isInWishlist } = useStore();
  const wishlisted = isInWishlist(product.id);
  const discount =
    typeof product.discount === 'number'
      ? product.discount
      : product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const fallback = getCategoryFallback(product.category);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Link to={`/products/${product.id}`} className="block h-full w-full">
          <img
            src={product.image || fallback}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = fallback;
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discount > 0 && (
            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
              -{discount}%
            </span>
          )}
          {product.badge && (
            <span className="rounded-full bg-navy-900/85 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              {product.badge}
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105 ${
            wishlisted ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`rounded-md px-2 py-0.5 font-semibold uppercase tracking-wide ${
              CATEGORY_BADGE_MAP[product.category] || 'text-slate-600 bg-slate-100'
            }`}
          >
            {product.categoryLabel}
          </span>
          <span className="truncate font-medium text-slate-500">
            {product.brand}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900 transition hover:text-brand-600"
        >
          {product.name}
        </Link>

        <p className="mt-0.5 text-[11px] text-slate-400">{product.subcategory}</p>

        <div className="mt-2">
          <RatingStars rating={product.rating} count={product.reviewCount} />
        </div>

        <div className="mt-auto flex flex-col gap-2.5 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <div className="text-base font-bold text-slate-900 sm:text-lg">
              {formatINR(product.price)}
            </div>
            {product.mrp > product.price && (
              <div className="text-xs text-slate-400 line-through">
                {formatINR(product.mrp)}
              </div>
            )}
          </div>

          <div className="w-full sm:w-auto">
            <QuantityStepper product={product} size="sm" label="Add to Cart" />
          </div>
        </div>
      </div>
    </div>
  );
}

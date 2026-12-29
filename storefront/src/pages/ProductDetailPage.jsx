import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Heart,
  RotateCcw,
  ShieldCheck,
  Truck,
  Zap,
} from 'lucide-react';
import { productService } from '../services/productService';
import { normalizeProduct, productsApi } from '../services/api';
import { formatINR, getCategoryFallback } from '../services/mockData';
import { useStore } from '../context/StoreContext';
import Breadcrumb from '../components/Breadcrumb';
import RatingStars from '../components/RatingStars';
import ProductCard from '../components/ProductCard';
import ProductReviews from '../components/ProductReviews';
import EmptyState from '../components/EmptyState';
import QuantityStepper, { BUTTON_SIZE_CLASSES } from '../components/QuantityStepper';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    isApiMode,
    products: allProducts = [],
    catalogLoading,
    catalogError,
    cart,
    startBuyNow,
    toggleWishlist,
    isInWishlist,
    addRecentlyViewed,
    recentlyViewed,
  } = useStore();
  const [liveProduct, setLiveProduct] = useState(null);
  const [liveDetailLoading, setLiveDetailLoading] = useState(false);

  useEffect(() => {
    if (!isApiMode || !id) {
      setLiveProduct(null);
      return;
    }
    let active = true;
    setLiveDetailLoading(true);
    productsApi
      .getById(id)
      .then((res) => {
        if (!active) return;
        setLiveProduct(res?.data ? normalizeProduct(res.data) : null);
      })
      .catch(() => {
        if (active) setLiveProduct(null);
      })
      .finally(() => {
        if (active) setLiveDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isApiMode, id]);

  const product = useMemo(
    () => liveProduct || allProducts.find((p) => p.id === id) || null,
    [liveProduct, allProducts, id]
  );

  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (product) {
      addRecentlyViewed(product);
      setSelectedImage(0);
    }
  }, [product, addRecentlyViewed]);

  const recentlyViewedItems = useMemo(
    () =>
      recentlyViewed
        .filter((rid) => rid !== id)
        .map((rid) => allProducts.find((p) => p.id === rid))
        .filter(Boolean)
        .slice(0, 4),
    [recentlyViewed, id, allProducts]
  );

  if (catalogLoading || liveDetailLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        Loading product details from backend...
      </div>
    );
  }

  if (catalogError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          Backend error: {catalogError}
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Product not found"
          description="The item you are looking for may have been removed or the link is incorrect."
          actionLabel="Back to Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const fallback = getCategoryFallback(product.category);
  const gallery = product.images?.length ? product.images : [product.image || fallback];
  const safeIdx = Math.min(selectedImage, gallery.length - 1);
  const wishlisted = isInWishlist(product.id);
  const discount =
    typeof product.discount === 'number'
      ? product.discount
      : product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const related = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);
  const availability =
    product.availability ||
    (product.stock <= 0 ? 'Out of Stock' : product.stock <= 5 ? 'Low Stock' : 'In Stock');
  const outOfStock = (product.stock ?? 0) <= 0;

  const cartQty = cart.find((c) => c.id === product.id)?.quantity || 1;

  const handleBuyNow = () => {
    if (startBuyNow(product, cartQty)) {
      navigate('/checkout?mode=buynow');
    }
  };

  return (
    <div className="safe-bottom-pad mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:pb-12">
      <Breadcrumb
        items={[
          { label: 'Products', to: '/products' },
          { label: product.categoryLabel, to: `/products?category=${product.category}` },
          {
            label: product.subcategory,
            to: `/products?category=${product.category}&subcategory=${encodeURIComponent(
              product.subcategory
            )}`,
          },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:grid-cols-12 lg:p-10">
        {/* Left: Product Image Gallery */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
            <img
              src={gallery[safeIdx]}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallback;
              }}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md backdrop-blur transition hover:scale-105 ${
                wishlisted ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'
              }`}
            >
              <Heart className={`h-5 w-5 shrink-0 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    safeIdx === idx
                      ? 'border-brand-600 ring-2 ring-brand-500/20'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = fallback;
                    }}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Description + Category-Specific Specs */}
          <div className="mt-8 hidden lg:block">
            <h2 className="text-base font-bold text-slate-900">Product Overview</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </div>
        </div>

        {/* Right: Sticky Purchase Panel (Desktop) */}
        <div className="lg:col-span-6">
          <div className="flex flex-col lg:sticky lg:top-28">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700">
                {product.categoryLabel}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">
                {product.subcategory}
              </span>
              <span className="font-mono text-slate-400">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium text-slate-500">
                by <strong className="text-slate-800">{product.brand}</strong>
              </span>
              <RatingStars rating={product.rating} count={product.reviewCount} />
            </div>

            {/* Price & Discount Box */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                    {discount}% Off
                  </span>
                </>
              )}
              <p className="w-full text-xs text-slate-500">
                Inclusive of all taxes · Free delivery above ₹5,000
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 lg:hidden">
              {product.description}
            </p>

            {/* Stock / Availability */}
            <div
              className={`mt-4 flex items-center gap-2 text-sm font-semibold ${
                outOfStock
                  ? 'text-rose-600'
                  : availability === 'Low Stock'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {outOfStock ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {availability} ({product.stock} unit{product.stock === 1 ? '' : 's'} left)
              </span>
            </div>

            {/* Equal 100%-Width Vertically Stacked Purchase Buttons (h-12 each) */}
            <div className="mt-6 flex flex-col gap-3">
              <QuantityStepper product={product} size="md" fullWidth label="Add to Cart" />

              {!outOfStock && (
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className={`inline-flex w-full items-center justify-center whitespace-nowrap bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 ${BUTTON_SIZE_CLASSES.md}`}
                >
                  <Zap className="h-4 w-4 shrink-0 text-[#FFE500]" />
                  <span>Buy Now</span>
                </button>
              )}
            </div>

            {/* Trust Strip */}
            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-center text-xs text-slate-600">
              <div className="flex flex-col items-center gap-1">
                <Truck className="h-4 w-4 text-brand-600" />
                <span>Free Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                <span>{product.specs?.Warranty?.split(' ').slice(0, 2).join(' ') || 'Warranty'}</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RotateCcw className="h-4 w-4 text-brand-600" />
                <span>10-Day Return</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category-Specific Specifications */}
      {product.specs && (
        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 lg:p-8">
          <h2 className="text-lg font-bold text-slate-900">
            {product.categoryLabel} Specifications
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Object.entries(product.specs).map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 text-sm"
              >
                <span className="font-medium text-slate-500">{key}</span>
                <span className="text-right font-semibold text-slate-900">{value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Product Reviews (wired to /api/v1/reviews/product/:productId) */}
      <ProductReviews productId={product.id} />

      {/* Related Products (strictly same category) */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 text-2xl font-extrabold text-slate-900">
            More in {product.categoryLabel}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewedItems.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Clock className="h-5 w-5 text-slate-500" />
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedItems.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Bottom Sticky Purchase Bar (iPhone safe-area aware) */}
      <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 pt-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur sm:px-4 lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <div className="mr-1 shrink-0">
            <p className="text-sm font-extrabold leading-none text-slate-900">
              {formatINR(product.price)}
            </p>
            {discount > 0 && (
              <p className="mt-0.5 text-[10px] font-bold text-rose-600">{discount}% off</p>
            )}
          </div>
          <div className="flex-1">
            <QuantityStepper product={product} size="sm" fullWidth label="Add to Cart" />
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className={`inline-flex flex-1 items-center justify-center whitespace-nowrap bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 disabled:bg-slate-300 ${BUTTON_SIZE_CLASSES.sm}`}
          >
            <Zap className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  ArrowRight,
  Clock,
  Flame,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Truck,
  Tv,
  Zap,
} from 'lucide-react';
import { productService } from '../services/productService';
import { getEligibleSlides } from '../services/bannerService';
import { useStore } from '../context/StoreContext';
import CategoryCard from '../components/CategoryCard';
import ProductCard from '../components/ProductCard';
import HeroSlider from '../components/HeroSlider';

// Verified landscape-only images per category for full-width 3:2 CategoryCard sliders (no portrait side gaps)
const CATEGORY_LANDSCAPE_SLIDES = {
  electronics: [
    '/assets/banners/electronics-banner.jpg',
    '/assets/products/electronics/refrigerator.jpg',
    '/assets/products/electronics/air-conditioner.jpg',
  ],
  electrical: [
    '/assets/banners/electrical-banner.jpg',
    '/assets/products/electrical/ceiling-fan.jpg',
    '/assets/products/electrical/led-light.jpg',
    '/assets/products/electrical/electrical-wires.jpg',
    '/assets/products/electrical/electrical-accessories.jpg',
  ],
  furniture: [
    '/assets/banners/furniture-banner.jpg',
    '/assets/products/furniture/sofa.jpg',
    '/assets/products/furniture/bed.jpg',
    '/assets/products/furniture/wardrobe.jpg',
    '/assets/products/furniture/dining-table.jpg',
    '/assets/products/furniture/study-table.jpg',
  ],
};

const CATEGORY_ICON_MAP = {
  electronics: Tv,
  electrical: Zap,
  furniture: Armchair,
};

const CATEGORY_BUTTON_CLASS = {
  electronics: 'bg-brand-600 hover:bg-brand-700 text-white',
  electrical: 'bg-brand-600 hover:bg-brand-700 text-white',
  furniture: 'bg-brand-600 hover:bg-brand-700 text-white',
};

const CATEGORY_ACCENT_TEXT = {
  electronics: 'text-blue-700',
  electrical: 'text-amber-700',
  furniture: 'text-emerald-700',
};

const CATEGORY_ORDER = ['electronics', 'electrical', 'furniture'];

function interleaveByCategory(items, maxItems) {
  const buckets = new Map();
  CATEGORY_ORDER.forEach((cat) => buckets.set(cat, []));

  items.forEach((item) => {
    const key = item.category || 'other';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  });

  const result = [];
  const seen = new Set();
  const keys = Array.from(buckets.keys());
  let added = true;

  while (added && result.length < maxItems) {
    added = false;
    for (const key of keys) {
      const list = buckets.get(key);
      if (list && list.length > 0) {
        const next = list.shift();
        if (!seen.has(next.id)) {
          seen.add(next.id);
          result.push(next);
          added = true;
          if (result.length >= maxItems) break;
        }
      }
    }
  }

  return result;
}

export default function HomePage() {
  const {
    isApiMode,
    catalogSource,
    categories = [],
    products: allProducts = [],
    catalogLoading,
    catalogError,
    recentlyViewed,
  } = useStore();
  const rawBanners = productService.getBanners();
  const banners = useMemo(
    () => getEligibleSlides(rawBanners, allProducts),
    [rawBanners, allProducts]
  );

  const bestSellers = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isBestSeller);
    const pool = (flagged.length > 0 ? flagged : allProducts)
      .slice()
      .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    return interleaveByCategory(pool, 8);
  }, [allProducts]);

  const trendingProducts = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isTrending);
    const pool = flagged.length > 0 ? flagged : allProducts;
    return [...pool].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 4);
  }, [allProducts]);

  const specialDeals = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isSpecialDeal);
    const pool =
      flagged.length > 0
        ? flagged
        : allProducts.filter((p) => Number(p.discount) > 0);
    const sorted = [...pool].sort((a, b) => b.discount - a.discount);
    return interleaveByCategory(sorted, 8);
  }, [allProducts]);

  const recommendedProducts = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isRecommended);
    const pool = flagged.length > 0 ? flagged : allProducts;
    return [...pool].sort((a, b) => b.rating - a.rating).slice(0, 4);
  }, [allProducts]);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => allProducts.find((p) => p.id === id))
        .filter(Boolean)
        .slice(0, 4),
    [recentlyViewed, allProducts]
  );

  return (
    <div>
      {/* 1. Hero Image Slider */}
      <HeroSlider slides={banners} products={allProducts} />

      {catalogError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            Backend error: {catalogError}
          </div>
        </div>
      )}
      {catalogLoading && (
        <div className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-500">
          Loading live catalogue from backend...
        </div>
      )}
      {isApiMode && !catalogLoading && !catalogError && allProducts.length < 24 && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
          >
            <span>
              <strong>Live Backend Mode:</strong> Showing {allProducts.length} product(s) across{' '}
              {categories.length} category(ies) returned by Render API. Your full 24-product local
              catalogue remains safely preserved in <code className="rounded bg-amber-100 px-1 py-0.5">.env.mock.backup</code> (source: {catalogSource}).
            </span>
          </div>
        </div>
      )}

      {/* 2. Trending Products */}
      {trendingProducts.length > 0 && (
        <section className="border-b border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-amber-700">
                  <TrendingUp className="h-3.5 w-3.5" /> Most Viewed
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Trending Products</h2>
              </div>
              <Link to="/products?sort=popular" className="text-xs font-bold text-brand-600 hover:underline">
                Explore →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {trendingProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-600">
                <Flame className="h-3.5 w-3.5" /> Customer Favorites
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Best Sellers</h2>
            </div>
            <Link to="/products?sort=popular" className="text-xs font-bold text-brand-600 hover:underline">
              See All →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Special Deals */}
      {specialDeals.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-rose-600">
                  <Tag className="h-3.5 w-3.5" /> Verified Discounts
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Special Deals</h2>
              </div>
              <Link to="/products?deals=true" className="text-xs font-bold text-rose-600 hover:underline">
                All Deals →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {specialDeals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Recommended For You */}
      {recommendedProducts.length > 0 && (
        <section className="border-t border-slate-200 bg-slate-50 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" /> Top Rated
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Recommended For You</h2>
              </div>
              <Link to="/products?sort=rating" className="text-xs font-bold text-brand-600 hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommendedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Recently Viewed (Dynamic from localStorage — zero fake items) */}
      {recentlyViewedProducts.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Your Activity
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Recently Viewed</h2>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Shop by Category (Existing Category Cards) */}
      <section className="border-t border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Shop By Department
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Browse All ({allProducts.length}) <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {categories.map((cat) => (
              <CategoryCard
                key={cat.id}
                category={cat}
                images={CATEGORY_LANDSCAPE_SLIDES[cat.slug] || []}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 8. Trust & Delivery Strip */}
      <section className="border-t border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Truck, title: 'Free Delivery', sub: 'Orders above ₹5,000' },
            { icon: ShieldCheck, title: 'Trusted Warranty', sub: 'Up to 10 Years coverage' },
            { icon: Zap, title: 'Energy Efficient', sub: 'BLDC & 5-Star rated' },
            { icon: Tag, title: 'Special Offers', sub: 'WELCOME10 · HOME15' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Three Clearly Separated Category Sections */}
      {categories.map((cat) => {
        const categoryProducts = allProducts.filter((p) => p.category === cat.slug);

        return (
          <section
            key={cat.id}
            id={cat.slug}
            className={`border-t border-slate-200 bg-gradient-to-b ${cat.sectionBg} py-12`}
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <Link
                to={`/products?category=${cat.slug}`}
                aria-label={`Browse ${cat.name}`}
                className="group relative mb-7 block overflow-hidden rounded-3xl bg-slate-900 shadow-md transition-shadow duration-300 hover:shadow-xl"
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = cat.fallbackImage;
                  }}
                  className="h-52 w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] sm:h-64 lg:h-72"
                />
                {/* Subtle readability scrim only — keeps banner image bright & crisp */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/15 to-transparent" />
                <div className="absolute inset-0 flex items-end p-6 sm:p-10">
                  <h2 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] sm:text-5xl">
                    {cat.name}
                  </h2>
                </div>
              </Link>

              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {cat.subcategories.map((sub) => (
                    <Link
                      key={sub}
                      to={`/products?category=${cat.slug}&subcategory=${encodeURIComponent(sub)}`}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition hover:shadow-sm ${cat.badgeClass}`}
                    >
                      {sub}
                    </Link>
                  ))}
                </div>
                <Link
                  to={`/products?category=${cat.slug}`}
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    CATEGORY_ACCENT_TEXT[cat.slug] || 'text-brand-600'
                  } hover:underline`}
                >
                  Shop {cat.name} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categoryProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

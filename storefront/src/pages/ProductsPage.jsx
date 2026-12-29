import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

const PAGE_SIZE = 9;

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    categories = [],
    products: allProducts = [],
    catalogLoading,
    catalogError,
  } = useStore();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSubcategory = searchParams.get('subcategory') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';
  const initialDeals = searchParams.get('deals') === 'true';

  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState(initialSort);
  const [maxPrice, setMaxPrice] = useState(100000);
  const [dealsOnly, setDealsOnly] = useState(initialDeals);
  const [page, setPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync URL query params when navigated from header / homepage links
  React.useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
    setSubcategory(searchParams.get('subcategory') || 'all');
    setSearch(searchParams.get('search') || '');
    setSort(searchParams.get('sort') || 'featured');
    setDealsOnly(searchParams.get('deals') === 'true');
    setPage(1);
  }, [searchParams]);

  const activeCategoryObj = categories.find((c) => c.slug === category);

  const filteredProducts = useMemo(() => {
    let result = [...allProducts];

    if (category !== 'all') {
      result = result.filter((p) => p.category === category);
    }
    if (subcategory !== 'all') {
      result = result.filter((p) => p.subcategory === subcategory);
    }
    if (dealsOnly) {
      result = result.filter((p) => p.mrp > p.price && ((p.mrp - p.price) / p.mrp) * 100 >= 20);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
      );
    }
    result = result.filter((p) => p.price <= maxPrice);

    switch (sort) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'popular':
        result.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      default:
        result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }

    return result;
  }, [allProducts, category, subcategory, dealsOnly, search, maxPrice, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleCategoryChange = (slug) => {
    setCategory(slug);
    setSubcategory('all');
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    next.delete('subcategory');
    setSearchParams(next);
  };

  const handleSubcategoryChange = (sub) => {
    setSubcategory(sub);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (sub === 'all') {
      next.delete('subcategory');
    } else {
      next.set('subcategory', sub);
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setCategory('all');
    setSubcategory('all');
    setSearch('');
    setSort('featured');
    setMaxPrice(100000);
    setDealsOnly(false);
    setPage(1);
    setSearchParams({});
  };

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
          Filters
        </h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-medium text-brand-600 hover:underline"
        >
          Reset all
        </button>
      </div>

      {/* Category */}
      <div>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Category
        </p>
        <div className="space-y-1.5">
          {[
            { slug: 'all', name: 'All Categories', count: allProducts.length },
            ...categories.map((c) => ({
              slug: c.slug,
              name: c.name,
              count: allProducts.filter((p) => p.category === c.slug).length,
            })),
          ].map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => handleCategoryChange(item.slug)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                category === item.slug
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{item.name}</span>
              <span className="text-xs opacity-70">{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Subcategory */}
      {activeCategoryObj && (
        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {activeCategoryObj.name} Subcategories
          </p>
          <div className="space-y-1.5">
            {['all', ...activeCategoryObj.subcategories].map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubcategoryChange(sub)}
                className={`block w-full rounded-xl px-3 py-1.5 text-left text-xs font-medium transition ${
                  subcategory === sub
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-brand-50'
                }`}
              >
                {sub === 'all' ? `All ${activeCategoryObj.name}` : sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-slate-500">
            Max Price
          </span>
          <span className="font-bold text-slate-900">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min="1000"
          max="100000"
          step="1000"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-brand-600"
        />
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>₹1,000</span>
          <span>₹1,00,000</span>
        </div>
      </div>

      {/* Deals */}
      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <input
          type="checkbox"
          checked={dealsOnly}
          onChange={(e) => {
            setDealsOnly(e.target.checked);
            setPage(1);
          }}
          className="h-4 w-4 rounded accent-brand-600"
        />
        <span className="text-sm font-medium text-slate-700">
          Special Deals (20%+ off)
        </span>
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {catalogError && (
        <div role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          Backend error: {catalogError}
        </div>
      )}
      {catalogLoading && (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
          Loading live products from backend...
        </div>
      )}
      <Breadcrumb
        items={[
          { label: 'Products', to: '/products' },
          ...(activeCategoryObj
            ? [{ label: activeCategoryObj.name, to: `/products?category=${activeCategoryObj.slug}` }]
            : []),
          ...(subcategory !== 'all' ? [{ label: subcategory }] : []),
        ]}
      />

      {/* Category-specific Header Banner — Image + Category Name Only */}
      {activeCategoryObj && (
        <div className="relative mb-7 overflow-hidden rounded-3xl bg-slate-900 shadow-md">
          <img
            src={activeCategoryObj.image}
            alt={activeCategoryObj.name}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = activeCategoryObj.fallbackImage;
            }}
            className="h-44 w-full object-cover object-center sm:h-56 lg:h-64"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/15 to-transparent" />
          <div className="absolute inset-0 flex items-end p-6 sm:p-10">
            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] sm:text-5xl">
              {activeCategoryObj.name}
            </h1>
          </div>
        </div>
      )}

      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          {!activeCategoryObj && (
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {dealsOnly ? 'Special Deals' : 'All Products'}
            </h1>
          )}
          <p className="mt-1 text-sm text-slate-500">
            Showing {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
            {activeCategoryObj ? ` strictly in ${activeCategoryObj.name}` : ' across Electronics, Electrical & Furniture'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by keyword or SKU..."
              className="w-48 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none sm:w-56"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-5">
            {filterPanel}
          </div>
        </aside>

        {/* Mobile Filters Drawer */}
        {showMobileFilters && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setShowMobileFilters(false)}
            />
            <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-6 shadow-2xl">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMobileFilters(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {paginatedProducts.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products found"
              description="Try clearing some filters or searching with a different keyword."
              actionLabel="Browse All Products"
              actionTo="/products"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-9 w-9 rounded-xl text-sm font-semibold transition ${
                        page === num
                          ? 'bg-brand-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

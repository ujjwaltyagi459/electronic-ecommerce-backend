import React, { useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { productService } from '../services/productService';
import { formatINR, getCategoryFallback } from '../services/mockData';

export default function Header() {
  const { isApiMode, cartCount, wishlist, isLoggedIn, customer, products: allProducts = [] } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [allProducts, searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    setShowSuggestions(false);
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Top Announcement Bar */}
      <div className="bg-navy-900 text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 text-[11px] sm:px-6 sm:text-xs lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate">
              Free delivery above ₹5,000
              {!isApiMode && (
                <>
                  {' '}· Code <strong className="text-white">WELCOME10</strong> /{' '}
                  <strong className="text-white">HOME15</strong>
                </>
              )}
            </span>
          </div>
          <div className="hidden shrink-0 items-center gap-4 text-slate-300 sm:flex">
            <Link to="/about" className="hover:text-white">
              About Us
            </Link>
            <Link to="/account" className="hover:text-white">
              Track Orders
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white sm:h-10 sm:w-10">
            <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold leading-none tracking-tight text-slate-900 sm:text-lg">
              BHOOMI<span className="text-brand-600">MART</span>
            </span>
            <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-wider text-slate-500 sm:block">
              Electronics · Electrical · Furniture
            </span>
          </div>
        </Link>

        {/* Pill-Shaped Rounded Search Bar with Live Suggestions (Desktop) */}
        <form
          onSubmit={handleSearch}
          className="relative hidden max-w-xl flex-1 md:block"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search TVs, ACs, fans, LED lights, MCB, sofas, beds, wardrobes..."
              className="h-11 w-full rounded-full border border-[#E0E0E0] bg-[#F1F3F6] pl-11 pr-24 text-sm text-[#212121] placeholder:text-[#70757A] transition focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  inputRef.current?.focus();
                }}
                className="absolute right-[5.1rem] top-1/2 -translate-y-1/2 rounded-full p-1 text-[#70757A] hover:text-[#212121]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1 top-1/2 h-9 -translate-y-1/2 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              Search
            </button>
          </div>

          {/* Live Dynamic Suggestions Dropdown */}
          {showSuggestions && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {suggestions.length === 0 ? (
                <div className="px-4 py-4 text-center text-xs text-slate-500">
                  No products matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {suggestions.map((p) => (
                    <li key={p.id}>
                      <Link
                        to={`/products/${p.id}`}
                        onMouseDown={() => setShowSuggestions(false)}
                        className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-slate-50"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getCategoryFallback(p.category);
                          }}
                          className="h-10 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {p.categoryLabel} · {p.subcategory} · {p.brand}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-slate-900">
                          {formatINR(p.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="submit"
                      className="w-full bg-slate-50 py-2 text-center text-xs font-semibold text-brand-600 hover:bg-brand-50"
                    >
                      View all results for &ldquo;{searchQuery}&rdquo;
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </form>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 items-center gap-2 rounded-xl px-2.5 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="hidden text-sm font-medium lg:inline">Cart</span>
          </Link>

          <Link
            to="/account"
            aria-label="Customer Account"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:h-10 sm:gap-2 sm:px-3"
          >
            <User className="h-4 w-4 text-slate-500" />
            <span className="hidden max-w-[90px] truncate sm:inline">
              {isLoggedIn ? customer.name.split(' ')[0] : 'Login'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <nav className="hidden border-t border-slate-100 bg-white md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" end className={navLinkClass}>
              All Products ({allProducts.length})
            </NavLink>
            <Link
              to="/products?category=electronics"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-600"
            >
              Electronics
            </Link>
            <Link
              to="/products?category=electrical"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-amber-600"
            >
              Electrical
            </Link>
            <Link
              to="/products?category=furniture"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-emerald-700"
            >
              Furniture
            </Link>
            <Link
              to="/products?deals=true"
              className="text-sm font-semibold text-rose-600 transition-colors hover:text-rose-700"
            >
              Special Deals
            </Link>
          </div>
          <span className="text-xs text-slate-400">
            TVs · Appliances · Lighting · Fans · Furniture
          </span>
        </div>
      </nav>

      {/* Mobile Search & Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 md:hidden">
          <form onSubmit={handleSearch} className="mb-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, brands, SKU..."
                className="h-10 w-full rounded-full border border-[#E0E0E0] bg-[#F1F3F6] pl-10 pr-3 text-sm text-[#212121] focus:border-brand-600 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              Go
            </button>
          </form>
          <div className="flex flex-col space-y-1">
            {[
              { label: 'Home', to: '/' },
              { label: 'All Products', to: '/products' },
              { label: 'Electronics', to: '/products?category=electronics' },
              { label: 'Electrical', to: '/products?category=electrical' },
              { label: 'Furniture', to: '/products?category=furniture' },
              { label: 'Special Deals', to: '/products?deals=true' },
              { label: 'Wishlist', to: '/wishlist' },
              { label: 'Account / Login', to: '/account' },
              { label: 'About & Image Credits', to: '/about' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

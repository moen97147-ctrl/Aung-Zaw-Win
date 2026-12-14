import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  GitCompareArrows,
  Globe,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { XING_TAI_MAPS_EMBED_URL, XING_TAI_MAPS_URL } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { BrandLogo } from './BrandLogo';
import { PromotionalPopup } from './PromotionalPopup';

export function Layout({ children }: { children: React.ReactNode }) {
  const { lang, toggleLang, t, siteSettings, navCategories, navSolutions, compareIds, clearCompare, isAdmin } =
    useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'products' | 'solutions' | 'more' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [contactFabOpen, setContactFabOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchOpen(false);
        setMobileOpen(false);
        setContactFabOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const primaryPhone = siteSettings.phones[0] || '09-795015853';
  const cleanTel = (p: string) => `tel:${p.replace(/[^0-9+]/g, '')}`;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#102D50]">
      {/* Sticky Single-Row Top Header */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-[#102D50]/10"
      >
        <div className="max-w-[1380px] mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" aria-label="XING TAI Solar Service Center Home" className="shrink-0">
            <BrandLogo logoUrl={siteSettings.logoUrl} />
          </Link>

          {/* Zone 2: Single-Line Navigation (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13.5px] font-medium text-[#102D50]/80"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.home}
            </Link>

            {/* Products Mega Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('products')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === 'products' ? null : 'products'))}
                aria-expanded={openDropdown === 'products'}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] cursor-pointer ${
                  isActive('/products') ? 'text-[#2391FF]' : ''
                }`}
              >
                {t.nav.products}
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openDropdown === 'products' && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1 w-[540px]">
                  <div className="bg-white border border-[#102D50]/12 rounded-xl shadow-lg p-5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {navCategories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/products?category=${cat.slug}`}
                          className="group flex flex-col px-3 py-2.5 rounded-lg hover:bg-[#F5F7FA] transition-colors"
                        >
                          <span className="text-sm font-semibold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                            {getLocalized(cat.name, lang)}
                          </span>
                          <span className="text-xs text-[#102D50]/60 line-clamp-1 mt-0.5">
                            {getLocalized(cat.description, lang)}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#102D50]/10 flex items-center justify-between text-xs">
                      <Link
                        to="/products"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#2391FF] hover:text-[#127CE6]"
                      >
                        {t.nav.viewAllProducts}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to="/compare"
                        className="text-[#102D50]/70 hover:text-[#102D50] font-medium"
                      >
                        {t.nav.compare} ({compareIds.length})
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Solar Solutions Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('solutions')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === 'solutions' ? null : 'solutions'))}
                aria-expanded={openDropdown === 'solutions'}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] cursor-pointer ${
                  isActive('/solutions') ? 'text-[#2391FF]' : ''
                }`}
              >
                {t.nav.solutions}
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openDropdown === 'solutions' && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1 w-[460px]">
                  <div className="bg-white border border-[#102D50]/12 rounded-xl shadow-lg p-5">
                    <div className="grid grid-cols-1 gap-1">
                      {navSolutions.map((sol) => (
                        <Link
                          key={sol.id}
                          to={`/solutions/${sol.slug}`}
                          className="group flex flex-col px-3 py-2 rounded-lg hover:bg-[#F5F7FA] transition-colors"
                        >
                          <span className="text-sm font-semibold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                            {getLocalized(sol.title, lang)}
                          </span>
                          <span className="text-xs text-[#102D50]/60 line-clamp-1 mt-0.5">
                            {getLocalized(sol.summary, lang)}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#102D50]/10 flex items-center justify-between text-xs">
                      <Link
                        to="/solutions"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#2391FF] hover:text-[#127CE6]"
                      >
                        {t.nav.viewAllSolutions}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to="/calculators"
                        className="text-[#102D50]/70 hover:text-[#102D50] font-medium"
                      >
                        {t.nav.calculators}
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/services"
              className={`whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/services') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.services}
            </Link>

            <Link
              to="/projects"
              className={`whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/projects') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.projects}
            </Link>

            <Link
              to="/downloads"
              className={`hidden xl:inline whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/downloads') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.downloads}
            </Link>

            <Link
              to="/about"
              className={`hidden xl:inline whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/about') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.about}
            </Link>

            <Link
              to="/news"
              className={`hidden xl:inline whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/news') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.news}
            </Link>

            <Link
              to="/careers"
              className={`hidden xl:inline whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/careers') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.careers}
            </Link>

            <Link
              to="/contact"
              className={`hidden xl:inline whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#2391FF] ${
                isActive('/contact') ? 'text-[#2391FF]' : ''
              }`}
            >
              {t.nav.contact}
            </Link>

            {/* Compact More dropdown on lg (1024-1279px) so nothing ever wraps */}
            <div
              className="relative xl:hidden"
              onMouseEnter={() => setOpenDropdown('more')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === 'more' ? null : 'more'))}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-2 hover:text-[#2391FF] cursor-pointer"
              >
                {t.nav.more}
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openDropdown === 'more' && (
                <div className="absolute right-0 top-full pt-1 w-48">
                  <div className="bg-white border border-[#102D50]/12 rounded-xl shadow-lg p-2 flex flex-col text-sm">
                    <Link to="/downloads" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.downloads}
                    </Link>
                    <Link to="/calculators" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.calculators}
                    </Link>
                    <Link to="/about" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.about}
                    </Link>
                    <Link to="/news" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.news}
                    </Link>
                    <Link to="/careers" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.careers}
                    </Link>
                    <Link to="/contact" className="px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
                      {t.nav.contact}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Search, Language Switcher, Primary CTA, Mobile Toggle */}
          <div className="flex items-center gap-1 min-[400px]:gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t.common.search}
              className="h-10 w-9 sm:w-10 inline-flex items-center justify-center rounded-lg text-[#102D50]/75 hover:text-[#102D50] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch Language"
              className="h-10 px-1.5 sm:px-2.5 inline-flex items-center gap-1 sm:gap-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-[#102D50] hover:bg-[#F5F7FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
              <span>{lang === 'en' ? 'EN / မြန်မာ' : 'မြန်မာ / EN'}</span>
            </button>

            <Link
              to="/quote"
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 text-[13px] font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.getQuote}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#102D50] hover:bg-[#F5F7FA] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="absolute inset-x-0 top-full bg-white border-b border-[#102D50]/12 shadow-md px-4 py-3.5">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-[#102D50]/50 shrink-0" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 h-10 px-2 text-sm text-[#102D50] bg-transparent border-0 focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 px-4 text-xs font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.common.search}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t.common.close}
                className="h-9 w-9 inline-flex items-center justify-center text-[#102D50]/60 hover:text-[#102D50] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#102D50]/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full overflow-y-auto flex flex-col p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#102D50]/10">
              <BrandLogo logoUrl={siteSettings.logoUrl} compact />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t.common.close}
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#102D50] hover:bg-[#F5F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1 text-[15px] font-medium">
              {[
                { to: '/', label: t.nav.home },
                { to: '/products', label: t.nav.products },
                { to: '/solutions', label: t.nav.solutions },
                { to: '/services', label: t.nav.services },
                { to: '/projects', label: t.nav.projects },
                { to: '/downloads', label: t.nav.downloads },
                { to: '/calculators', label: t.nav.calculators },
                { to: '/about', label: t.nav.about },
                { to: '/news', label: t.nav.news },
                { to: '/careers', label: t.nav.careers },
                { to: '/contact', label: t.nav.contact },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-3 rounded-lg transition-colors ${
                    isActive(item.to)
                      ? 'bg-[#2391FF]/10 text-[#2391FF] font-semibold'
                      : 'text-[#102D50] hover:bg-[#F5F7FA]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {compareIds.length > 0 && (
                <Link
                  to="/compare"
                  className="px-3 py-3 rounded-lg text-[#102D50] hover:bg-[#F5F7FA] flex items-center justify-between"
                >
                  <span>{t.nav.compare}</span>
                  <span className="font-mono text-xs text-[#2391FF]">{compareIds.length}</span>
                </Link>
              )}
            </nav>

            <div className="mt-auto pt-6 border-t border-[#102D50]/10 space-y-3">
              <Link
                to="/quote"
                className="w-full h-11 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.nav.getQuote}
              </Link>
              <a
                href={cleanTel(primaryPhone)}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-medium text-[#102D50] border border-[#102D50]/15 rounded-lg hover:bg-[#F5F7FA]"
              >
                <Phone className="w-4 h-4 text-[#2391FF]" />
                <span className="font-mono tabular-nums">{primaryPhone}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Compare Bar (only when user actively selects >= 1 product, non-admin pages) */}
      {compareIds.length > 0 && location.pathname !== '/compare' && (
        <div className="fixed bottom-3 sm:bottom-4 left-3 right-16 sm:left-4 sm:right-auto z-30 bg-[#102D50] text-white rounded-xl shadow-lg border border-white/10 px-3 sm:px-4 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3">
          <GitCompareArrows className="w-4 h-4 text-[#2391FF] shrink-0" />
          <span className="text-xs sm:text-sm font-medium min-w-0 truncate">
            {t.catalog.compareTrayTitle}:{' '}
            <span className="font-mono tabular-nums font-semibold">{compareIds.length}/4</span>
          </span>
          <Link
            to="/compare"
            className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-[#2391FF] hover:bg-[#127CE6] text-white rounded-md whitespace-nowrap shrink-0 transition-colors"
          >
            {t.nav.compare}
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label={t.common.clearAll}
            className="p-1 text-white/70 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact Floating Contact Shortcut (respects mobile sticky cap) */}
      <div className="fixed bottom-3 sm:bottom-4 right-3 sm:right-4 z-30 flex flex-col items-end gap-2">
        {contactFabOpen && (
          <div className="w-[calc(100vw-1.5rem)] max-w-[240px] sm:w-56 bg-white border border-[#102D50]/14 rounded-xl shadow-xl p-2 flex flex-col gap-1 text-sm">
            {siteSettings.phones.map((ph) => (
              <a
                key={ph}
                href={cleanTel(ph)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-[#F5F7FA] text-[#102D50]"
              >
                <Phone className="w-4 h-4 text-[#2391FF] shrink-0" />
                <span className="font-mono text-xs tabular-nums font-medium">{ph}</span>
              </a>
            ))}
            {siteSettings.social.viber && (
              <a
                href={siteSettings.social.viber}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#F5F7FA] text-[#102D50] text-xs font-medium"
              >
                <MessageCircle className="w-4 h-4 text-[#2391FF]" />
                <span>Viber Chat</span>
              </a>
            )}
            {siteSettings.social.messenger && (
              <a
                href={siteSettings.social.messenger}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#F5F7FA] text-[#102D50] text-xs font-medium"
              >
                <MessageCircle className="w-4 h-4 text-[#2391FF]" />
                <span>Messenger</span>
              </a>
            )}
            {siteSettings.social.whatsapp && (
              <a
                href={siteSettings.social.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#F5F7FA] text-[#102D50] text-xs font-medium"
              >
                <MessageCircle className="w-4 h-4 text-[#2391FF]" />
                <span>WhatsApp</span>
              </a>
            )}
            <Link
              to="/quote"
              onClick={() => setContactFabOpen(false)}
              className="mt-1 px-3 py-2 rounded-lg bg-[#2391FF] text-white text-center text-xs font-semibold hover:bg-[#127CE6]"
            >
              {t.nav.getQuote}
            </Link>
          </div>
        )}
        <button
          type="button"
          onClick={() => setContactFabOpen((v) => !v)}
          aria-label="Quick Contact Options"
          className="h-11 w-11 rounded-full bg-[#102D50] hover:bg-[#2391FF] text-white shadow-lg inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          {contactFabOpen ? <X className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
        </button>
      </div>

      {/* Professional Corporate Footer */}
      <footer className="bg-[#102D50] text-white mt-14 sm:mt-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <BrandLogo logoUrl={siteSettings.logoUrl} variant="dark" />
              <p className="text-sm text-white/75 leading-relaxed max-w-sm">
                {t.footer.description}
              </p>
              <p className="text-xs text-white/55 pt-1">{t.footer.pricingPolicy}</p>
            </div>

            {/* Product Categories */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.colProducts}</h3>
              <ul className="space-y-2.5 text-sm text-white/72">
                {navCategories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/products?category=${cat.slug}`}
                      className="hover:text-[#2391FF] transition-colors"
                    >
                      {getLocalized(cat.name, lang)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/products" className="text-[#2391FF] hover:underline text-xs font-medium">
                    {t.nav.viewAllProducts} →
                  </Link>
                </li>
              </ul>
            </div>

            {/* Solutions & Company */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.colCompany}</h3>
              <ul className="space-y-2.5 text-sm text-white/72">
                <li>
                  <Link to="/solutions" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.solutions}
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.services}
                  </Link>
                </li>
                <li>
                  <Link to="/projects" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.projects}
                  </Link>
                </li>
                <li>
                  <Link to="/calculators" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.calculators}
                  </Link>
                </li>
                <li>
                  <Link to="/downloads" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.downloads}
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.about}
                  </Link>
                </li>
                <li>
                  <Link to="/news" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.news}
                  </Link>
                </li>
                <li>
                  <Link to="/careers" className="hover:text-[#2391FF] transition-colors">
                    {t.nav.careers}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div className="lg:col-span-3 space-y-3 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.colContact}</h3>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                <a
                  href={XING_TAI_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#2391FF] transition-colors"
                >
                  {getLocalized(siteSettings.address, lang)}
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                <div className="flex flex-col gap-1 font-mono tabular-nums text-[13px]">
                  {siteSettings.phones.map((ph) => (
                    <a key={ph} href={cleanTel(ph)} className="hover:text-[#2391FF] transition-colors">
                      {ph}
                    </a>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#2391FF] shrink-0" />
                <a
                  href={`mailto:${siteSettings.email}`}
                  className="hover:text-[#2391FF] transition-colors break-all"
                >
                  {siteSettings.email}
                </a>
              </div>
              <p className="text-xs text-white/55 pt-1">
                {getLocalized(siteSettings.businessHours, lang)}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs text-white/75">
                {siteSettings.social.viber && (
                  <a href={siteSettings.social.viber} target="_blank" rel="noopener noreferrer" className="hover:text-[#2391FF]">
                    Viber
                  </a>
                )}
                {siteSettings.social.messenger && (
                  <a href={siteSettings.social.messenger} target="_blank" rel="noopener noreferrer" className="hover:text-[#2391FF]">
                    Messenger
                  </a>
                )}
                {siteSettings.social.whatsapp && (
                  <a href={siteSettings.social.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-[#2391FF]">
                    WhatsApp
                  </a>
                )}
                {siteSettings.social.facebook && (
                  <a href={siteSettings.social.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-[#2391FF]">
                    Facebook
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* XING TAI Showroom Google Maps Location */}
          <div className="mt-10 sm:mt-12 rounded-xl border border-white/12 bg-white/[0.04] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CC2FF]">
                  <MapPin className="w-3.5 h-3.5 text-[#2391FF]" />
                  <span>{t.footer.mapKicker}</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {t.footer.mapTitle}
                </h3>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  {getLocalized(siteSettings.address, lang)}
                </p>
                <p className="text-xs text-white/55">
                  {getLocalized(siteSettings.businessHours, lang)}
                </p>
              </div>
              <div>
                <a
                  href={XING_TAI_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2391FF] hover:bg-[#127CE6] px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.footer.openMaps}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>
            <div className="lg:col-span-7 h-52 sm:h-60 lg:h-full min-h-[210px] bg-[#0B203A] border-t lg:border-t-0 lg:border-l border-white/10">
              <iframe
                title={t.footer.mapTitle}
                src={XING_TAI_MAPS_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>

          <div className="mt-8 sm:mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55 text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} {getLocalized(siteSettings.companyName, lang)}. {t.footer.rights}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link to="/quote" className="hover:text-white transition-colors">
                {t.nav.getQuote}
              </Link>
              <Link to="/contact" className="hover:text-white transition-colors">
                {t.nav.contact}
              </Link>
              <Link to="/admin" className="hover:text-white transition-colors">
                {isAdmin ? `${t.footer.adminLink} (Signed In)` : t.footer.adminLink}
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <PromotionalPopup />
    </div>
  );
}

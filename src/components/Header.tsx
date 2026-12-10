import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Lock, Menu, Send, X } from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';

export type { AppRoute, NavigateOptions };

interface HeaderProps {
  currentRoute: AppRoute | '/404';
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
  companyName: string;
}

type DropdownKey = 'about' | 'products' | 'opportunities' | 'support' | null;

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const go = (route: AppRoute, options?: NavigateOptions) => {
    setMobileOpen(false);
    setOpenMenu(null);
    onNavigate(route, options);
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: AppRoute,
    options?: NavigateOptions
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    go(route, options);
  };

  const toggleMenu = (key: DropdownKey) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Top Utility Navy Bar */}
      <div className="bg-[#0F2D6B] text-white text-xs">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 truncate">
            <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" className="shrink-0 rounded-[2px]">
              <rect width="18" height="4" fill="#FF9933" />
              <rect y="4" width="18" height="4" fill="#FFFFFF" />
              <rect y="8" width="18" height="4" fill="#138808" />
              <circle cx="9" cy="6" r="1.4" fill="#000080" />
            </svg>
            <span className="font-medium truncate">
              Pan-India FMCG Partner Network · 28 States &amp; 8 Union Territories
            </span>
          </div>

          <div className="flex items-center gap-3.5 shrink-0">
            <a
              href="/track"
              onClick={(e) => handleLinkClick(e, '/track')}
              className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3 h-3" />
              <span>Track Application</span>
            </a>
            <span className="text-slate-400" aria-hidden="true">|</span>
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 font-medium"
            >
              Admin Portal
            </a>
          </div>
        </div>
      </div>

      {/* Main White Header Navigation */}
      <div className="border-b border-slate-200 bg-white">
        <div
          ref={navRef}
          className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6"
        >
          {/* Logo Mark: Independence FMCG */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="Independence FMCG Partners Home"
            className="flex flex-col items-start leading-none text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2D6B] rounded"
          >
            <div className="relative flex flex-col items-center">
              <svg width="44" height="10" viewBox="0 0 60 12" aria-hidden="true" className="-mb-0.5">
                <path d="M4 9 C 20 1, 40 1, 56 5" stroke="#F97316" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M8 11 C 22 4, 40 4, 54 8" stroke="#15803D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
              <span className="font-display font-extrabold text-xl tracking-tight text-[#0F2D6B] whitespace-nowrap">
                Independence
              </span>
              <span className="font-display font-extrabold text-xs tracking-[0.18em] text-[#DC2626] -mt-0.5">
                FMCG
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-6 text-sm font-semibold text-slate-700"
          >
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/'
                  ? 'border-[#DC2626] text-[#0F2D6B]'
                  : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
              }`}
            >
              Home
            </a>

            {/* About Us Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'about'}
                aria-haspopup="true"
                onClick={() => toggleMenu('about')}
                className={`flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  currentRoute === '/about' || currentRoute === '/locations'
                    ? 'border-[#DC2626] text-[#0F2D6B]'
                    : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
                }`}
              >
                <span>About Us</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'about' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'about' && (
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                  <a
                    href="/about"
                    onClick={(e) => handleLinkClick(e, '/about')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Company Profile &amp; Overview
                  </a>
                  <a
                    href="/locations"
                    onClick={(e) => handleLinkClick(e, '/locations')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Pan-India State &amp; UT Coverage
                  </a>
                  <a
                    href="/disclaimer"
                    onClick={(e) => handleLinkClick(e, '/disclaimer')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Brand &amp; Legal Transparency
                  </a>
                </div>
              )}
            </div>

            {/* Products Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'products'}
                aria-haspopup="true"
                onClick={() => toggleMenu('products')}
                className={`flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  currentRoute === '/products'
                    ? 'border-[#DC2626] text-[#0F2D6B]'
                    : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
                }`}
              >
                <span>Products</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'products' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'products' && (
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                  <a
                    href="/products"
                    onClick={(e) => handleLinkClick(e, '/products', { productCategory: 'all' })}
                    className="block w-full text-left px-4 py-2.5 text-sm font-semibold text-[#0F2D6B] hover:bg-slate-50"
                  >
                    All 9 FMCG Categories
                  </a>
                  <a
                    href="/products"
                    onClick={(e) => handleLinkClick(e, '/products', { productCategory: 'grocery-staples' })}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Grocery, Staples &amp; Atta
                  </a>
                  <a
                    href="/products"
                    onClick={(e) => handleLinkClick(e, '/products', { productCategory: 'edible-oils' })}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Edible Oils &amp; Cooking Media
                  </a>
                  <a
                    href="/products"
                    onClick={(e) => handleLinkClick(e, '/products', { productCategory: 'tea-beverages' })}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Water, Beverages &amp; Snacks
                  </a>
                </div>
              )}
            </div>

            {/* Business Opportunities Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'opportunities'}
                aria-haspopup="true"
                onClick={() => toggleMenu('opportunities')}
                className={`flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  currentRoute.startsWith('/opportunities/')
                    ? 'border-[#DC2626] text-[#0F2D6B]'
                    : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
                }`}
              >
                <span>Business Opportunities</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'opportunities' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'opportunities' && (
                <div className="absolute left-0 top-full mt-1.5 w-68 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                  <a
                    href="/opportunities/dealership"
                    onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    FMCG Dealership
                  </a>
                  <a
                    href="/opportunities/distributorship"
                    onClick={(e) => handleLinkClick(e, '/opportunities/distributorship')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    FMCG Distributorship
                  </a>
                  <a
                    href="/opportunities/super-stockist"
                    onClick={(e) => handleLinkClick(e, '/opportunities/super-stockist')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Super Stockist
                  </a>
                  <a
                    href="/opportunities/cf-agency"
                    onClick={(e) => handleLinkClick(e, '/opportunities/cf-agency')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    C&amp;F Agency (Carrying &amp; Forwarding)
                  </a>
                </div>
              )}
            </div>

            <a
              href="/investment"
              onClick={(e) => handleLinkClick(e, '/investment')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/investment'
                  ? 'border-[#DC2626] text-[#0F2D6B]'
                  : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
              }`}
            >
              Investment
            </a>

            {/* Partner Support & Guides Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'support'}
                aria-haspopup="true"
                onClick={() => toggleMenu('support')}
                className={`flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  currentRoute === '/process' ||
                  currentRoute === '/track' ||
                  currentRoute === '/guides' ||
                  currentRoute.startsWith('/guides/')
                    ? 'border-[#DC2626] text-[#0F2D6B]'
                    : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
                }`}
              >
                <span>Guides &amp; Support</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'support' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'support' && (
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                  <a
                    href="/guides"
                    onClick={(e) => handleLinkClick(e, '/guides')}
                    className="block w-full text-left px-4 py-2.5 text-sm font-semibold text-[#0F2D6B] hover:bg-slate-50"
                  >
                    Partner Guides &amp; Checklists
                  </a>
                  <a
                    href="/process"
                    onClick={(e) => handleLinkClick(e, '/process')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Application Process (9 Stages)
                  </a>
                  <a
                    href="/track"
                    onClick={(e) => handleLinkClick(e, '/track')}
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2D6B]"
                  >
                    Track Application Status
                  </a>
                </div>
              )}
            </div>

            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/contact'
                  ? 'border-[#DC2626] text-[#0F2D6B]'
                  : 'border-transparent hover:text-[#0F2D6B] hover:border-slate-300'
              }`}
            >
              Contact Us
            </a>
          </nav>

          {/* Right Apply Now CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/opportunities/dealership"
              onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Apply Now</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="xl:hidden border-b border-slate-200 bg-white px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto shadow-lg"
        >
          <div className="space-y-1">
            {[
              { label: 'Home', route: '/' as AppRoute },
              { label: 'About Us', route: '/about' as AppRoute },
              { label: 'Our Products', route: '/products' as AppRoute },
              { label: 'Investment Details', route: '/investment' as AppRoute },
              { label: '9-Stage Process', route: '/process' as AppRoute },
              { label: 'Pan-India Coverage', route: '/locations' as AppRoute },
              { label: 'Partner Guides', route: '/guides' as AppRoute },
              { label: 'Track Application', route: '/track' as AppRoute },
              { label: 'Contact Us', route: '/contact' as AppRoute },
            ].map((item) => (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleLinkClick(e, item.route)}
                className={`flex items-center w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  currentRoute === item.route
                    ? 'bg-[#0F2D6B] text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-1">
            <p className="px-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
              Partner Opportunities
            </p>
            {[
              { label: 'FMCG Dealership', route: '/opportunities/dealership' as AppRoute },
              { label: 'FMCG Distributorship', route: '/opportunities/distributorship' as AppRoute },
              { label: 'Super Stockist', route: '/opportunities/super-stockist' as AppRoute },
              { label: 'C&F Agency', route: '/opportunities/cf-agency' as AppRoute },
            ].map((item) => (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleLinkClick(e, item.route)}
                className={`flex items-center w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  currentRoute === item.route
                    ? 'bg-[#DC2626] text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-3 flex items-center gap-2.5">
            <a
              href="/opportunities/dealership"
              onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#DC2626] text-white text-sm font-bold rounded-lg"
            >
              <Send className="w-4 h-4" />
              <span>Apply Now</span>
            </a>
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg"
            >
              Admin
            </a>
          </div>
        </nav>
      )}
    </header>
  );
};

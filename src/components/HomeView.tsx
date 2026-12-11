import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Handshake,
  Headset,
  MapPin,
  Maximize2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { GUIDE_ARTICLES } from '../data/guidesData';
import { INDIA_LOCATIONS } from '../data/indiaLocations';
import {
  HERO_PORTFOLIO_HD_IMAGE,
  LOGISTICS_IMAGE,
  ORIGINAL_BRAND_SHOWCASE_IMAGE,
  ORIGINAL_EDIBLE_OILS_IMAGE,
  ORIGINAL_FLOURS_IMAGE,
  ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
  ORIGINAL_RICE_IMAGE,
  resolveAuthenticProductImage,
} from '../data/seedData';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { Product, ProductCategory, Territory, WebsiteSettings } from '../types';

interface HomeViewProps {
  settings: WebsiteSettings;
  categories: ProductCategory[];
  products: Product[];
  territories: Territory[];
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
  onQuickTrack?: (refId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  settings,
  territories,
  onNavigate,
  onQuickTrack,
}) => {
  const [quickRefId, setQuickRefId] = useState('');
  const [quickState, setQuickState] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [previewShowcase, setPreviewShowcase] = useState<{
    title: string;
    subtitle: string;
    packBadge: string;
    img: string;
    catId: string;
  } | null>(null);

  useEffect(() => {
    if (!previewShowcase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewShowcase(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewShowcase]);

  const quickStateData = INDIA_LOCATIONS.find((s) => s.name === quickState);
  const stateTerritoryOverrides = territories.filter((t) => t.state === quickState);
  const resolvedHeroBanner = resolveAuthenticProductImage(settings.heroBannerUrl);
  const heroRightImage = resolvedHeroBanner || HERO_PORTFOLIO_HD_IMAGE;

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: AppRoute,
    options?: NavigateOptions
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route, options);
  };

  const handleQuickTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onQuickTrack && quickRefId.trim()) {
      onQuickTrack(quickRefId.trim().toUpperCase());
    } else {
      onNavigate('/track');
    }
  };

  return (
    <div className="bg-[#F4F7FB]">
      {/* 1. Hero Banner with Original Product Portfolio Showcase */}
      <section className="relative bg-gradient-to-b from-[#EAF3FC] via-white to-[#FFF7ED] overflow-hidden border-b border-slate-200">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138808]" />

        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-8 pb-16 lg:pt-12 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Visual Showcase — Original Brand Lineup Uncropped */}
          <div className="hidden lg:block lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 shadow-md bg-white p-2 aspect-[4/3] overflow-hidden flex items-center justify-center">
              <img
                src={ORIGINAL_BRAND_SHOWCASE_IMAGE}
                alt="Independence Kan Kan Mein Bharat Atta, Edible Oil, Rice, Dal, Spices and Sugar lineup"
                width={400}
                height={300}
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
          </div>

          {/* Center Hero Statement & Action CTAs */}
          <div className="lg:col-span-6 text-center space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#0F2D6B] text-balance leading-tight">
              {settings.heroHeading === 'INDEPENDENCE FMCG' || !settings.heroHeading
                ? 'Independence FMCG Partners — Pan-India FMCG Business Opportunities'
                : settings.heroHeading}
            </h1>

            <div className="space-y-1">
              <p className="font-display text-xl sm:text-2xl font-extrabold italic text-[#F97316] tracking-tight">
                Kan Kan Mein Swaad! · Kan Kan Mein Bharat!
              </p>
              <div className="mx-auto w-52 h-1 rounded-full bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#15803D]" />
            </div>

            <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
              Explore structured{' '}
              <a
                href="/opportunities/dealership"
                onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                className="font-semibold text-[#0F2D6B] underline decoration-slate-300 hover:text-[#EA580C]"
              >
                Independence FMCG Dealership
              </a>
              ,{' '}
              <a
                href="/opportunities/distributorship"
                onClick={(e) => handleLinkClick(e, '/opportunities/distributorship')}
                className="font-semibold text-[#0F2D6B] underline decoration-slate-300 hover:text-[#EA580C]"
              >
                Distributorship
              </a>
              , Super Stockist, and C&amp;F Agency opportunities across India’s daily household
              staples, edible oils, pulses, and beverage markets.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <a
                href="/opportunities/dealership"
                onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold rounded-lg shadow-sm transition-colors whitespace-nowrap"
              >
                <span>Apply for Dealership</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/investment"
                onClick={(e) => handleLinkClick(e, '/investment')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 hover:border-[#0F2D6B] text-[#0F2D6B] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Compare Tier Norms</span>
              </a>
              <a
                href="/track"
                onClick={(e) => handleLinkClick(e, '/track')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 hover:border-[#0F2D6B] text-[#0F2D6B] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Track Application</span>
              </a>
            </div>
          </div>

          {/* Right Product Assortment Showcase — HD Studio Assortment */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 shadow-md bg-white p-1.5 aspect-[4/3] overflow-hidden flex items-center justify-center">
              <img
                src={heroRightImage}
                alt="Independence FMCG beverages, packaged drinking water, edible oil, flour, and snacks assortment"
                width={400}
                height={300}
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Floating 5-Column Trust & Value Bar */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {[
            {
              icon: Award,
              color: 'text-[#0B5ED7]',
              label: 'FSSAI-Aligned Product Quality',
            },
            {
              icon: Handshake,
              color: 'text-[#0F2D6B]',
              label: '4 Structured Partner Tiers',
            },
            {
              icon: MapPin,
              color: 'text-[#15803D]',
              label: '28 States & 8 UTs Coverage',
            },
            {
              icon: Headset,
              color: 'text-[#0F2D6B]',
              label: 'Dedicated Partner Support',
            },
            {
              icon: ShieldCheck,
              color: 'text-[#0B5ED7]',
              label: 'Transparent 9-Stage Tracking',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="px-4 py-4 flex items-center justify-center gap-3 text-left"
              >
                <Icon className={`w-6 h-6 shrink-0 ${item.color}`} />
                <span className="text-xs sm:text-sm font-bold text-[#0F2D6B] leading-tight">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Our Business Opportunities (4 Balanced Cards) */}
      <section aria-labelledby="opportunities-heading" className="max-w-[1380px] mx-auto px-4 sm:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto mb-9 space-y-2">
          <p className="text-xs font-bold tracking-wider text-[#EA580C] uppercase">
            CHANNEL PARTNER MODELS
          </p>
          <h2
            id="opportunities-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2D6B] text-balance"
          >
            Our Business Opportunities
          </h2>
          <p className="text-sm text-slate-600">
            Choose the channel partnership level suited to your store, fleet, warehousing
            infrastructure, and regional market coverage across India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              tier: 'RETAIL LEVEL',
              title: 'FMCG Dealership',
              desc: 'Direct retail-facing dealership serving local neighbourhoods and markets.',
              img: ORIGINAL_BRAND_SHOWCASE_IMAGE,
              alt: 'Independence FMCG Dealership retail portfolio showcase',
              tierColor: 'text-[#DC2626]',
              btnColor: 'bg-[#DC2626] hover:bg-[#B91C1C]',
              route: '/opportunities/dealership' as AppRoute,
            },
            {
              tier: 'REGIONAL LOGISTICS',
              title: 'C&F Agency',
              desc: 'State & regional Carrying & Forwarding hub managing bulk inward and dispatch.',
              img: LOGISTICS_IMAGE,
              alt: 'FMCG Carrying and Forwarding Agency warehouse logistics hub',
              tierColor: 'text-[#0B5ED7]',
              btnColor: 'bg-[#0B5ED7] hover:bg-[#094BB0]',
              route: '/opportunities/cf-agency' as AppRoute,
            },
            {
              tier: 'STATE CLUSTER',
              title: 'Super Stockist',
              desc: 'Multi-district stockist anchoring inventory supply to appointed distributors.',
              img: ORIGINAL_EDIBLE_OILS_IMAGE,
              alt: 'Independence FMCG Super Stockist bulk oil and pantry supply',
              tierColor: 'text-[#15803D]',
              btnColor: 'bg-[#15803D] hover:bg-[#166534]',
              route: '/opportunities/super-stockist' as AppRoute,
            },
            {
              tier: 'DISTRICT & TOWN',
              title: 'Distributorship',
              desc: 'Scheduled beat supply across kirana stores, supermarkets, and retail outlets.',
              img: ORIGINAL_FLOURS_IMAGE,
              alt: 'Independence FMCG Distributorship flours and staples range',
              tierColor: 'text-[#EA580C]',
              btnColor: 'bg-[#EA580C] hover:bg-[#C2410C]',
              route: '/opportunities/distributorship' as AppRoute,
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-white border border-slate-200 hover:border-[#0F2D6B] rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-24 h-24 rounded-lg bg-slate-50 shrink-0 border border-slate-200 p-1.5 flex items-center justify-center overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.alt}
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${card.route === '/opportunities/cf-agency' ? 'object-cover rounded' : 'object-contain'}`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[11px] font-bold tracking-wider ${card.tierColor}`}>
                    {card.tier}
                  </p>
                  <h3 className="font-display text-base font-extrabold text-[#0F2D6B] mt-0.5">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">{card.desc}</p>
                </div>
              </div>
              <a
                href={card.route}
                onClick={(e) => handleLinkClick(e, card.route)}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 ${card.btnColor} text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap`}
              >
                <span>View Details &amp; Apply</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Bottom 3-Column Navy-Header Showcase (Products | Track Application | Why Partner) */}
      <section aria-labelledby="portal-hub-heading" className="max-w-[1380px] mx-auto px-4 sm:px-6 pb-14">
        <h2 id="portal-hub-heading" className="sr-only">
          Product Categories, Application Tracking, and Partner Highlights
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Our Products */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="bg-[#0F2D6B] text-white px-5 py-3.5">
                <h3 className="font-display text-lg font-bold">Our Products</h3>
                <p className="text-xs text-blue-100">Explore Our Wide Range of FMCG Products</p>
              </div>
              <div className="p-4 sm:p-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
                  {[
                    {
                      label: 'Flours & Atta',
                      catId: 'grocery-staples',
                      img: ORIGINAL_FLOURS_IMAGE,
                    },
                    {
                      label: 'Edible Oils',
                      catId: 'edible-oils',
                      img: ORIGINAL_EDIBLE_OILS_IMAGE,
                    },
                    {
                      label: 'Basmati Rice',
                      catId: 'grocery-staples',
                      img: ORIGINAL_RICE_IMAGE,
                    },
                    {
                      label: 'Pulses & Sugar',
                      catId: 'packaged-food',
                      img: ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
                    },
                    {
                      label: 'Spices & Staples',
                      catId: 'spices-masala',
                      img: ORIGINAL_BRAND_SHOWCASE_IMAGE,
                    },
                    {
                      label: 'Beverages & Snacks',
                      catId: 'tea-beverages',
                      img: HERO_PORTFOLIO_HD_IMAGE,
                    },
                  ].map((item) => (
                    <a
                      key={item.label}
                      href="/products"
                      onClick={(e) => handleLinkClick(e, '/products', { productCategory: item.catId })}
                      className="group bg-slate-50 hover:bg-white rounded-xl border border-slate-200 hover:border-[#0F2D6B] hover:shadow-sm p-2 flex flex-col items-center gap-2 transition-all"
                    >
                      <div className="w-full aspect-[4/3] rounded-lg bg-white border border-slate-100 p-1 flex items-center justify-center overflow-hidden">
                        <img
                          src={item.img}
                          alt={`Independence ${item.label} FMCG category`}
                          width={160}
                          height={120}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-800 leading-tight group-hover:text-[#0F2D6B]">
                        {item.label}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-5 pb-5">
              <a
                href="/products"
                onClick={(e) => handleLinkClick(e, '/products')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F2D6B] hover:bg-[#173E8F] text-white text-xs font-bold rounded-lg transition-colors"
              >
                <span>View All Products</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Card 2: Track Your Application */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
            <div className="bg-[#0F2D6B] text-white px-5 py-3.5">
              <h3 className="font-display text-lg font-bold">Track Your Application</h3>
              <p className="text-xs text-blue-100">Enter your Application ID to check status</p>
            </div>
            <div className="p-5 space-y-6 flex-1 flex flex-col justify-center">
              <form onSubmit={handleQuickTrackSubmit} className="flex items-stretch">
                <input
                  type="text"
                  aria-label="Application Reference ID"
                  value={quickRefId}
                  onChange={(e) => setQuickRefId(e.target.value.toUpperCase())}
                  placeholder="Enter Application ID (e.g. IND-DLR-2026-...)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]"
                />
                <button
                  type="submit"
                  aria-label="Search Application ID"
                  className="px-4 bg-[#0B5ED7] hover:bg-[#094BB0] text-white rounded-r-lg transition-colors flex items-center justify-center shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* 3-Step Visual Tracker Bar */}
              <div className="relative pt-1">
                <div className="absolute top-4 left-8 right-8 h-0.5 bg-[#22C55E]" />
                <div className="relative flex items-center justify-between text-center px-2">
                  {['Applied', 'Under Review', 'Approved'].map((step) => (
                    <div key={step} className="flex flex-col items-center gap-1.5">
                      <span className="w-6 h-6 rounded-full bg-[#15803D] text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-semibold text-slate-700">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <a
                href="/process"
                onClick={(e) => handleLinkClick(e, '/process')}
                className="text-xs font-semibold text-[#0B5ED7] hover:underline self-center"
              >
                View all 9 onboarding workflow stages →
              </a>
            </div>
          </div>

          {/* Card 3: Why Partner with Independence? */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
            <div className="bg-[#0F2D6B] text-white px-5 py-3.5">
              <h3 className="font-display text-lg font-bold">Why Partner with Us?</h3>
              <p className="text-xs text-blue-100">Built for sustainable regional FMCG distribution</p>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-12 gap-4 items-center">
                <ul className="col-span-7 space-y-2.5 text-xs sm:text-sm font-semibold text-slate-800">
                  {[
                    'High-Demand Consumer Staples',
                    'Structured Territory Protection',
                    '9-Stage Digital KYC Review',
                    'Dedicated Onboarding Desk',
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <div className="col-span-5 rounded-lg border border-slate-200 h-28 bg-slate-100 overflow-hidden">
                  <img
                    src={LOGISTICS_IMAGE}
                    alt="Pan-India FMCG warehousing and regional distribution logistics"
                    width={240}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <a
                href="/opportunities/dealership"
                onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
              >
                <span>Become a Channel Partner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4B. Original Independence Product Portfolio Showcase (Uncropped Original Photography) */}
      <section aria-labelledby="showcase-heading" className="max-w-[1380px] mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#EA580C] uppercase">
              PRODUCT SPECIFICATION SHEETS
            </p>
            <h2
              id="showcase-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2D6B] text-balance"
            >
              Independence Product Range Showcase
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Product specification sheets and packaging portfolio available for Dealership, Super
              Stockist, and Distributorship partners across India.
            </p>
          </div>
          <a
            href="/products"
            onClick={(e) => handleLinkClick(e, '/products')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-[#0F2D6B] hover:border-[#0F2D6B] hover:bg-slate-50 transition-colors self-start sm:self-auto shrink-0 whitespace-nowrap"
          >
            <span>Open Full Product Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Independence Flours',
              subtitle: 'Whole Wheat Chakki Fresh Atta · Rawa Suji · 100% Chana Dal Besan',
              packBadge: '500 g · 1 kg · 5 kg · 10 kg',
              catId: 'grocery-staples',
              img: ORIGINAL_FLOURS_IMAGE,
            },
            {
              title: 'Independence Edible Oils',
              subtitle: 'Kachi Ghani Mustard · Refined Soyabean · Sunflower · Groundnut Oil',
              packBadge: '1 L Pouch · 5 L Jar',
              catId: 'edible-oils',
              img: ORIGINAL_EDIBLE_OILS_IMAGE,
            },
            {
              title: 'Independence Basmati & Regional Rice',
              subtitle: 'Biryani Special · Super · Tibar · Dubar · Mogra · Sona Masuri · Katarni',
              packBadge: '1 kg · 5 kg · 10 kg · 30 kg',
              catId: 'grocery-staples',
              img: ORIGINAL_RICE_IMAGE,
            },
            {
              title: 'Independence Pulses, Sugar & Salt',
              subtitle: 'Unpolished Toor, Chana, Kabuli & Moong Dal · Crystal Sugar · Iodised Salt',
              packBadge: '500 g · 1 kg · 5 kg Pouch',
              catId: 'packaged-food',
              img: ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
            },
            {
              title: 'Independence Staples & Spices Lineup',
              subtitle: 'Complete Kan Kan Mein Bharat Portfolio: Atta, Oil, Rice, Dal, Spices & Sugar',
              packBadge: 'Core Pan-India Range',
              catId: 'spices-masala',
              img: ORIGINAL_BRAND_SHOWCASE_IMAGE,
            },
            {
              title: 'Beverages, Water & Snacks Assortment',
              subtitle: 'Independence Packaged Drinking Water · Campa Beverages · Packaged Snacks',
              packBadge: 'Bottles · Cans · Retail Packs',
              catId: 'tea-beverages',
              img: HERO_PORTFOLIO_HD_IMAGE,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-[#0F2D6B] transition-all flex flex-col justify-between"
            >
              <button
                type="button"
                onClick={() => setPreviewShowcase(item)}
                aria-label={`Zoom ${item.title} specification sheet`}
                className="relative h-[360px] w-full bg-gradient-to-b from-slate-50 to-white border-b border-slate-100 p-3 flex items-center justify-center overflow-hidden cursor-zoom-in"
              >
                <img
                  src={item.img}
                  alt={`${item.title} – ${item.subtitle}`}
                  width={420}
                  height={336}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 border border-slate-200 shadow-sm text-[11px] font-semibold text-[#0F2D6B] group-hover:bg-[#0F2D6B] group-hover:text-white transition-colors">
                  <Maximize2 className="w-3 h-3" />
                  <span>View Sheet</span>
                </span>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-mono-tabular font-semibold text-[#EA580C] mb-1">
                    {item.packBadge}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0F2D6B]">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewShowcase(item)}
                    className="text-xs font-semibold text-slate-600 hover:text-[#0F2D6B]"
                  >
                    Zoom Photo
                  </button>
                  <a
                    href="/products"
                    onClick={(e) => handleLinkClick(e, '/products', { productCategory: item.catId })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5ED7] hover:text-[#0F2D6B]"
                  >
                    <span>Explore Products</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {previewShowcase && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewShowcase.title}
          onClick={() => setPreviewShowcase(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full overflow-hidden max-h-[92vh] flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F2D6B]">
                  {previewShowcase.title}
                </h3>
                <p className="text-xs text-slate-600">{previewShowcase.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewShowcase(null)}
                aria-label="Close product preview"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 flex-1 overflow-auto flex items-center justify-center">
              <img
                src={previewShowcase.img}
                alt={previewShowcase.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg shadow-sm bg-white"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono-tabular font-semibold text-[#EA580C]">
                Available Pack Sizes: {previewShowcase.packBadge}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewShowcase(null)}
                  className="px-3.5 py-2 border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
                <a
                  href="/products"
                  onClick={(e) => {
                    const targetCat = previewShowcase.catId;
                    setPreviewShowcase(null);
                    handleLinkClick(e, '/products', { productCategory: targetCat });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566]"
                >
                  <span>View in Product Catalogue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Onboarding Process, Eligibility & Partner Guides Spotlight */}
      <section aria-labelledby="eligibility-process-heading" className="bg-slate-50 border-t border-slate-200 py-14">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-bold tracking-wider text-[#EA580C] uppercase">
                ELIGIBILITY &amp; ONBOARDING KNOWLEDGE
              </p>
              <h2
                id="eligibility-process-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2D6B]"
              >
                Partner Eligibility, Commercial Norms &amp; Guides
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Prepare verified KYC records, storage space, and transport readiness before
                applying. Compare tier requirements or read our educational guides below.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="/investment"
                onClick={(e) => handleLinkClick(e, '/investment')}
                className="px-4 py-2.5 bg-white border border-slate-300 text-xs font-bold text-[#0F2D6B] rounded-lg hover:border-[#0F2D6B]"
              >
                Compare Investment Norms
              </a>
              <a
                href="/guides"
                onClick={(e) => handleLinkClick(e, '/guides')}
                className="px-4 py-2.5 bg-[#0F2D6B] text-white text-xs font-bold rounded-lg hover:bg-[#173E8F]"
              >
                All 8 Partner Guides
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {GUIDE_ARTICLES.slice(0, 4).map((guide) => (
              <a
                key={guide.slug}
                href={guide.route}
                onClick={(e) => handleLinkClick(e, guide.route)}
                className="bg-white border border-slate-200 hover:border-[#0F2D6B] rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                    {guide.category}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#0F2D6B] leading-snug">
                    {guide.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {guide.excerpt}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5ED7]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Guide</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Pan-India Territory Coverage, FAQs & Transparency Strip */}
      <section aria-labelledby="coverage-faqs-heading" className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="coverage-faqs-heading"
                  className="flex items-center gap-2 text-sm font-bold text-[#0F2D6B]"
                >
                  <MapPin className="w-4 h-4 text-[#F97316]" />
                  <span>Pan-India Territory Coverage (28 States &amp; 8 UTs)</span>
                </h2>
                <a
                  href="/locations"
                  onClick={(e) => handleLinkClick(e, '/locations')}
                  className="text-xs font-semibold text-[#0B5ED7] hover:underline shrink-0"
                >
                  Full Directory →
                </a>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {settings.distributionStrategy}
              </p>
              <select
                aria-label="Select Indian State or Union Territory"
                value={quickState}
                onChange={(e) => setQuickState(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]"
              >
                <option value="">Select any Indian State or Union Territory...</option>
                {INDIA_LOCATIONS.map((st) => (
                  <option key={st.code} value={st.name}>
                    {st.name} ({st.type})
                  </option>
                ))}
              </select>
              {quickStateData && (
                <div className="text-xs text-slate-700 space-y-2 bg-white p-3.5 rounded-lg border border-slate-200">
                  <p>
                    <strong>{quickStateData.name}:</strong>{' '}
                    <span className="font-mono-tabular">{quickStateData.districts.length}</span>{' '}
                    districts mapped ·{' '}
                    <span className="font-mono-tabular">{stateTerritoryOverrides.length}</span>{' '}
                    custom territory rules active.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <a
                      href="/opportunities/dealership"
                      onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                      className="inline-flex items-center gap-1 text-[#0B5ED7] font-bold hover:underline"
                    >
                      <span>Apply for {quickStateData.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="/locations"
                      onClick={(e) => handleLinkClick(e, '/locations')}
                      className="inline-flex items-center gap-1 text-[#0F2D6B] font-semibold hover:underline"
                    >
                      <span>View All {quickStateData.districts.length} Districts</span>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-xl font-bold text-[#0F2D6B]">
                Frequently Asked Questions
              </h2>
              {(settings.faqs || []).map((faq, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={openFaqIdx === idx}
                    onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-slate-100 transition-colors"
                  >
                    <span className="text-sm font-semibold text-[#0F2D6B]">{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        openFaqIdx === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaqIdx === idx && (
                    <div className="px-4 pb-3.5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-3 bg-white">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Transparent Portal Identity & Business Enquiry Banner */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-3xl">
              <h2 className="font-display text-base font-bold text-[#0F2D6B]">
                Platform Transparency &amp; Business Enquiry Support
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Independence FMCG Partners (<strong>independencefmcgpartners.in</strong>) is an
                independent private B2B partnership facilitation portal. We do not promise
                guaranteed income, fixed margins, or automatic territory approval, and we never
                request payments to personal accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/disclaimer"
                onClick={(e) => handleLinkClick(e, '/disclaimer')}
                className="px-4 py-2.5 bg-white border border-slate-300 text-xs font-semibold text-[#0F2D6B] rounded-lg hover:bg-slate-100"
              >
                Read Disclaimer
              </a>
              <a
                href="/contact"
                onClick={(e) => handleLinkClick(e, '/contact')}
                className="px-5 py-2.5 bg-[#0F2D6B] text-white text-xs font-bold rounded-lg hover:bg-[#173E8F]"
              >
                Business Enquiry Desk
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

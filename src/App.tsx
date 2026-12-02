import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AboutView } from './components/AboutView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ContactView } from './components/ContactView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header, type AppRoute } from './components/Header';
import { HomeView } from './components/HomeView';
import { InvestmentView } from './components/InvestmentView';
import { OpportunityApplicationView } from './components/OpportunityApplicationView';
import { ProcessView } from './components/ProcessView';
import { ProductsView } from './components/ProductsView';
import { TrackView } from './components/TrackView';
import {
  DEFAULT_INVESTMENT_SETTINGS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
} from './data/seedData';
import { getSupabaseBrowserClient, hydrateSupabasePublicConfig } from './lib/supabase';
import { fetchPublicBootstrap } from './services/databaseService';
import type {
  InvestmentSetting,
  OpportunityCategory,
  Product,
  ProductCategory,
  Territory,
  WebsiteSettings,
} from './types';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/about',
  '/products',
  '/opportunities/dealership',
  '/opportunities/cf-agency',
  '/opportunities/super-stockist',
  '/opportunities/distributorship',
  '/investment',
  '/process',
  '/track',
  '/contact',
  '/admin',
];

const CANONICAL_ORIGIN = 'https://independencefmcgpartners.in';

const ROUTE_SEO: Record<
  AppRoute,
  { title: string; description: string; indexable: boolean }
> = {
  '/': {
    title: 'Independence FMCG | Dealership, Distributorship & Franchise Opportunities',
    description:
      'Official Independence FMCG partner portal. Apply online for Dealership, Distributorship, Super Stockist & C&F Agency opportunities across India.',
    indexable: true,
  },
  '/about': {
    title: 'About INDEPENDENCE FMCG – Vision, Mission & Distribution',
    description:
      'Learn about Independence FMCG Pan-India food and beverage distribution strategy, quality standards, vision, and partner governance.',
    indexable: true,
  },
  '/products': {
    title: 'Products Portfolio – INDEPENDENCE FMCG Categories & Range',
    description:
      'Browse Independence FMCG product categories including staples, edible oils, pulses, flours, rice, spices, tea, dairy, and beverages.',
    indexable: true,
  },
  '/opportunities/dealership': {
    title: 'Independence FMCG Dealership Opportunity in India | Apply',
    description:
      'Apply for an Independence FMCG Dealership in India. Review verified eligibility, retail shop norms, required KYC documents, FAQs, and online registration.',
    indexable: true,
  },
  '/opportunities/cf-agency': {
    title: 'Independence FMCG C&F Agency Opportunity in India | Apply',
    description:
      'Apply for an Independence FMCG C&F Agency in India. Check state hub logistics scope, warehouse norms, verified compliance documents, FAQs, and apply online.',
    indexable: true,
  },
  '/opportunities/super-stockist': {
    title: 'Independence FMCG Super Stockist Opportunity | Apply Online',
    description:
      'Partner as an Independence FMCG Super Stockist in India. View multi-district supply scope, godown norms, verified documents, FAQs, and apply online.',
    indexable: true,
  },
  '/opportunities/distributorship': {
    title: 'Independence FMCG Distributorship in India | Apply Online',
    description:
      'Explore Independence FMCG Distributorship across India. Learn about district beat coverage, godown norms, verified KYC documents, FAQs, and apply online.',
    indexable: true,
  },
  '/investment': {
    title: 'Investment & Commercial Terms – INDEPENDENCE FMCG',
    description:
      'Compare indicative investment ranges, security deposits, warehouse requirements, and KYC documents for Independence FMCG partnerships.',
    indexable: true,
  },
  '/process': {
    title: 'Partner Onboarding Process (9 Stages) – INDEPENDENCE FMCG',
    description:
      'Understand the 9-stage Independence FMCG partner onboarding workflow from online application and KYC verification to territory approval.',
    indexable: true,
  },
  '/contact': {
    title: 'Contact & Business Enquiries – INDEPENDENCE FMCG',
    description:
      'Connect with Independence FMCG corporate support for Dealership, C&F Agency, Super Stockist, and Distributorship enquiries across India.',
    indexable: true,
  },
  '/track': {
    title: 'Track Application Status – INDEPENDENCE FMCG',
    description:
      'Private application status tracking portal for registered Independence FMCG partner applicants.',
    indexable: false,
  },
  '/admin': {
    title: 'Admin Portal – INDEPENDENCE FMCG',
    description:
      'Restricted administrative portal for authorized Independence FMCG personnel.',
    indexable: false,
  },
};

function upsertHeadMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function resolvePathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (VALID_ROUTES.includes(clean as AppRoute) ? clean : '/') as AppRoute;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolvePathToRoute(window.location.pathname)
  );
  const [user, setUser] = useState<User | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() =>
    window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')
  );
  const [initialTrackRefId, setInitialTrackRefId] = useState('');
  const [initialProductCategory, setInitialProductCategory] = useState('all');

  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [categories, setCategories] = useState<ProductCategory[]>(DEFAULT_PRODUCT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEFAULT_SAMPLE_PRODUCTS);
  const [investments, setInvestments] =
    useState<Record<OpportunityCategory, InvestmentSetting>>(DEFAULT_INVESTMENT_SETTINGS);
  const [territories, setTerritories] = useState<Territory[]>([]);

  const loadPublicData = useCallback(async () => {
    const data = await fetchPublicBootstrap();
    setSettings(data.settings);
    setCategories(data.categories);
    setProducts(data.products);
    setInvestments(data.investments);
    setTerritories(data.territories);
  }, []);

  useEffect(() => {
    const seo = ROUTE_SEO[route] || ROUTE_SEO['/'];
    const origin = CANONICAL_ORIGIN;
    const canonicalUrl = `${origin}${route === '/' ? '/' : route}`;
    const ogImageUrl = `${origin}/assets/aistudio/indpendence_home_d8ea1c84.jpg`;

    document.title = seo.title;
    upsertHeadMeta('name', 'description', seo.description);
    upsertHeadMeta('name', 'robots', seo.indexable ? 'index, follow' : 'noindex, nofollow');
    upsertHeadMeta('property', 'og:title', seo.title);
    upsertHeadMeta('property', 'og:description', seo.description);
    upsertHeadMeta('property', 'og:url', canonicalUrl);
    upsertHeadMeta('property', 'og:image', ogImageUrl);
    upsertHeadMeta('name', 'twitter:title', seo.title);
    upsertHeadMeta('name', 'twitter:description', seo.description);
    upsertHeadMeta('name', 'twitter:image', ogImageUrl);

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const ldScript = document.getElementById('structured-data-jsonld');
    if (ldScript) {
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: settings.companyName || 'INDEPENDENCE FMCG',
            url: `${origin}/`,
            logo: ogImageUrl,
            slogan: settings.tagline || 'Kan Kan Mein Swaad! Kan Kan Mein Bharat!',
            description:
              'Pan-India Food & Beverage FMCG corporate network offering Dealership, C&F Agency, Super Stockist, and Distributorship opportunities.',
            areaServed: {
              '@type': 'Country',
              name: 'India',
            },
            industry: 'Food and Beverage Services',
          },
          {
            '@type': 'WebSite',
            name: 'Independence FMCG',
            alternateName: 'Independence FMCG Partners Portal',
            url: `${origin}/`,
            inLanguage: 'en-IN',
            description:
              'Official Pan-India corporate portal for Independence FMCG dealership, distributorship, super stockist, and C&F agency opportunities.',
          },
        ],
      });
    }
  }, [route, settings.companyName, settings.tagline]);

  useEffect(() => {
    void loadPublicData();
    let mounted = true;
    let unsubscribeAuth = () => {};

    const initAuth = async () => {
      let sb = getSupabaseBrowserClient();
      if (!sb) {
        await hydrateSupabasePublicConfig();
        sb = getSupabaseBrowserClient();
      }
      if (!mounted || !sb) return;

      void sb.auth.getSession().then(({ data }) => {
        if (mounted) {
          setUser(data.session?.user ?? null);
        }
      });
      const { data: authListener } = sb.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
          if (window.location.pathname !== '/admin') {
            window.history.pushState({}, '', '/admin');
            setRoute('/admin');
          }
        } else if (event === 'SIGNED_OUT') {
          setIsPasswordRecovery(false);
        }
      });
      unsubscribeAuth = () => authListener.subscription.unsubscribe();
    };

    void initAuth();

    const onPopState = () => {
      setRoute(resolvePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      mounted = false;
      unsubscribeAuth();
      window.removeEventListener('popstate', onPopState);
    };
  }, [loadPublicData]);

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: { productCategory?: string; trackRefId?: string }) => {
      if (nextRoute === '/products') {
        setInitialProductCategory(options?.productCategory || 'all');
      }
      if (nextRoute === '/track') {
        setInitialTrackRefId(options?.trackRefId || '');
      }
      if (window.location.pathname !== nextRoute) {
        window.history.pushState({}, '', nextRoute);
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const renderView = () => {
    switch (route) {
      case '/about':
        return <AboutView settings={settings} categories={categories} onNavigate={navigate} />;
      case '/products':
        return (
          <ProductsView
            categories={categories}
            products={products}
            initialCategory={initialProductCategory}
            onNavigate={navigate}
          />
        );
      case '/opportunities/dealership':
        return (
          <OpportunityApplicationView
            key="dealership"
            category="dealership"
            investment={investments.dealership}
            settings={settings}
            territories={territories}
            onNavigate={navigate}
          />
        );
      case '/opportunities/cf-agency':
        return (
          <OpportunityApplicationView
            key="cf_agency"
            category="cf_agency"
            investment={investments.cf_agency}
            settings={settings}
            territories={territories}
            onNavigate={navigate}
          />
        );
      case '/opportunities/super-stockist':
        return (
          <OpportunityApplicationView
            key="super_stockist"
            category="super_stockist"
            investment={investments.super_stockist}
            settings={settings}
            territories={territories}
            onNavigate={navigate}
          />
        );
      case '/opportunities/distributorship':
        return (
          <OpportunityApplicationView
            key="distributorship"
            category="distributorship"
            investment={investments.distributorship}
            settings={settings}
            territories={territories}
            onNavigate={navigate}
          />
        );
      case '/investment':
        return <InvestmentView investments={investments} onNavigate={navigate} />;
      case '/process':
        return <ProcessView onNavigate={navigate} />;
      case '/track':
        return <TrackView initialRefId={initialTrackRefId} />;
      case '/contact':
        return <ContactView settings={settings} />;
      case '/admin':
        return (
          <AdminDashboardView
            user={user}
            isPasswordRecovery={isPasswordRecovery}
            onClearPasswordRecovery={() => setIsPasswordRecovery(false)}
            settings={settings}
            categories={categories}
            products={products}
            investments={investments}
            territories={territories}
            onRefreshPublicData={loadPublicData}
          />
        );
      case '/':
      default:
        return (
          <HomeView
            settings={settings}
            categories={categories}
            products={products}
            territories={territories}
            onNavigate={navigate}
            onQuickTrack={(ref) => {
              navigate('/track', { trackRefId: ref });
            }}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <Header
          currentRoute={route}
          onNavigate={navigate}
          companyName={settings.companyName}
        />
        <div className="flex-1">{renderView()}</div>
        <Footer settings={settings} onNavigate={navigate} />
      </div>
    </ErrorBoundary>
  );
}

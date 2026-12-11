import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';

const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);
const ContactView = lazy(() =>
  import('./components/ContactView').then((m) => ({ default: m.ContactView }))
);
const GuidesView = lazy(() =>
  import('./components/GuidesView').then((m) => ({ default: m.GuidesView }))
);
const InvestmentView = lazy(() =>
  import('./components/InvestmentView').then((m) => ({ default: m.InvestmentView }))
);
const LegalView = lazy(() =>
  import('./components/LegalView').then((m) => ({ default: m.LegalView }))
);
const LocationsView = lazy(() =>
  import('./components/LocationsView').then((m) => ({ default: m.LocationsView }))
);
const NotFoundView = lazy(() =>
  import('./components/NotFoundView').then((m) => ({ default: m.NotFoundView }))
);
const OpportunityApplicationView = lazy(() =>
  import('./components/OpportunityApplicationView').then((m) => ({
    default: m.OpportunityApplicationView,
  }))
);
const ProcessView = lazy(() =>
  import('./components/ProcessView').then((m) => ({ default: m.ProcessView }))
);
const ProductsView = lazy(() =>
  import('./components/ProductsView').then((m) => ({ default: m.ProductsView }))
);
const TrackView = lazy(() =>
  import('./components/TrackView').then((m) => ({ default: m.TrackView }))
);
import {
  DEFAULT_INVESTMENT_SETTINGS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
} from './data/seedData';
import {
  CANONICAL_ORIGIN,
  DEFAULT_OG_IMAGE,
  buildStructuredDataJsonLd,
  getRouteSeoMeta,
  resolvePathToRoute,
  type AppRoute,
  type NavigateOptions,
  type ResolvedRoute,
} from './data/seoConfig';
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

function upsertHeadMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export default function App() {
  const [route, setRoute] = useState<ResolvedRoute>(() =>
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
    const seo = getRouteSeoMeta(route);
    const canonicalUrl =
      route === '/404'
        ? ''
        : `${CANONICAL_ORIGIN}${seo.path === '/' ? '/' : seo.path}`;

    document.title = seo.title;
    upsertHeadMeta('name', 'description', seo.description);
    upsertHeadMeta('name', 'robots', seo.indexable ? 'index, follow' : 'noindex, nofollow');
    upsertHeadMeta('property', 'og:type', seo.ogType);
    upsertHeadMeta('property', 'og:title', seo.title);
    upsertHeadMeta('property', 'og:description', seo.description);
    upsertHeadMeta('property', 'og:image', DEFAULT_OG_IMAGE);
    if (canonicalUrl) {
      upsertHeadMeta('property', 'og:url', canonicalUrl);
    }
    upsertHeadMeta('name', 'twitter:title', seo.title);
    upsertHeadMeta('name', 'twitter:description', seo.description);
    upsertHeadMeta('name', 'twitter:image', DEFAULT_OG_IMAGE);

    const canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalUrl) {
      if (canonicalEl) {
        canonicalEl.setAttribute('href', canonicalUrl);
      } else {
        const newCanonical = document.createElement('link');
        newCanonical.setAttribute('rel', 'canonical');
        newCanonical.setAttribute('id', 'canonical-url');
        newCanonical.setAttribute('href', canonicalUrl);
        document.head.appendChild(newCanonical);
      }
    } else if (canonicalEl) {
      canonicalEl.remove();
    }

    const ldScript = document.getElementById('structured-data-jsonld');
    if (ldScript) {
      ldScript.textContent = JSON.stringify(
        buildStructuredDataJsonLd(route, {
          companyName: settings.companyName,
          tagline: settings.tagline,
          contactEmail: settings.contactEmail,
          contactPhone: settings.contactPhone,
          faqs: route === '/' ? settings.faqs : undefined,
        })
      );
    }
  }, [
    route,
    settings.companyName,
    settings.tagline,
    settings.contactEmail,
    settings.contactPhone,
    settings.faqs,
  ]);

  useEffect(() => {
    let mounted = true;
    let unsubscribeAuth = () => {};

    void fetchPublicBootstrap()
      .then((data) => {
        if (!mounted) return;
        setSettings(data.settings);
        setCategories(data.categories);
        setProducts(data.products);
        setInvestments(data.investments);
        setTerritories(data.territories);
      })
      .catch(() => {});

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

  const navigate = useCallback((nextRoute: AppRoute, options?: NavigateOptions) => {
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
  }, []);

  const renderView = () => {
    if (route === '/404') {
      return <NotFoundView onNavigate={navigate} />;
    }
    if (route === '/guides' || route.startsWith('/guides/')) {
      return <GuidesView route={route} onNavigate={navigate} />;
    }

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
      case '/locations':
        return <LocationsView territories={territories} onNavigate={navigate} />;
      case '/privacy-policy':
        return <LegalView docType="privacy" settings={settings} onNavigate={navigate} />;
      case '/terms-and-conditions':
        return <LegalView docType="terms" settings={settings} onNavigate={navigate} />;
      case '/disclaimer':
        return <LegalView docType="disclaimer" settings={settings} onNavigate={navigate} />;
      case '/track':
        return <TrackView key={initialTrackRefId} initialRefId={initialTrackRefId} />;
      case '/contact':
        return <ContactView settings={settings} onNavigate={navigate} />;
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
        <main id="main-content" className="flex-1">
          <Suspense
            fallback={
              <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-600">
                Loading...
              </div>
            }
          >
            {renderView()}
          </Suspense>
        </main>
        <Footer settings={settings} onNavigate={navigate} />
        {route !== '/admin' && (
          <FloatingWhatsAppButton whatsappNumber={settings.whatsappNumber} />
        )}
      </div>
    </ErrorBoundary>
  );
}

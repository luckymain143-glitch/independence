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
import { getSupabaseBrowserClient } from './lib/supabase';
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
    void loadPublicData();
    const sb = getSupabaseBrowserClient();
    let unsubscribeAuth = () => {};

    if (sb) {
      void sb.auth.getSession().then(({ data }) => {
        setUser(data.session?.user ?? null);
      });
      const { data: authListener } = sb.auth.onAuthStateChange((event, session) => {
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
    }

    const onPopState = () => {
      setRoute(resolvePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => {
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

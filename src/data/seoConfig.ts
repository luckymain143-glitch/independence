import type { AppRoute, GuideRoute, NavigateOptions, ResolvedRoute } from './seoConfigTypes.ts';
import { GUIDE_ARTICLES, getGuideByRoute, type GuideArticle } from './guidesData.ts';
import { OPPORTUNITY_SEO_CONTENT } from './opportunitySeoContent.ts';
import {
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
} from './seedData.ts';
import type { OpportunityCategory } from '../types/index.ts';

export type { AppRoute, GuideRoute, NavigateOptions, ResolvedRoute };

export const CANONICAL_ORIGIN = 'https://independencefmcgpartners.in';
export const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/assets/aistudio/indpendence_home_d8ea1c84.jpg`;

export interface BreadcrumbCrumb {
  name: string;
  path: string;
}

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  indexable: boolean;
  ogType: 'website' | 'article';
  breadcrumbs: BreadcrumbCrumb[];
  priority: string;
  changefreq: string;
  primaryKeyword: string;
}

export const STATIC_VALID_ROUTES: AppRoute[] = [
  '/',
  '/about',
  '/products',
  '/opportunities/dealership',
  '/opportunities/cf-agency',
  '/opportunities/super-stockist',
  '/opportunities/distributorship',
  '/investment',
  '/process',
  '/locations',
  '/guides',
  ...GUIDE_ARTICLES.map((g) => g.route as AppRoute),
  '/contact',
  '/privacy-policy',
  '/terms-and-conditions',
  '/disclaimer',
  '/track',
  '/admin',
];

const STATIC_ROUTE_META: Record<string, RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'Independence FMCG Partners | FMCG Business Opportunities in India',
    description:
      'Explore Pan-India FMCG business opportunities for Independence Dealership, Distributorship, Super Stockist & C&F Agency across 28 States & 8 UTs. Apply online.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [{ name: 'Home', path: '/' }],
    priority: '1.0',
    changefreq: 'weekly',
    primaryKeyword: 'FMCG Business Opportunities in India',
  },
  '/about': {
    path: '/about',
    title: 'About Independence FMCG Partners | Distribution Network India',
    description:
      'Learn about Independence FMCG Partners, our 4-tier Pan-India food and staples distribution network, FSSAI quality focus, and transparent portal governance.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'About Us', path: '/about' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'About Independence FMCG Partners',
  },
  '/products': {
    path: '/products',
    title: 'Independence FMCG Products | Atta, Edible Oils, Rice & Pulses',
    description:
      'Browse 9 Independence FMCG product categories: chakki atta, edible oils, basmati rice, unpolished pulses, sugar, salt, spices, dairy, snacks, and beverages.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Products Portfolio', path: '/products' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Products',
  },
  '/opportunities/dealership': {
    path: '/opportunities/dealership',
    title: 'Independence FMCG Dealership | Eligibility & Online Application',
    description:
      'Apply online for an Independence FMCG Dealership in India. Review retail shop eligibility, indicative norms, KYC documents, FAQs, and 9-stage onboarding.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FMCG Dealership', path: '/opportunities/dealership' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Dealership',
  },
  '/opportunities/cf-agency': {
    path: '/opportunities/cf-agency',
    title: 'Independence FMCG C&F Agency | Warehouse Norms & Online Apply',
    description:
      'Submit an Independence FMCG C&F Agency proposal in India. Review state hub responsibilities, RCC warehouse norms, GST/PAN rules, FAQs, and registration.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'C&F Agency', path: '/opportunities/cf-agency' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG C&F Agency',
  },
  '/opportunities/super-stockist': {
    path: '/opportunities/super-stockist',
    title: 'Independence FMCG Super Stockist | Multi-District Wholesale',
    description:
      'Apply as an Independence FMCG Super Stockist in India. Check multi-district supply scope, godown and fleet requirements, KYC checklist, FAQs, and onboarding.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Super Stockist', path: '/opportunities/super-stockist' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Super Stockist',
  },
  '/opportunities/distributorship': {
    path: '/opportunities/distributorship',
    title: 'Independence FMCG Distributorship | Requirements & Apply Online',
    description:
      'Apply for an Independence FMCG Distributorship across Indian districts. Check kirana beat coverage, godown norms, KYC documents, FAQs, and application steps.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FMCG Distributorship', path: '/opportunities/distributorship' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Distributorship',
  },
  '/investment': {
    path: '/investment',
    title: 'FMCG Distribution Investment & Space Norms | 4-Tier Matrix',
    description:
      'Compare indicative working capital scope, godown area, delivery fleet, and KYC documentation across Dealership, Distributorship, Super Stockist & C&F tiers.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Investment & Norms', path: '/investment' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'FMCG Distribution Investment Norms',
  },
  '/process': {
    path: '/process',
    title: 'FMCG Dealership Application & 9-Stage Onboarding Process',
    description:
      'Follow our transparent 9-stage FMCG Dealership and partner application process—from online submission and KYC review to territory check and formal approval.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: '9-Stage Onboarding Process', path: '/process' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'FMCG Dealership Application Process',
  },
  '/locations': {
    path: '/locations',
    title: 'Pan-India FMCG Coverage (28 States & 8 UTs) | District Explorer',
    description:
      'Explore mapped districts and PIN codes across all 28 Indian States and 8 UTs for FMCG Dealership, Distributorship, Super Stockist, and C&F enquiries.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Pan-India Coverage', path: '/locations' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'Pan-India FMCG Distribution Locations',
  },
  '/guides': {
    path: '/guides',
    title: 'FMCG Partner Guides | Dealership, Franchise & Distributorship',
    description:
      'Read 8 educational guides on Independence FMCG Dealership, Distributorship, Franchise comparison, C&F warehousing, product categories, and KYC checklists.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Partner Guides', path: '/guides' },
    ],
    priority: '0.8',
    changefreq: 'weekly',
    primaryKeyword: 'FMCG Partner Guides India',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact Independence FMCG Partners | Dealership & Support Desk',
    description:
      'Contact the Independence FMCG Partners support desk for Dealership, Distributorship, Super Stockist, C&F Agency, and Pan-India business enquiries.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact Us', path: '/contact' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'Independence FMCG Contact Desk',
  },
  '/privacy-policy': {
    path: '/privacy-policy',
    title: 'Privacy Policy & KYC Data Protection | Independence FMCG Partners',
    description:
      'Read how Independence FMCG Partners collects, secures, and restricts applicant KYC documents, contact records, and tracking data under Indian norms.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy-policy' },
    ],
    priority: '0.4',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners Privacy Policy',
  },
  '/terms-and-conditions': {
    path: '/terms-and-conditions',
    title: 'Terms & Conditions | Independence FMCG Partners Portal',
    description:
      'Review portal terms of use, non-guarantee disclosures, written commercial agreement rules, and applicant governance on Independence FMCG Partners.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Terms & Conditions', path: '/terms-and-conditions' },
    ],
    priority: '0.4',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners Terms',
  },
  '/disclaimer': {
    path: '/disclaimer',
    title: 'Brand, Trademark & Legal Disclaimer | Independence FMCG Partners',
    description:
      'Important platform non-affiliation notice, trademark clarification, non-guarantee terms, and anti-fraud payment advisory for Independence FMCG Partners.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Legal Disclaimer', path: '/disclaimer' },
    ],
    priority: '0.5',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners Disclaimer',
  },
  '/track': {
    path: '/track',
    title: 'Track Application Status | Independence FMCG Partners',
    description:
      'Privacy-protected application tracking portal for registered Independence FMCG Partners applicants using Reference ID and mobile verification.',
    indexable: false,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Track Application', path: '/track' },
    ],
    priority: '0.0',
    changefreq: 'never',
    primaryKeyword: 'Track Independence FMCG application',
  },
  '/admin': {
    path: '/admin',
    title: 'Admin Portal | Independence FMCG Partners',
    description: 'Restricted administrative console for authorized portal personnel.',
    indexable: false,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Admin Portal', path: '/admin' },
    ],
    priority: '0.0',
    changefreq: 'never',
    primaryKeyword: 'Admin portal',
  },
  '/404': {
    path: '/404',
    title: 'Page Not Found (404) | Independence FMCG Partners',
    description:
      'The requested page could not be found on Independence FMCG Partners. Return to the homepage or explore our business opportunities and product catalogue.',
    indexable: false,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Page Not Found', path: '/404' },
    ],
    priority: '0.0',
    changefreq: 'never',
    primaryKeyword: '404 page not found',
  },
};

export function resolvePathToRoute(pathname: string): ResolvedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/404') return '/404';
  if (STATIC_VALID_ROUTES.includes(clean as AppRoute)) {
    return clean as AppRoute;
  }
  return '/404';
}

export function getRouteSeoMeta(route: ResolvedRoute): RouteSeoMeta {
  if (STATIC_ROUTE_META[route]) {
    return STATIC_ROUTE_META[route];
  }
  const guide = getGuideByRoute(route);
  if (guide) {
    return {
      path: guide.route,
      title: guide.seoTitle,
      description: guide.metaDescription,
      indexable: true,
      ogType: 'article',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Partner Guides', path: '/guides' },
        { name: guide.title, path: guide.route },
      ],
      priority: '0.7',
      changefreq: 'monthly',
      primaryKeyword: guide.primaryKeyword,
    };
  }
  return STATIC_ROUTE_META['/404'];
}

export function getSitemapEntries(): Array<{
  path: string;
  priority: string;
  changefreq: string;
}> {
  return STATIC_VALID_ROUTES.map((route) => getRouteSeoMeta(route))
    .filter((meta) => meta.indexable)
    .map((meta) => ({
      path: meta.path,
      priority: meta.priority,
      changefreq: meta.changefreq,
    }));
}

export function buildStructuredDataJsonLd(
  route: ResolvedRoute,
  options?: {
    companyName?: string;
    tagline?: string;
    contactEmail?: string;
    contactPhone?: string;
    faqs?: Array<{ question: string; answer: string }>;
  }
): Record<string, unknown> {
  const meta = getRouteSeoMeta(route);
  const canonicalUrl = `${CANONICAL_ORIGIN}${meta.path === '/' ? '/' : meta.path}`;
  const companyName = options?.companyName || DEFAULT_WEBSITE_SETTINGS.companyName;
  const tagline = options?.tagline || DEFAULT_WEBSITE_SETTINGS.tagline;
  const contactEmail = options?.contactEmail || DEFAULT_WEBSITE_SETTINGS.contactEmail;
  const contactPhone = options?.contactPhone || DEFAULT_WEBSITE_SETTINGS.contactPhone;

  const organizationNode: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${CANONICAL_ORIGIN}/#organization`,
    name: `${companyName} Partners`,
    alternateName: companyName,
    url: `${CANONICAL_ORIGIN}/`,
    logo: DEFAULT_OG_IMAGE,
    slogan: tagline,
    description:
      'Independent Pan-India B2B FMCG partnership facilitation and onboarding portal for Dealership, C&F Agency, Super Stockist, and Distributorship opportunities.',
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    industry: 'Food and Beverage Services',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Partner Support & Business Enquiries',
      email: contactEmail,
      telephone: contactPhone,
      areaServed: 'IN',
      availableLanguage: ['en', 'hi'],
    },
  };

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${CANONICAL_ORIGIN}/#website`,
    name: `${companyName} Partners`,
    url: `${CANONICAL_ORIGIN}/`,
    inLanguage: 'en-IN',
    publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
  };

  if (route === '/404' || !meta.indexable) {
    return {
      '@context': 'https://schema.org',
      '@graph': [organizationNode, websiteNode],
    };
  }

  const pageType =
    route === '/about'
      ? 'AboutPage'
      : route === '/contact'
        ? 'ContactPage'
        : route === '/products' || route === '/guides' || route === '/locations'
          ? 'CollectionPage'
          : 'WebPage';

  const graph: Array<Record<string, unknown>> = [
    organizationNode,
    websiteNode,
    {
      '@type': pageType,
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
      about: { '@id': `${CANONICAL_ORIGIN}/#organization` },
    },
  ];

  if (meta.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: meta.breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: `${CANONICAL_ORIGIN}${crumb.path === '/' ? '/' : crumb.path}`,
      })),
    });
  }

  if (route === '/products') {
    graph.push({
      '@type': 'ItemList',
      name: 'Independence FMCG Product Portfolio',
      description:
        'Published staples, edible oils, basmati rice, pulses, spices, dairy, snacks, and beverage items.',
      numberOfItems: DEFAULT_SAMPLE_PRODUCTS.length,
      itemListElement: DEFAULT_SAMPLE_PRODUCTS.map((prod, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: prod.name,
        description: `${prod.categoryName}: ${prod.description}`,
      })),
    });
  }

  if (route === '/guides') {
    graph.push({
      '@type': 'ItemList',
      name: 'FMCG Partner Guides & Resources',
      numberOfItems: GUIDE_ARTICLES.length,
      itemListElement: GUIDE_ARTICLES.map((g, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${CANONICAL_ORIGIN}${g.route}`,
        name: g.title,
      })),
    });
  }

  if (route === '/locations') {
    const regionalZones = [
      'North India FMCG Distribution Zone',
      'West India FMCG Distribution Zone',
      'South India FMCG Distribution Zone',
      'East India FMCG Distribution Zone',
      'Central India FMCG Distribution Zone',
      'North-East India FMCG Distribution Zone',
    ];
    graph.push({
      '@type': 'ItemList',
      name: 'Pan-India FMCG Regional Supply Zones',
      numberOfItems: regionalZones.length,
      itemListElement: regionalZones.map((zone, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: zone,
      })),
    });
  }

  const opportunityCategoryMap: Record<string, OpportunityCategory> = {
    '/opportunities/dealership': 'dealership',
    '/opportunities/cf-agency': 'cf_agency',
    '/opportunities/super-stockist': 'super_stockist',
    '/opportunities/distributorship': 'distributorship',
  };
  const oppCat = opportunityCategoryMap[route];

  if (route === '/' && options?.faqs && options.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: options.faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  } else if (oppCat) {
    const oppFaqs = OPPORTUNITY_SEO_CONTENT[oppCat].faqs;
    graph.push({
      '@type': 'FAQPage',
      mainEntity: oppFaqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  const guide = getGuideByRoute(route);
  if (guide) {
    graph.push({
      '@type': 'Article',
      headline: guide.title,
      description: guide.metaDescription,
      datePublished: guide.publishedIso,
      dateModified: guide.modifiedIso,
      inLanguage: 'en-IN',
      image: DEFAULT_OG_IMAGE,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      author: {
        '@type': 'Organization',
        name: `${companyName} Partners Editorial Desk`,
        url: `${CANONICAL_ORIGIN}/`,
      },
      publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
    });
    if (guide.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: guide.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      });
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildStaticBodySnapshot(route: ResolvedRoute): string {
  const meta = getRouteSeoMeta(route);
  const navLinks = `<nav aria-label="Primary navigation"><a href="/">Home</a> · <a href="/about">About Us</a> · <a href="/products">Products</a> · <a href="/opportunities/dealership">FMCG Dealership</a> · <a href="/opportunities/distributorship">FMCG Distributorship</a> · <a href="/opportunities/super-stockist">Super Stockist</a> · <a href="/opportunities/cf-agency">C&amp;F Agency</a> · <a href="/investment">Investment Norms</a> · <a href="/process">9-Stage Process</a> · <a href="/locations">Pan-India Coverage</a> · <a href="/guides">Partner Guides</a> · <a href="/contact">Contact Us</a></nav>`;
  const legalFooter = `<footer><p>Independence FMCG Partners (independencefmcgpartners.in) is an independent B2B FMCG partnership facilitation and onboarding information portal across 28 States and 8 Union Territories of India.</p><nav aria-label="Legal"><a href="/privacy-policy">Privacy Policy</a> · <a href="/terms-and-conditions">Terms &amp; Conditions</a> · <a href="/disclaimer">Legal Disclaimer</a></nav></footer>`;

  if (route === '/') {
    return `<header>${navLinks}</header><main><h1>Independence FMCG Partners — Pan-India FMCG Business Opportunities</h1><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.heroSubheading || '')}</p><h2>Our Business Opportunities</h2><ul><li><a href="/opportunities/dealership">Independence FMCG Dealership — Retail &amp; Trade Shop Channel</a></li><li><a href="/opportunities/distributorship">Independence FMCG Distributorship — District Kirana Beat Supply</a></li><li><a href="/opportunities/super-stockist">Independence FMCG Super Stockist — Multi-District Wholesale Hub</a></li><li><a href="/opportunities/cf-agency">Independence FMCG C&amp;F Agency — State &amp; Zonal Logistics</a></li></ul><h2>Published Product Categories</h2><ul>${DEFAULT_PRODUCT_CATEGORIES.map((c) => `<li>${escapeHtml(c.name)} — ${escapeHtml(c.description || '')}</li>`).join('')}</ul><h2>Frequently Asked Questions</h2><dl>${(DEFAULT_WEBSITE_SETTINGS.faqs || []).map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl></main>${legalFooter}`;
  }

  if (route === '/about') {
    return `<header>${navLinks}</header><main><h1>About Independence FMCG Partners &amp; Our Distribution Network</h1><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.aboutIntro || '')}</p><h2>Our Vision &amp; Mission</h2><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.vision || '')}</p><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.mission || '')}</p><h2>Platform Governance &amp; Transparency</h2><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.distributionStrategy || '')}</p><ul><li><a href="/products">Explore All 9 FMCG Product Categories</a></li><li><a href="/investment">Compare Investment &amp; Infrastructure Norms</a></li><li><a href="/process">View 9-Stage Onboarding Process</a></li><li><a href="/disclaimer">Read Brand &amp; Legal Disclaimer</a></li></ul></main>${legalFooter}`;
  }

  if (route === '/products') {
    return `<header>${navLinks}</header><main><h1>Independence FMCG Products Catalogue &amp; Category Range</h1><p>${escapeHtml(meta.description)}</p><h2>Published Product Categories</h2><ul>${DEFAULT_PRODUCT_CATEGORIES.map((c) => `<li><strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.description || '')}</li>`).join('')}</ul><h2>Featured FMCG Products</h2><ul>${DEFAULT_SAMPLE_PRODUCTS.map((p) => `<li><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(p.categoryName)}) — ${escapeHtml(p.description)}</li>`).join('')}</ul><p>Interested in stocking these staples? <a href="/opportunities/dealership">Apply for Dealership</a> or <a href="/guides/independence-fmcg-product-portfolio-overview">Read Product Portfolio Guide</a>.</p></main>${legalFooter}`;
  }

  if (route === '/investment') {
    return `<header>${navLinks}</header><main><h1>FMCG Distribution Business — Indicative Investment &amp; Infrastructure Norms</h1><p>${escapeHtml(meta.description)}</p><h2>Channel Tier Storage &amp; Logistics Overview</h2><ul><li><strong>FMCG Dealership</strong>: Commercial shop + 200–500 sq. ft. indicative storage. <a href="/opportunities/dealership">Apply for Dealership</a></li><li><strong>FMCG Distributorship</strong>: 500–1,500 sq. ft. indicative godown + delivery fleet. <a href="/opportunities/distributorship">Apply for Distributorship</a></li><li><strong>Super Stockist</strong>: 1,500–4,000+ sq. ft. indicative godown + inter-district goods transport. <a href="/opportunities/super-stockist">Apply as Super Stockist</a></li><li><strong>C&amp;F Agency</strong>: 3,000–10,000+ sq. ft. indicative RCC warehouse + ERP billing. <a href="/opportunities/cf-agency">Propose C&amp;F Agency</a></li></ul><h2>Capital &amp; Compliance Planning Resources</h2><ul><li><a href="/guides/fmcg-distribution-investment-infrastructure-checklist">FMCG Distribution Investment Checklist</a></li><li><a href="/guides/independence-fmcg-franchise-vs-dealership-vs-distributorship">Franchise vs Dealership vs Distributorship Guide</a></li><li><a href="/process">9-Stage Onboarding Verification Process</a></li></ul></main>${legalFooter}`;
  }

  if (route === '/process') {
    return `<header>${navLinks}</header><main><h1>FMCG Dealership Application &amp; 9-Stage Partner Onboarding Process</h1><p>${escapeHtml(meta.description)}</p><h2>Standard 9 Verification Stages</h2><ol><li>Application Submitted — Reference ID issued</li><li>Initial Screening — Category and completeness check</li><li>Under Verification — Identity, PAN, GST &amp; entity review</li><li>Documents Pending — Clarification notice if files are missing</li><li>Business Evaluation — Retail beat, fleet &amp; commercial assessment</li><li>Territory Availability Check — PIN &amp; district non-overlap review</li><li>Management Review — Senior compliance &amp; terms sign-off</li><li>Approved — Written agreement &amp; onboarding initiation</li><li>Rejected — Recorded evaluation outcome</li></ol><p>Prepare KYC cleanly using our <a href="/guides/documents-required-fmcg-dealership-distributorship-india">KYC Documents Checklist</a> or <a href="/opportunities/dealership">start a Dealership application</a>.</p></main>${legalFooter}`;
  }

  if (route === '/locations') {
    return `<header>${navLinks}</header><main><h1>Pan-India FMCG Territory Directory (28 States &amp; 8 Union Territories)</h1><p>${escapeHtml(meta.description)}</p><h2>Regional Distribution Zones Across India</h2><ul><li><strong>North India FMCG Distribution Zone</strong>: Delhi NCR, Uttar Pradesh, Haryana, Punjab, Rajasthan, Uttarakhand, Himachal Pradesh, J&amp;K, Ladakh</li><li><strong>West India FMCG Distribution Zone</strong>: Maharashtra, Gujarat, Goa, Dadra &amp; Nagar Haveli and Daman &amp; Diu</li><li><strong>South India FMCG Distribution Zone</strong>: Tamil Nadu, Karnataka, Telangana, Andhra Pradesh, Kerala, Puducherry, Lakshadweep, Andaman &amp; Nicobar</li><li><strong>East India FMCG Distribution Zone</strong>: West Bengal, Bihar, Odisha, Jharkhand</li><li><strong>Central India FMCG Distribution Zone</strong>: Madhya Pradesh, Chhattisgarh</li><li><strong>North-East India FMCG Distribution Zone</strong>: Assam, Sikkim, Meghalaya, Tripura, Arunachal Pradesh, Manipur, Mizoram, Nagaland</li></ul><p>Check mapped districts online before submitting an <a href="/opportunities/dealership">FMCG Dealership</a>, <a href="/opportunities/distributorship">FMCG Distributorship</a>, <a href="/opportunities/super-stockist">Super Stockist</a>, or <a href="/opportunities/cf-agency">C&amp;F Agency</a> application. Also review our <a href="/process">9-Stage Onboarding Process</a> and <a href="/products">FMCG Product Catalogue</a>.</p></main>${legalFooter}`;
  }

  if (route === '/contact') {
    return `<header>${navLinks}</header><main><h1>Contact Independence FMCG Partners &amp; Business Support Desk</h1><p>${escapeHtml(meta.description)}</p><h2>Corporate Support Desk Channels</h2><ul><li>Email: ${escapeHtml(DEFAULT_WEBSITE_SETTINGS.contactEmail || '')}</li><li>Helpline: ${escapeHtml(DEFAULT_WEBSITE_SETTINGS.contactPhone || '')}</li><li>WhatsApp: <a href="https://wa.me/918114284140">+91 8114284140</a></li><li>Office: ${escapeHtml(DEFAULT_WEBSITE_SETTINGS.officeAddress || '')}</li></ul><h2>Quick Self-Service Links</h2><ul><li><a href="/opportunities/dealership">Apply for FMCG Dealership</a></li><li><a href="/opportunities/distributorship">Apply for FMCG Distributorship</a></li><li><a href="/locations">Check Pan-India District Coverage</a></li><li><a href="/track">Track Existing Application Status</a></li><li><a href="/disclaimer">Payment &amp; Anti-Fraud Advisory</a></li></ul></main>${legalFooter}`;
  }

  if (route === '/privacy-policy') {
    return `<header>${navLinks}</header><main><h1>Privacy Policy &amp; Applicant KYC Data Protection</h1><p>${escapeHtml(meta.description)}</p><h2>KYC Collection, Access Control &amp; Data Security</h2><p>Submitted applicant contact details, PAN, GSTIN, and property records are used strictly for channel partner eligibility screening and are never sold or shared with third-party marketing lists.</p><ul><li><a href="/terms-and-conditions">Terms &amp; Conditions</a></li><li><a href="/disclaimer">Brand &amp; Legal Disclaimer</a></li><li><a href="/process">9-Stage Onboarding Workflow</a></li><li><a href="/contact">Contact Support Desk</a></li></ul></main>${legalFooter}`;
  }

  if (route === '/terms-and-conditions') {
    return `<header>${navLinks}</header><main><h1>Terms and Conditions for Portal Use &amp; Partner Applications</h1><p>${escapeHtml(meta.description)}</p><h2>Evaluation Governance &amp; Written Commercial Agreements</h2><p>Online application submission generates a tracking Reference ID and initiates screening only; no allotment, territory exclusivity, or commercial margin is binding until executed in a formal written agreement.</p><ul><li><a href="/privacy-policy">Privacy Policy</a></li><li><a href="/disclaimer">Brand &amp; Legal Disclaimer</a></li><li><a href="/process">9-Stage Onboarding Workflow</a></li><li><a href="/guides">Partner Eligibility Guides</a></li></ul></main>${legalFooter}`;
  }

  if (route === '/disclaimer') {
    return `<header>${navLinks}</header><main><h1>Brand, Trademark &amp; Commercial Transparency Disclaimer</h1><p>${escapeHtml(meta.description)}</p><h2>Independent Platform Identity &amp; Anti-Fraud Notice</h2><p>Independence FMCG Partners (independencefmcgpartners.in) is an independent private B2B application facilitation platform. Unless explicitly authorized in writing, it is not an official website of Reliance Industries Limited or Reliance Consumer Products Limited. Never transfer registration fees or deposits to unverified personal accounts.</p><ul><li><a href="/privacy-policy">Privacy Policy</a></li><li><a href="/terms-and-conditions">Terms &amp; Conditions</a></li><li><a href="/locations">Pan-India Territory Coverage</a></li><li><a href="/contact">Contact Support Desk</a></li></ul></main>${legalFooter}`;
  }

  const oppMap: Record<string, OpportunityCategory> = {
    '/opportunities/dealership': 'dealership',
    '/opportunities/cf-agency': 'cf_agency',
    '/opportunities/super-stockist': 'super_stockist',
    '/opportunities/distributorship': 'distributorship',
  };
  const oppCat = oppMap[route];
  if (oppCat) {
    const content = OPPORTUNITY_SEO_CONTENT[oppCat];
    return `<header>${navLinks}</header><main><h1>${escapeHtml(content.h1)}</h1><p>${escapeHtml(content.heroIntro)}</p><h2>${escapeHtml(content.businessModelHeading)}</h2>${content.businessModelParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}<h2>${escapeHtml(content.rolesHeading)}</h2><ul>${content.rolesAndResponsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul><h2>Frequently Asked Questions</h2><dl>${content.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl><h2>Related Resources</h2><ul><li><a href="/investment">Compare 4-Tier Investment &amp; Godown Norms</a></li><li><a href="/process">View 9-Stage Onboarding Process</a></li><li><a href="/locations">Check Pan-India District Coverage</a></li><li><a href="/guides/documents-required-fmcg-dealership-distributorship-india">KYC Documents Checklist</a></li></ul></main>${legalFooter}`;
  }

  const guide: GuideArticle | undefined = getGuideByRoute(route);
  if (guide) {
    return `<header>${navLinks}</header><main><article><h1>${escapeHtml(guide.title)}</h1><p>${escapeHtml(guide.intro)}</p>${guide.sections.map((s) => `<section><h2>${escapeHtml(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}</section>`).join('')}<h2>Frequently Asked Questions</h2><dl>${guide.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl><p><a href="${guide.ctaRoute}">${escapeHtml(guide.ctaLabel)}</a> · <a href="/guides">All 8 Partner Guides</a> · <a href="/locations">Pan-India Territory Directory</a></p></article></main>${legalFooter}`;
  }

  if (route === '/guides') {
    return `<header>${navLinks}</header><main><h1>FMCG Partner Guides — Dealership, Distributorship &amp; Logistics Resources</h1><p>${escapeHtml(meta.description)}</p><ul>${GUIDE_ARTICLES.map((g) => `<li><a href="${g.route}">${escapeHtml(g.title)}</a> — ${escapeHtml(g.excerpt)}</li>`).join('')}</ul><p>Ready to move forward? <a href="/opportunities/dealership">Apply for FMCG Dealership</a>, <a href="/investment">Compare Investment Norms</a>, or <a href="/locations">Browse State &amp; District Coverage</a>.</p></main>${legalFooter}`;
  }

  return `<header>${navLinks}</header><main><h1>${escapeHtml(meta.title)}</h1><p>${escapeHtml(meta.description)}</p></main>${legalFooter}`;
}

export function injectRouteSeoIntoHtml(templateHtml: string, route: ResolvedRoute): string {
  const meta = getRouteSeoMeta(route);
  const canonicalUrl =
    route === '/404'
      ? ''
      : `${CANONICAL_ORIGIN}${meta.path === '/' ? '/' : meta.path}`;
  const robotsContent = meta.indexable ? 'index, follow' : 'noindex, nofollow';
  const jsonLd = buildStructuredDataJsonLd(route, {
    faqs: route === '/' ? DEFAULT_WEBSITE_SETTINGS.faqs : undefined,
  });

  let html = templateHtml;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.title)}</title>`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="robots" content="${robotsContent}" />`
  );

  if (canonicalUrl) {
    html = html.replace(
      /<link\s+rel="canonical"\s+id="canonical-url"\s+href="[\s\S]*?"\s*\/?>/i,
      `<link rel="canonical" id="canonical-url" href="${canonicalUrl}" />`
    );
  } else {
    html = html.replace(
      /<link\s+rel="canonical"\s+id="canonical-url"\s+href="[\s\S]*?"\s*\/?>/i,
      ''
    );
  }

  html = html.replace(
    /<meta\s+property="og:type"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:type" content="${meta.ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
    canonicalUrl ? `<meta property="og:url" content="${canonicalUrl}" />` : ''
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
  );

  const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
  html = html.replace(
    /<script\s+id="structured-data-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="structured-data-jsonld" type="application/ld+json">${serializedJsonLd}</script>`
  );

  const staticSnapshot = buildStaticBodySnapshot(route);
  html = html.replace(
    /<div\s+id="root"><\/div>/i,
    `<div id="root"><div class="max-w-5xl mx-auto px-6 py-10 text-slate-800 space-y-6 font-sans">${staticSnapshot}</div></div>`
  );

  return html;
}

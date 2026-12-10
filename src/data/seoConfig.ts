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
    title: 'Independence FMCG Partners | Dealership, Distributorship & C&F Portal',
    description:
      'Pan-India FMCG business opportunity portal for Independence Dealership, Distributorship, Super Stockist & C&F Agency enquiries across 28 States & 8 UTs.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [{ name: 'Home', path: '/' }],
    priority: '1.0',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG dealership distributorship India',
  },
  '/about': {
    path: '/about',
    title: 'About Independence FMCG Partners | Distribution & Transparency',
    description:
      'Learn about the Independence FMCG Partners B2B portal, Pan-India food and beverage distribution structure, quality standards, and platform transparency.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'About Us', path: '/about' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'About Independence FMCG Partners India',
  },
  '/products': {
    path: '/products',
    title: 'Independence FMCG Products Catalogue | Staples, Oils, Rice & Beverages',
    description:
      'Explore 9 Independence FMCG categories including whole wheat atta, edible oils, basmati rice, unpolished pulses, sugar, salt, spices, dairy, and beverages.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Products Portfolio', path: '/products' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG products list',
  },
  '/opportunities/dealership': {
    path: '/opportunities/dealership',
    title: 'Independence FMCG Dealership in India | Eligibility & Online Apply',
    description:
      'Apply online for an Independence FMCG Dealership in India. Review retail shop eligibility, indicative norms, required KYC documents, FAQs, and onboarding steps.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FMCG Dealership', path: '/opportunities/dealership' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Dealership India',
  },
  '/opportunities/cf-agency': {
    path: '/opportunities/cf-agency',
    title: 'Independence FMCG C&F Agency Opportunity India | Warehouse & Apply',
    description:
      'Submit an Independence FMCG C&F Agency proposal in India. Check state logistics hub roles, RCC warehouse norms, GST/PAN compliance, FAQs, and online registration.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'C&F Agency', path: '/opportunities/cf-agency' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG C&F Agency India',
  },
  '/opportunities/super-stockist': {
    path: '/opportunities/super-stockist',
    title: 'Independence FMCG Super Stockist Opportunity | Multi-District Supply',
    description:
      'Apply as an Independence FMCG Super Stockist in India. Inspect multi-district supply responsibilities, godown requirements, fleet norms, FAQs, and registration.',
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
    title: 'Independence FMCG Distributorship in India | District Beat & Apply',
    description:
      'Explore Independence FMCG Distributorship opportunities across Indian districts. Check kirana beat coverage, godown norms, KYC documents, FAQs, and apply online.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FMCG Distributorship', path: '/opportunities/distributorship' },
    ],
    priority: '0.9',
    changefreq: 'weekly',
    primaryKeyword: 'Independence FMCG Distributorship India',
  },
  '/investment': {
    path: '/investment',
    title: 'FMCG Investment & Commercial Norms | Dealership to C&F Matrix',
    description:
      'Compare indicative working capital, warehouse space, transport readiness, and KYC documentation across Dealership, Distributorship, Super Stockist & C&F models.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Investment & Norms', path: '/investment' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'Independence FMCG investment requirements',
  },
  '/process': {
    path: '/process',
    title: '9-Stage Partner Onboarding Process | Independence FMCG Partners',
    description:
      'Understand the transparent 9-stage partner verification workflow—from online application and KYC checks to territory review and formal onboarding.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: '9-Stage Onboarding Process', path: '/process' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'FMCG partner onboarding process India',
  },
  '/locations': {
    path: '/locations',
    title: 'Pan-India FMCG Coverage (28 States & 8 UTs) | Territory Explorer',
    description:
      'Explore Pan-India district and PIN code coverage across all 28 States and 8 Union Territories for FMCG Dealership, Distributorship, Super Stockist & C&F roles.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Pan-India Coverage', path: '/locations' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'Pan India FMCG dealership distributorship locations',
  },
  '/guides': {
    path: '/guides',
    title: 'FMCG Partner Guides & Resources | Dealership, Distributorship & C&F',
    description:
      'In-depth educational guides on applying for FMCG Dealership, Distributorship, Super Stockist, and C&F Agency roles, KYC checklists, and capital planning in India.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Partner Guides', path: '/guides' },
    ],
    priority: '0.8',
    changefreq: 'weekly',
    primaryKeyword: 'FMCG dealership distributorship guides India',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact & Business Enquiries | Independence FMCG Partners Desk',
    description:
      'Contact the Independence FMCG Partners support desk for Dealership, Distributorship, Super Stockist, C&F Agency, and general Pan-India business enquiries.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact Us', path: '/contact' },
    ],
    priority: '0.8',
    changefreq: 'monthly',
    primaryKeyword: 'Independence FMCG contact business enquiry',
  },
  '/privacy-policy': {
    path: '/privacy-policy',
    title: 'Privacy Policy & Data Protection | Independence FMCG Partners',
    description:
      'Read how Independence FMCG Partners collects, protects, and restricts KYC documents, contact details, and partner application records.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy-policy' },
    ],
    priority: '0.4',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners privacy policy',
  },
  '/terms-and-conditions': {
    path: '/terms-and-conditions',
    title: 'Terms and Conditions | Independence FMCG Partners Portal',
    description:
      'Review the terms of use, eligibility disclosures, commercial agreement requirements, and application governance for Independence FMCG Partners.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Terms & Conditions', path: '/terms-and-conditions' },
    ],
    priority: '0.4',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners terms and conditions',
  },
  '/disclaimer': {
    path: '/disclaimer',
    title: 'Brand, Trademark & Commercial Disclaimer | Independence FMCG Partners',
    description:
      'Important legal, trademark, non-affiliation, and anti-fraud payment transparency disclosures for users of the Independence FMCG Partners portal.',
    indexable: true,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Legal Disclaimer', path: '/disclaimer' },
    ],
    priority: '0.5',
    changefreq: 'yearly',
    primaryKeyword: 'Independence FMCG Partners disclaimer',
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
    return `<header>${navLinks}</header><main><h1>Independence FMCG Partners – Pan-India Dealership, Distributorship &amp; C&amp;F Portal</h1><p>${escapeHtml(DEFAULT_WEBSITE_SETTINGS.heroSubheading)}</p><h2>Our Business Opportunities</h2><ul><li><a href="/opportunities/dealership">FMCG Dealership</a></li><li><a href="/opportunities/cf-agency">C&amp;F Agency (Carrying &amp; Forwarding)</a></li><li><a href="/opportunities/super-stockist">Super Stockist</a></li><li><a href="/opportunities/distributorship">FMCG Distributorship</a></li></ul><h2>Product Categories</h2><ul>${DEFAULT_PRODUCT_CATEGORIES.map((c) => `<li>${escapeHtml(c.name)} — ${escapeHtml(c.description || '')}</li>`).join('')}</ul><h2>Frequently Asked Questions</h2><dl>${(DEFAULT_WEBSITE_SETTINGS.faqs || []).map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl></main>${legalFooter}`;
  }

  if (route === '/products') {
    return `<header>${navLinks}</header><main><h1>Independence FMCG Product Portfolio &amp; Categories</h1><p>${escapeHtml(meta.description)}</p><h2>Published Product Categories</h2><ul>${DEFAULT_PRODUCT_CATEGORIES.map((c) => `<li><strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.description || '')}</li>`).join('')}</ul><h2>Featured FMCG Products</h2><ul>${DEFAULT_SAMPLE_PRODUCTS.map((p) => `<li><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(p.categoryName)}) — ${escapeHtml(p.description)}</li>`).join('')}</ul></main>${legalFooter}`;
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
    return `<header>${navLinks}</header><main><h1>${escapeHtml(content.h1)}</h1><p>${escapeHtml(content.heroIntro)}</p><h2>${escapeHtml(content.businessModelHeading)}</h2>${content.businessModelParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}<h2>${escapeHtml(content.rolesHeading)}</h2><ul>${content.rolesAndResponsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul><h2>Frequently Asked Questions</h2><dl>${content.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl></main>${legalFooter}`;
  }

  const guide: GuideArticle | undefined = getGuideByRoute(route);
  if (guide) {
    return `<header>${navLinks}</header><main><article><h1>${escapeHtml(guide.title)}</h1><p>${escapeHtml(guide.intro)}</p>${guide.sections.map((s) => `<section><h2>${escapeHtml(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}</section>`).join('')}<h2>Frequently Asked Questions</h2><dl>${guide.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl></article></main>${legalFooter}`;
  }

  if (route === '/guides') {
    return `<header>${navLinks}</header><main><h1>FMCG Partner Guides &amp; Educational Resources</h1><p>${escapeHtml(meta.description)}</p><ul>${GUIDE_ARTICLES.map((g) => `<li><a href="${g.route}">${escapeHtml(g.title)}</a> — ${escapeHtml(g.excerpt)}</li>`).join('')}</ul></main>${legalFooter}`;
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

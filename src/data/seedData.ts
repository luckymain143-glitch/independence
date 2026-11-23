import type {
  InvestmentSetting,
  OpportunityCategory,
  Product,
  ProductCategory,
  WebsiteSettings,
} from '../types';

export const ORIGINAL_PORTFOLIO_IMAGE =
  '/assets/aistudio/images__3__c8e24936.jfif';
export const ORIGINAL_BRAND_SHOWCASE_IMAGE =
  '/assets/aistudio/indpendence_home_d8ea1c84.jpg';
export const ORIGINAL_EDIBLE_OILS_IMAGE =
  '/assets/aistudio/13_1529c530.jpg';
export const ORIGINAL_PULSES_SUGAR_SALT_IMAGE =
  '/assets/aistudio/14_bff506cd.jpg';
export const ORIGINAL_FLOURS_IMAGE =
  '/assets/aistudio/15_a896bdc0.jpg';
export const ORIGINAL_RICE_IMAGE =
  '/assets/aistudio/16_da0f4c9a.jpg';
export const LOGISTICS_IMAGE =
  '/src/assets/images/about_distribution_logistics_1794985158281.jpg';

// Alias kept strictly for backward imports; points only to original uploaded photography
export const HERO_BANNER_IMAGE = ORIGINAL_PORTFOLIO_IMAGE;
export const STAPLES_OILS_IMAGE = ORIGINAL_EDIBLE_OILS_IMAGE;

/**
 * Prevents stale AI-generated product image URLs cached in older DB records from rendering.
 * Maps known legacy paths to original uploaded product photos or empty string ('').
 */
export function resolveAuthenticProductImage(imageUrl?: string): string {
  if (!imageUrl) return '';
  if (imageUrl.includes('/src/assets/images/hero_fmcg')) return ORIGINAL_PORTFOLIO_IMAGE;
  if (imageUrl.includes('/src/assets/images/cat_staples_oils')) return ORIGINAL_EDIBLE_OILS_IMAGE;
  if (imageUrl.includes('/src/assets/images/cat_spices_tea')) return ORIGINAL_BRAND_SHOWCASE_IMAGE;
  if (imageUrl.includes('/src/assets/images/cat_dairy_meals')) return '';
  return imageUrl;
}

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  id: 'corporate',
  companyName: 'INDEPENDENCE FMCG',
  tagline: 'KAN KAN MEIN SWAAD! KAN KAN MEIN BHARAT!',
  heroHeading: 'INDEPENDENCE FMCG',
  heroSubheading:
    'Build your FMCG business with Independence. Explore structured Dealership, C&F Agency, Super Stockist, and Distributorship opportunities across India’s food and beverage market.',
  heroBannerUrl: ORIGINAL_PORTFOLIO_IMAGE,
  aboutIntro:
    'INDEPENDENCE FMCG operates in the Food & Beverage Services sector with a focus on everyday household staples, culinary essentials, packaged nutrition, and regional distribution partnerships across India. All corporate statements and product specifications remain configurable and subject to management verification prior to commercial rollout.',
  vision:
    'To establish a dependable Pan-India food and beverage distribution network reaching urban metros, tier-2/3 towns, and rural retail counters with consistent product quality and transparent partner governance.',
  mission:
    'To empower regional entrepreneurs, warehouse operators, and wholesale distributors through structured territory allocation, timely supply chain execution, and ethical commercial terms.',
  objectives:
    '1. Expand verified retail reach across all 28 States and 8 Union Territories.\n2. Maintain standardized food safety, packaging hygiene, and batch traceability.\n3. Enable transparent digital onboarding, KYC verification, and live application tracking for channel partners.\n4. Build multi-tier supply efficiency connecting C&F hubs, Super Stockists, Distributors, and Dealers.',
  qualityCommitment:
    'Every product line is structured around strict FSSAI compliance guidelines, hygienic packaging standards, batch-level quality checks, and temperature-appropriate warehousing practices.',
  distributionStrategy:
    'Our four-tier Pan-India distribution architecture bridges State-level C&F Agencies and regional Super Stockists with district-level Distributors and retail Dealership counters for disciplined market coverage without territory overlap.',
  contactEmail: 'Configure Official Email in Admin Dashboard',
  contactPhone: 'Configure Official Helpline in Admin Dashboard',
  whatsappNumber: '',
  officeAddress: 'Configure Registered Corporate Office Address in Admin Dashboard',
  faqs: [
    {
      category: 'General',
      question: 'What business opportunities are offered by INDEPENDENCE FMCG?',
      answer:
        'INDEPENDENCE FMCG offers four structured channel partner opportunities across India: FMCG Dealership, C&F Agency (Carrying & Forwarding), Super Stockist, and FMCG Distributorship.',
    },
    {
      category: 'Territory',
      question: 'How is territory availability checked before applying?',
      answer:
        'During application, you select your State or Union Territory, District, City, and PIN Code. Our system checks configured territory status and checks for duplicate active applications in the same category.',
    },
    {
      category: 'Investment',
      question: 'Are investment figures fixed or indicative?',
      answer:
        'All investment amounts displayed prior to formal agreement execution are indicative estimates configurable by the administration. Approved commercial terms are finalized only after territory evaluation and management review.',
    },
    {
      category: 'Tracking',
      question: 'How can I track my submitted application status?',
      answer:
        'Use the Application Tracking Portal with your unique Application Reference ID and registered 10-digit mobile number to verify identity and view real-time stage updates, pending documents, and official remarks.',
    },
  ],
};

export const DEFAULT_PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: 'packaged-food',
    name: 'Packaged Food',
    slug: 'packaged-food',
    description: 'Packaged pantry staples, pulses, sugar, salt, and everyday culinary essentials.',
    imageUrl: ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
    sortOrder: 1,
    active: true,
  },
  {
    id: 'grocery-staples',
    name: 'Grocery & Staples',
    slug: 'grocery-staples',
    description: 'Chakki Fresh Atta, Rawa Suji, Besan, Basmati Rice, Pulses, Sugar, and Iodised Salt.',
    imageUrl: ORIGINAL_FLOURS_IMAGE,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'edible-oils',
    name: 'Edible Oils',
    slug: 'edible-oils',
    description: 'Kachi Ghani Mustard Oil, Refined Soyabean Oil, Refined Sunflower Oil, and Groundnut Oil.',
    imageUrl: ORIGINAL_EDIBLE_OILS_IMAGE,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'snacks-namkeen',
    name: 'Snacks & Namkeen',
    slug: 'snacks-namkeen',
    description: 'Crisp savory snacks, chips, biscuits, and fast-moving retail snack assortments.',
    imageUrl: ORIGINAL_PORTFOLIO_IMAGE,
    sortOrder: 4,
    active: true,
  },
  {
    id: 'tea-beverages',
    name: 'Tea & Beverages',
    slug: 'tea-beverages',
    description: 'Independence packaged drinking water and refreshing Campa beverage range.',
    imageUrl: ORIGINAL_PORTFOLIO_IMAGE,
    sortOrder: 5,
    active: true,
  },
  {
    id: 'dairy-products',
    name: 'Dairy Products',
    slug: 'dairy-products',
    description: 'Dairy essentials (upload original product photograph via Admin Dashboard).',
    imageUrl: '',
    sortOrder: 6,
    active: true,
  },
  {
    id: 'spices-masala',
    name: 'Spices & Masala',
    slug: 'spices-masala',
    description: 'Independence turmeric, chili, and coriander spice packs.',
    imageUrl: ORIGINAL_BRAND_SHOWCASE_IMAGE,
    sortOrder: 7,
    active: true,
  },
  {
    id: 'ready-to-eat',
    name: 'Ready-to-Eat Products',
    slug: 'ready-to-eat',
    description: 'Ready-to-eat convenience products (upload original product photograph via Admin Dashboard).',
    imageUrl: '',
    sortOrder: 8,
    active: true,
  },
  {
    id: 'daily-essentials',
    name: 'Daily Essentials',
    slug: 'daily-essentials',
    description: 'High-velocity household staples, rice varieties, pulses, and kitchen essentials.',
    imageUrl: ORIGINAL_RICE_IMAGE,
    sortOrder: 9,
    active: true,
  },
];

export const DEFAULT_SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'ind-flours-chakki-atta',
    name: 'Independence Whole Wheat Chakki Fresh Atta',
    categoryId: 'grocery-staples',
    categoryName: 'Grocery & Staples',
    description:
      'Traditional chakki grinding with 0% added maida, made of Sharbati wheat for soft and tasty rotis.',
    productInfo: 'Shown alongside Independence Rawa Suji & Besan original product specification sheet.',
    packSizes: '5 kg & 10 kg Pouch',
    imageUrl: ORIGINAL_FLOURS_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-flours-rawa-besan',
    name: 'Independence Rawa Suji & Besan',
    categoryId: 'grocery-staples',
    categoryName: 'Grocery & Staples',
    description:
      'Rawa Suji made from 100% whole wheat (rich in dietary fibre) and Besan made with 100% Chana Dal (high in protein).',
    productInfo: 'Original Independence Flours lineup (Whole Wheat Chakki Fresh Atta, Rawa Suji, Besan).',
    packSizes: '500 g & 1 kg Pouch',
    imageUrl: ORIGINAL_FLOURS_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-rice-basmati-retail',
    name: 'Independence Basmati Rice Range (Biryani Special, Super, Tibar & Dubar)',
    categoryId: 'grocery-staples',
    categoryName: 'Grocery & Staples',
    description:
      'Biryani Special, Super Basmati, Tibar Basmati, and Dubar Basmati varieties with original basmati taste and aroma.',
    productInfo: 'Available in 1 kg & 5 kg retail packs plus 10 kg & 30 kg bulk packs.',
    packSizes: '1 kg · 5 kg · 10 kg · 30 kg',
    imageUrl: ORIGINAL_RICE_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-rice-regional-bulk',
    name: 'Independence Basmati Bulk & Regional Rice Pack (Sona Masuri & Katarni)',
    categoryId: 'daily-essentials',
    categoryName: 'Daily Essentials',
    description:
      'Bulk Mogra & Biryani Basmati packs alongside Sona Masuri and Katarni Regional Rice packs.',
    productInfo: 'Original Independence Rice assortment for wholesale, super stockist, and retail counters.',
    packSizes: '10 kg · 30 kg Bulk Packs',
    imageUrl: ORIGINAL_RICE_IMAGE,
    status: 'published',
    featured: false,
    isSample: false,
  },
  {
    id: 'ind-edible-oils-mustard-soyabean',
    name: 'Independence Kachi Ghani Mustard Oil & Refined Soyabean Oil',
    categoryId: 'edible-oils',
    categoryName: 'Edible Oils',
    description:
      'Kachi Ghani Mustard Oil made with finest mustard seeds and Refined Soyabean Oil rich in PUFA & Omega 3 & 6.',
    productInfo: 'Original Independence Edible Oils lineup.',
    packSizes: '1 L Pouch & 5 L Jar',
    imageUrl: ORIGINAL_EDIBLE_OILS_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-edible-oils-sunflower-groundnut',
    name: 'Independence Refined Sunflower Oil & Groundnut Oil',
    categoryId: 'edible-oils',
    categoryName: 'Edible Oils',
    description:
      'Refined Sunflower Oil with Vitamin E & natural antioxidants and Groundnut Oil rich in MUFA & Omega 6.',
    productInfo: 'Original Independence Edible Oils retail & family packs.',
    packSizes: '1 L Pouch & 5 L Jar',
    imageUrl: ORIGINAL_EDIBLE_OILS_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-pulses-sugar-salt',
    name: 'Independence Unpolished Pulses, Crystal Sugar & Free Flow Iodised Salt',
    categoryId: 'packaged-food',
    categoryName: 'Packaged Food',
    description:
      'Unpolished Toor Dal, Chana Dal, Kabuli Chana & Moong Dal; Sulphur-free Crystal Sugar; and Free Flow Iodised Salt.',
    productInfo: 'Original Independence Pulses, Sugar & Salt product sheet.',
    packSizes: '500 g · 1 kg · 5 kg Pouch',
    imageUrl: ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-spices-core-lineup',
    name: 'Independence Spices & Complete Staples Lineup',
    categoryId: 'spices-masala',
    categoryName: 'Spices & Masala',
    description:
      'Independence Atta, Oil, Rice, Dal, Spices, and Sugar packaged lineup under Kan Kan Mein Bharat.',
    productInfo: 'Original Reliance Consumer Products Limited / Independence portfolio cover.',
    packSizes: 'Retail Pouches & 5 kg / 5 L Packs',
    imageUrl: ORIGINAL_BRAND_SHOWCASE_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-beverages-water-campa',
    name: 'Independence Packaged Drinking Water & Campa Beverages Assortment',
    categoryId: 'tea-beverages',
    categoryName: 'Tea & Beverages',
    description:
      'Independence Packaged Drinking Water alongside Campa Cola, Orange, Lemon, and refreshment beverage packs.',
    productInfo: 'Original FMCG beverage & pantry product portfolio assortment.',
    packSizes: 'Retail Bottles & Cans',
    imageUrl: ORIGINAL_PORTFOLIO_IMAGE,
    status: 'published',
    featured: true,
    isSample: false,
  },
  {
    id: 'ind-snacks-assortment',
    name: 'Alan’s Snacks & Packaged Food Assortment',
    categoryId: 'snacks-namkeen',
    categoryName: 'Snacks & Namkeen',
    description:
      'Bugles, TagZ, Potato Chips, Kettle Chips, biscuits, and packaged snacks in the portfolio lineup.',
    productInfo: 'Original FMCG snacks & consumer goods portfolio assortment.',
    packSizes: 'Retail Packs',
    imageUrl: ORIGINAL_PORTFOLIO_IMAGE,
    status: 'published',
    featured: false,
    isSample: false,
  },
  {
    id: 'ind-dairy-pending-photo',
    name: 'Independence Dairy Products',
    categoryId: 'dairy-products',
    categoryName: 'Dairy Products',
    description:
      'Dairy product portfolio slot. Original product photograph requested before image display.',
    productInfo: 'Awaiting original product photograph upload.',
    packSizes: 'To be updated with original pack sizes',
    imageUrl: '',
    status: 'published',
    featured: false,
    isSample: false,
  },
  {
    id: 'ind-ready-to-eat-pending-photo',
    name: 'Independence Ready-to-Eat Products',
    categoryId: 'ready-to-eat',
    categoryName: 'Ready-to-Eat Products',
    description:
      'Ready-to-Eat product portfolio slot. Original product photograph requested before image display.',
    productInfo: 'Awaiting original product photograph upload.',
    packSizes: 'To be updated with original pack sizes',
    imageUrl: '',
    status: 'published',
    featured: false,
    isSample: false,
  },
];

export const DEFAULT_INVESTMENT_SETTINGS: Record<OpportunityCategory, InvestmentSetting> = {
  dealership: {
    id: 'dealership',
    opportunityType: 'dealership',
    title: 'FMCG Dealership',
    summary:
      'Direct retail-facing or sub-wholesale dealership opportunity serving local markets, neighbourhood supermarkets, and high-footfall commercial zones.',
    initialInvestment: 'Configurable in Admin (Subject to city tier & shop size)',
    securityDeposit: 'Configurable in Admin (Refundable as per agreement terms)',
    initialStock: 'Configurable in Admin (Based on initial SKU assortment)',
    infrastructure: 'Dedicated commercial shop / showroom space in active market area',
    warehouse: 'Back-room storage (200–500 sq. ft. indicative)',
    transportation: 'Local delivery support (two-wheeler / light commercial vehicle)',
    otherCharges: 'Billing software, FSSAI registration, and GST compliance as applicable',
    termsLabel: 'Subject to Territory Assessment',
    disclaimer:
      'Notice: All figures and resource norms shown are configurable placeholders pending formal commercial approval. INDEPENDENCE FMCG does not guarantee fixed margins, income, or returns prior to signed agreement execution.',
    eligibilityPoints: [
      'Indian citizen or registered proprietorship/partnership/company entity',
      'Commercial shop availability (owned or valid registered lease)',
      'Valid PAN Card and applicable local trade / FSSAI compliance',
      'Active working capital readiness and local market familiarity',
    ],
    requiredDocuments: [
      'Identity Proof (Aadhaar / Voter ID / Passport)',
      'Address Proof',
      'PAN Card',
      'GST Registration (if applicable)',
      'Business Registration Documents (if applicable)',
      'Shop Ownership / Rent Agreement Proof',
    ],
  },
  cf_agency: {
    id: 'cf_agency',
    opportunityType: 'cf_agency',
    title: 'C&F Agency (Carrying & Forwarding)',
    summary:
      'State or regional logistics hub managing bulk inward stock receipt, scientific warehousing, order invoicing, and primary dispatch to Super Stockists and Distributors.',
    initialInvestment: 'Configurable in Admin (Hub capacity dependent)',
    securityDeposit: 'Configurable in Admin (Bank guarantee / security terms)',
    initialStock: 'Consignment / hub buffer norms defined in formal C&F contract',
    infrastructure: 'Computerized ERP/billing desk, CCTV surveillance, fire safety compliance',
    warehouse: '3,000 – 10,000+ sq. ft. RCC covered godown with dock access',
    transportation: 'Heavy & medium commercial transport tie-ups for regional dispatch',
    otherCharges: 'Material handling equipment, manpower, and insurance coverage',
    termsLabel: 'Subject to Territory Assessment',
    disclaimer:
      'Notice: C&F commercial terms, handling structures, and deposit requirements are strictly governed by the executed C&F Agreement and verified warehouse audit.',
    eligibilityPoints: [
      'Registered business entity with valid GST and PAN',
      'Proven warehousing, inventory management, and logistics track record',
      'All-weather covered warehouse with loading/unloading bays',
      'Financial capacity to sustain regional dispatch operations',
    ],
    requiredDocuments: [
      'Authorized Signatory Identity & Address Proof',
      'Company PAN & Certificate of Incorporation / Partnership Deed',
      'GST Registration Certificate',
      'Warehouse Ownership / Lease Agreement & Floor Plan',
      'Logistics & Fleet Capability Statement',
    ],
  },
  super_stockist: {
    id: 'super_stockist',
    opportunityType: 'super_stockist',
    title: 'Super Stockist',
    summary:
      'State-zone or multi-district stockist anchoring inventory availability and supplying appointed FMCG Distributors across assigned regional clusters.',
    initialInvestment: 'Configurable in Admin (Zone scale dependent)',
    securityDeposit: 'Configurable in Admin (As per regional agreement)',
    initialStock: 'Configurable in Admin (Multi-category opening inventory)',
    infrastructure: 'Dedicated billing office, inventory tracking system, sales coordination team',
    warehouse: '1,500 – 4,000+ sq. ft. clean, pest-controlled FMCG godown',
    transportation: 'Dedicated goods carrier vehicles for inter-district distributor supply',
    otherCharges: 'FSSAI central/state license, GST, and transit insurance',
    termsLabel: 'Subject to Territory Assessment',
    disclaimer:
      'Notice: Territory boundaries, stock norms, and approved commercial terms are issued exclusively in writing upon successful Management Review.',
    eligibilityPoints: [
      'Established FMCG wholesale or multi-district distribution experience',
      'Existing network of sub-distributors or wholesale buyers',
      'Compliant godown facility and transport readiness',
      'Valid GST, PAN, and sound financial standing',
    ],
    requiredDocuments: [
      'Identity & Address Proof',
      'PAN & GST Certificate',
      'Business Registration & Financial Profile',
      'Godown Ownership / Lease Documents',
      'Existing Retailer / Distributor Network Summary',
    ],
  },
  distributorship: {
    id: 'distributorship',
    opportunityType: 'distributorship',
    title: 'FMCG Distributorship',
    summary:
      'District or town-level primary distribution partner servicing kirana stores, supermarkets, and retail outlets through regular beat coverage.',
    initialInvestment: 'Configurable in Admin (District / beat size dependent)',
    securityDeposit: 'Configurable in Admin (As per commercial policy)',
    initialStock: 'Configurable in Admin (Core fast-moving SKU assortment)',
    infrastructure: 'Office desk, order-taking setup, and beat sales staff support',
    warehouse: '500 – 1,500 sq. ft. dry, hygienic storage godown',
    transportation: 'Delivery van / tempo / e-rickshaw for retail beat replenishment',
    otherCharges: 'GST registration (where applicable) and FSSAI retail/wholesale license',
    termsLabel: 'Subject to Territory Assessment',
    disclaimer:
      'Notice: Estimated parameters shown here are configurable by INDEPENDENCE FMCG administration and do not constitute an offer of guaranteed earnings or profits.',
    eligibilityPoints: [
      'Active FMCG/grocery distribution experience or strong local retail relationships',
      'Ready godown/shop infrastructure and last-mile delivery vehicle',
      'Commitment to scheduled retail beat coverage',
      'Valid KYC, PAN, and applicable tax registrations',
    ],
    requiredDocuments: [
      'Identity Proof & Address Proof',
      'PAN Card',
      'GST Certificate (if applicable)',
      'Godown / Shop Documents',
      'Existing Business Proof (if applicable)',
    ],
  },
};

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideArticle {
  slug: string;
  route: `/guides/${string}`;
  title: string;
  seoTitle: string;
  metaDescription: string;
  category: string;
  readingTime: string;
  publishedIso: string;
  modifiedIso: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  excerpt: string;
  intro: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  ctaLabel: string;
  ctaRoute:
    | '/opportunities/dealership'
    | '/opportunities/distributorship'
    | '/opportunities/super-stockist'
    | '/opportunities/cf-agency'
    | '/investment'
    | '/process'
    | '/products'
    | '/contact';
  relatedSlugs: string[];
}

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    slug: 'independence-fmcg-dealership-apply-online-india',
    route: '/guides/independence-fmcg-dealership-apply-online-india',
    title: 'How to Apply for Independence FMCG Dealership in India (Step-by-Step Guide)',
    seoTitle: 'How to Apply for Independence FMCG Dealership in India',
    metaDescription:
      'Step-by-step guide to applying for an Independence FMCG Dealership in India—eligibility, shop norms, KYC documents, and territory review process.',
    category: 'Dealership Guide',
    readingTime: '6 min read',
    publishedIso: '2026-11-15',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'How to apply for Independence FMCG dealership',
    secondaryKeywords: [
      'Independence FMCG dealership online application',
      'Independence dealership eligibility India',
      'FMCG dealership documents required',
      'Independence retail dealership process',
    ],
    excerpt:
      'A practical breakdown of how retail entrepreneurs and trade stores can prepare their KYC records, shop infrastructure, and online registration for an Independence FMCG Dealership.',
    intro:
      'Entering the everyday household staples and packaged food market starts with choosing a channel role aligned to your shop footprint and local customer base. Within the four-tier FMCG partner framework, a Dealership serves as the direct retail or sub-wholesale trade counter connecting daily staples, edible oils, flours, pulses, spices, and beverages to neighbourhood shoppers.',
    sections: [
      {
        heading: '1. Understand What an Independence FMCG Dealership Covers',
        paragraphs: [
          'Unlike Carrying & Forwarding (C&F) hubs or multi-district Super Stockists that manage bulk freight across states, an FMCG Dealership focuses on hyper-local availability. Dealers typically operate a dedicated commercial shop or storefront in a high-footfall residential market, mandi belt, or neighbourhood retail hub.',
          'Core product lines handled at retail dealership level include high-velocity pantry items—Whole Wheat Chakki Atta, Basmati and regional rice packs, edible oils, unpolished pulses, sugar, salt, tea, snacks, and packaged beverages.',
        ],
        bullets: [
          'Target Role: Direct consumer sales and local semi-wholesale counter trade.',
          'Territory Scope: City ward, commercial market belt, or PIN code catchment.',
          'Replenishment Channel: Coordinated through appointed regional Distributors or Super Stockists.',
        ],
      },
      {
        heading: '2. Basic Eligibility & Commercial Premises Readiness',
        paragraphs: [
          'Before starting the online application, verify that your applicant profile and commercial shop meet standard FMCG compliance expectations. Applicants may apply as Indian individuals, sole proprietorships, partnerships, or registered corporate entities.',
          'Because packaged food products must remain clean, dry, and away from moisture or pests, shop and back-room storage hygiene weighs heavily during premises verification.',
        ],
        bullets: [
          'Valid identity proof (Aadhaar, Voter ID, or Passport) and PAN Card.',
          'Commercial shop ownership deed or registered rent/lease agreement (200–500 sq. ft. indicative back-room storage).',
          'Local delivery readiness (two-wheeler or light utility transport where needed).',
          'FSSAI registration and GST registration where applicable under prevailing tax rules.',
        ],
      },
      {
        heading: '3. Step-by-Step Online Dealership Application Workflow',
        paragraphs: [
          'Submitting accurate details on the first pass minimizes "Documents Pending" delays and helps territory reviewers assess your PIN code cleanly.',
        ],
        bullets: [
          'Step 1 – Select Dealership Form: Open the Dealership application page and confirm applicant contact details.',
          'Step 2 – Choose State, District, City & PIN Code: Verify local territory inputs accurately so duplicate or conflicting applications are avoided.',
          'Step 3 – Upload KYC & Shop Proof: Attach clear PDF, JPG, PNG, or WEBP scans (up to 5 MB per document).',
          'Step 4 – Save Your Reference ID: Store your IND-DLR Application Reference ID and registered mobile number to monitor all 9 onboarding stages online.',
        ],
      },
      {
        heading: '4. Commercial Transparency & Anti-Fraud Precautions',
        paragraphs: [
          'Submitting an online dealership application initiates evaluation—it does not guarantee appointment or territory exclusivity. Any investment estimates shown on informational pages remain indicative and subject to city tier and market size.',
          'Never transfer registration fees, security deposits, or booking charges to unauthorized personal bank accounts or UPI IDs. Binding commercial terms, deposit norms, and opening stock allocations are finalized exclusively in writing after formal Management Review.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does submitting a Dealership form confirm immediate approval?',
        answer:
          'No. Every application passes through structured screening, KYC and premises verification, territory availability checks, and management review before any formal approval is issued.',
      },
      {
        question: 'What documents should I keep ready before applying?',
        answer:
          'Keep clear scans of your Identity Proof, Address Proof, PAN Card, shop ownership or rent agreement, and GST/business registration documents (where applicable).',
      },
    ],
    ctaLabel: 'Go to Dealership Application Form',
    ctaRoute: '/opportunities/dealership',
    relatedSlugs: [
      'independence-fmcg-franchise-vs-dealership-vs-distributorship',
      'documents-required-fmcg-dealership-distributorship-india',
      'fmcg-distribution-investment-infrastructure-checklist',
    ],
  },
  {
    slug: 'independence-fmcg-distributorship-requirements-process',
    route: '/guides/independence-fmcg-distributorship-requirements-process',
    title: 'Independence FMCG Distributorship: Requirements, Territory Scope & Process',
    seoTitle: 'Independence FMCG Distributorship Requirements & Process',
    metaDescription:
      'Learn how Independence FMCG Distributorship works in India, including beat coverage, godown norms, delivery fleet expectations, and onboarding stages.',
    category: 'Distributorship Guide',
    readingTime: '6 min read',
    publishedIso: '2026-11-18',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Independence FMCG Distributorship requirements',
    secondaryKeywords: [
      'FMCG distributorship business India',
      'Independence distributor apply online',
      'kirana beat distribution requirements',
      'FMCG godown and delivery fleet norms',
    ],
    excerpt:
      'Everything prospective district and town distributors should evaluate regarding retail beat coverage, godown capacity, delivery vehicles, and KYC verification.',
    intro:
      'An FMCG Distributorship is the execution backbone for neighbourhood kirana stores, mini-supermarkets, and wholesale grocery counters across Indian towns and districts. Rather than waiting for walk-in shoppers, a Distributor builds scheduled weekly or bi-weekly supply beats so shelves stay replenished across fast-moving categories.',
    sections: [
      {
        heading: '1. Role of a District or Town Distributor',
        paragraphs: [
          'Distributors bridge regional supply hubs (Super Stockists or C&F Agencies) and final retail outlets. Success in grocery and staple distribution relies heavily on consistent beat discipline, accurate order taking, and damage-free last-mile delivery.',
        ],
        bullets: [
          'Service kirana outlets, general stores, and regional modern-trade counters on fixed beat schedules.',
          'Hold balanced inventory across high-demand flours, oils, rice, pulses, spices, and beverages.',
          'Maintain clean invoicing, GST compliance, and FSSAI retail/wholesale licensing.',
        ],
      },
      {
        heading: '2. Infrastructure, Godown & Last-Mile Fleet Expectations',
        paragraphs: [
          'Physical readiness is a core evaluation parameter during business assessment. Storage space and vehicle sizing depend on your town population and the number of retail counters in your beat territory.',
        ],
        bullets: [
          'Godown Space: Typically 500–1,500 sq. ft. (indicative) dry, pest-free storage with proper pallet or rack stacking.',
          'Transportation: Ready access to a delivery van, tempo, or commercial e-rickshaw for beat execution.',
          'Billing & Beat Support: Basic billing desk and order-collection capability.',
        ],
      },
      {
        heading: '3. Territory Allocation & Non-Overlap Governance',
        paragraphs: [
          'Territory governance helps prevent channel conflict between neighbouring partners. When you apply, you select your State, District, City, and PIN Code and specify your preferred distribution territory or beat zones.',
          'During Stage 6 (Territory Availability Check), administrators confirm whether the requested territory is open for the Distributorship category before advancing the file to Management Review.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is prior FMCG distribution experience mandatory?',
        answer:
          'Active grocery or FMCG distribution experience and existing kirana outlet relationships strengthen an application, though well-prepared trade applicants with verified infrastructure are also evaluated.',
      },
      {
        question: 'Are distributor margins or territory exclusivities fixed online?',
        answer:
          'No. Territory boundaries, opening stock norms, and commercial terms are finalized strictly in the formal written Distributorship Agreement after evaluation.',
      },
    ],
    ctaLabel: 'Apply for Distributorship',
    ctaRoute: '/opportunities/distributorship',
    relatedSlugs: [
      'independence-fmcg-super-stockist-business-model',
      'independence-fmcg-dealership-apply-online-india',
      'documents-required-fmcg-dealership-distributorship-india',
    ],
  },
  {
    slug: 'independence-fmcg-cf-agency-eligibility-warehouse',
    route: '/guides/independence-fmcg-cf-agency-eligibility-warehouse',
    title: 'C&F Agency Opportunity in FMCG: Eligibility, Warehousing & Logistics Guide',
    seoTitle: 'Independence FMCG C&F Agency Eligibility & Warehouse Guide',
    metaDescription:
      'Complete overview of Independence FMCG Carrying & Forwarding (C&F) Agency requirements: RCC warehouse norms, ERP billing, GST compliance, and hub audits.',
    category: 'C&F Agency Guide',
    readingTime: '7 min read',
    publishedIso: '2026-11-20',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Independence FMCG C&F Agency eligibility',
    secondaryKeywords: [
      'Carrying and Forwarding agency FMCG India',
      'FMCG C&F warehouse requirements',
      'C&F agency registration documents',
      'state FMCG logistics hub India',
    ],
    excerpt:
      'Designed for established logistics and warehousing companies: understand C&F Agency operational responsibilities, RCC godown standards, and verification criteria.',
    intro:
      'Carrying & Forwarding (C&F) Agencies operate at the top of the regional supply chain. Unlike dealers or beat distributors who sell directly to consumers or kiranas, a C&F Agency acts as the state or zonal warehousing, primary invoicing, and bulk dispatch hub supplying Super Stockists and large primary distributors.',
    sections: [
      {
        heading: '1. Core Operational Functions of a C&F Partner',
        paragraphs: [
          'C&F partners safeguard inventory integrity between factory dispatch and regional wholesale networks. Accuracy in inward GRN verification, FIFO batch rotation, and e-Way bill compliance is essential.',
        ],
        bullets: [
          'Receive bulk inward consignments from manufacturing plants or central depots.',
          'Maintain palletized, food-safe storage with temperature/moisture protection and pest control.',
          'Execute primary billing and dispatch scheduling to appointed Super Stockists and Distributors.',
          'Provide computerized ERP inventory reconciliation and stock-aging visibility.',
        ],
      },
      {
        heading: '2. Warehouse Infrastructure & Compliance Standards',
        paragraphs: [
          'Because C&F hubs manage high-volume staples, edible oils, and beverage stock across entire states or multi-district zones, infrastructure verification is thorough.',
        ],
        bullets: [
          'Warehouse Scale: 3,000 – 10,000+ sq. ft. (indicative) RCC covered godown with dock access.',
          'Safety & Security: CCTV surveillance, fire safety equipment, and transit/stock insurance readiness.',
          'Mandatory Tax & Entity Records: Registered company/firm proof (CIN/LLPIN/Partnership), active GSTIN, and Company PAN.',
          'Fleet & Handling: Loading/unloading manpower, material handling equipment, and heavy/medium commercial transport tie-ups.',
        ],
      },
      {
        heading: '3. How C&F Commercial Terms Are Governed',
        paragraphs: [
          'C&F handling fee structures, consignment norms, and bank guarantee or security deposit requirements vary significantly by state throughput, SKU volume, and warehouse footprint.',
          'Consequently, no fixed fee schedule or flat return rate is published online. Final terms are negotiated and executed solely via a formal written C&F Agreement following physical warehouse inspection.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can a long-term leased warehouse qualify for C&F Agency evaluation?',
        answer:
          'Yes. Both self-owned and registered long-term leased RCC covered warehouses are considered, provided valid lease documents are uploaded and the facility passes physical audit.',
      },
      {
        question: 'Is GST registration mandatory before submitting a C&F proposal?',
        answer:
          'Yes. Valid GSTIN, Company PAN, and formal business registration proof are mandatory for C&F Agency screening due to primary invoicing requirements.',
      },
    ],
    ctaLabel: 'Submit C&F Agency Proposal',
    ctaRoute: '/opportunities/cf-agency',
    relatedSlugs: [
      'independence-fmcg-super-stockist-business-model',
      'fmcg-distribution-investment-infrastructure-checklist',
      'documents-required-fmcg-dealership-distributorship-india',
    ],
  },
  {
    slug: 'independence-fmcg-super-stockist-business-model',
    route: '/guides/independence-fmcg-super-stockist-business-model',
    title: 'Super Stockist Business Model in FMCG Distribution Across Indian Clusters',
    seoTitle: 'Independence FMCG Super Stockist Business Model Explained',
    metaDescription:
      'Explore how an Independence FMCG Super Stockist bridges C&F hubs and district distributors across multi-district Indian territories.',
    category: 'Super Stockist Guide',
    readingTime: '6 min read',
    publishedIso: '2026-11-22',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Independence FMCG Super Stockist business model',
    secondaryKeywords: [
      'FMCG super stockist vs distributor India',
      'multi-district super stockist requirements',
      'Independence FMCG super stockist apply',
      'FMCG regional wholesale stockist',
    ],
    excerpt:
      'Understand the strategic middle layer of Pan-India FMCG supply: how Super Stockists manage multi-district buffer inventory and supply appointed distributors.',
    intro:
      'India’s vast district geography makes single-point state dispatch slow for tier-2, tier-3, and semi-urban retailers. The Super Stockist model solves this gap by positioning regional wholesale hubs closer to district clusters—holding buffer inventory across categories and supplying multiple appointed Distributors rapidly.',
    sections: [
      {
        heading: '1. Where Super Stockists Sit in the 4-Tier Network',
        paragraphs: [
          'In the four-tier architecture (C&F Agency → Super Stockist → Distributor → Dealer/Retailer), the Super Stockist serves as a multi-district wholesale anchor. Instead of servicing individual kirana counters, a Super Stockist focuses on high-volume secondary replenishment to district distributors.',
        ],
        bullets: [
          'Upstream Link: Receives consolidated stock from State C&F Agencies or central hubs.',
          'Downstream Link: Supplies appointed district Distributors and approved wholesale accounts.',
          'Inventory Role: Maintains multi-category safety stock across fast-moving staples and beverages.',
        ],
      },
      {
        heading: '2. Who Should Consider the Super Stockist Tier',
        paragraphs: [
          'This tier fits established wholesale traders, regional FMCG houses, and sub-distribution businesses that already understand credit discipline, inter-district freight, and high-turnover inventory management.',
        ],
        bullets: [
          'Godown Readiness: 1,500 – 4,000+ sq. ft. (indicative) clean, pest-controlled FMCG godown.',
          'Fleet Capability: Goods carrier vehicles capable of scheduled inter-district dispatch.',
          'Compliance & Systems: Computerized billing, active GSTIN, PAN, and FSSAI licensing.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the practical difference between a Super Stockist and a Distributor?',
        answer:
          'A Distributor executes last-mile retail beats to kirana stores and local shops within a town or district, whereas a Super Stockist supplies bulk orders to multiple Distributors across a multi-district zone.',
      },
      {
        question: 'How is cluster coverage decided for a Super Stockist?',
        answer:
          'Assigned district clusters and operational boundaries are reviewed by regional administrators and confirmed exclusively in the signed Super Stockist Agreement.',
      },
    ],
    ctaLabel: 'Apply as Super Stockist',
    ctaRoute: '/opportunities/super-stockist',
    relatedSlugs: [
      'independence-fmcg-distributorship-requirements-process',
      'independence-fmcg-cf-agency-eligibility-warehouse',
      'independence-fmcg-franchise-vs-dealership-vs-distributorship',
    ],
  },
  {
    slug: 'independence-fmcg-franchise-vs-dealership-vs-distributorship',
    route: '/guides/independence-fmcg-franchise-vs-dealership-vs-distributorship',
    title: 'Independence FMCG Franchise vs Dealership vs Distributorship: Which Model Fits You?',
    seoTitle: 'Independence FMCG Franchise vs Dealership vs Distributorship',
    metaDescription:
      'Compare FMCG Franchise, Dealership, Distributorship, Super Stockist, and C&F models in India—premises, transport, target buyers, and capital scope.',
    category: 'Channel Comparison',
    readingTime: '7 min read',
    publishedIso: '2026-11-25',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Independence FMCG franchise vs dealership vs distributorship',
    secondaryKeywords: [
      'Independence FMCG franchise India',
      'difference between FMCG dealer and distributor',
      'which FMCG partnership model to choose',
      'FMCG business opportunity comparison India',
    ],
    excerpt:
      'Clarifying common industry terminology: how retail "franchise" searches compare with structured FMCG Dealership, Distributorship, Super Stockist, and C&F channels.',
    intro:
      'Many Indian entrepreneurs searching online use terms like "Independence FMCG Franchise", "Dealership", and "Distributorship" interchangeably. Understanding the operational differences between these four structured channel roles prevents misaligned applications and helps match your actual shop, godown, or fleet assets to the right opportunity.',
    sections: [
      {
        heading: '1. Retail "Franchise" Inquiries vs Structured Dealership',
        paragraphs: [
          'In packaged grocery and consumer staples, storefront retail partnerships are commonly structured as a Dealership rather than a restaurant-style standardized franchise. A Dealership allows commercial shop owners to showcase and sell high-demand staples, oils, pulses, snacks, and beverages to neighbourhood shoppers and local trade buyers.',
        ],
      },
      {
        heading: '2. Side-by-Side Comparison Across All 4 Channel Tiers',
        paragraphs: [
          'Choosing the right tier depends primarily on whether your strength lies in storefront retail, local kirana beat delivery, regional wholesale warehousing, or state-scale C&F logistics.',
        ],
        bullets: [
          'FMCG Dealership: Customer-facing commercial shop + 200–500 sq. ft. indicative back storage; focuses on local shoppers and neighbourhood counters.',
          'FMCG Distributorship: 500–1,500 sq. ft. indicative godown + delivery van/tempo; focuses on weekly beat coverage across kirana stores in a town or district.',
          'Super Stockist: 1,500–4,000+ sq. ft. indicative godown + inter-district goods carriers; supplies multiple district distributors across regional clusters.',
          'C&F Agency: 3,000–10,000+ sq. ft. indicative RCC dock warehouse + ERP billing + heavy fleet; anchors state-level inward stock and primary dispatch.',
        ],
      },
      {
        heading: '3. Matching Your Infrastructure Before Applying',
        paragraphs: [
          'Applying for a tier far above your current warehouse or working capital readiness—or applying simultaneously across multiple conflicting tiers—can slow down screening. Review our Investment & Commercial Norms matrix before choosing your primary category.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does Independence FMCG Partners offer a standalone retail store franchise?',
        answer:
          'Storefront and neighbourhood trade applications on this portal are processed under the structured FMCG Dealership track, alongside Distributorship, Super Stockist, and C&F Agency channels.',
      },
      {
        question: 'Can a Dealer upgrade to a Distributorship later?',
        answer:
          'Channel upgrades depend on territory availability, verified warehouse/fleet expansion, and formal review by management.',
      },
    ],
    ctaLabel: 'Compare Full Investment & Tier Matrix',
    ctaRoute: '/investment',
    relatedSlugs: [
      'independence-fmcg-dealership-apply-online-india',
      'independence-fmcg-distributorship-requirements-process',
      'fmcg-distribution-investment-infrastructure-checklist',
    ],
  },
  {
    slug: 'independence-fmcg-product-portfolio-overview',
    route: '/guides/independence-fmcg-product-portfolio-overview',
    title: 'Independence FMCG Product Portfolio Overview: Staples, Oils, Spices & Beverages',
    seoTitle: 'Independence FMCG Product Portfolio & Categories Overview',
    metaDescription:
      'Explore the 9 FMCG product categories featured in the Independence portfolio: flours, edible oils, basmati rice, pulses, sugar, salt, spices, dairy, and beverages.',
    category: 'Product Portfolio',
    readingTime: '5 min read',
    publishedIso: '2026-11-28',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Independence FMCG products list India',
    secondaryKeywords: [
      'Independence atta edible oil rice pulses',
      'Independence FMCG categories',
      'FMCG staples portfolio for distributors',
      'Independence packaged food and beverages',
    ],
    excerpt:
      'An organized tour of the 9 core consumer food & beverage categories structured for retail shelves, neighbourhood kiranas, and regional wholesale supply.',
    intro:
      'Sustainable FMCG distribution depends on repeat household consumption. Rather than relying solely on seasonal impulse items, the product assortment showcased on this portal focuses on everyday Indian kitchen staples, cooking oils, packaged pulses, spices, dairy essentials, snacks, and hydration/beverage lines.',
    sections: [
      {
        heading: '1. Daily Kitchen Staples & Flours (Atta, Rawa, Besan, Rice)',
        paragraphs: [
          'Core pantry demand drives steady daily footfall at kirana and retail counters. Key SKUs include Whole Wheat Chakki Fresh Atta (5 kg & 10 kg), Rawa Suji & 100% Chana Dal Besan (500 g & 1 kg), and Basmati as well as regional rice varieties ranging from 1 kg retail pouches up to 30 kg bulk sacks.',
        ],
      },
      {
        heading: '2. Edible Oils, Pulses, Sugar, Salt & Spices',
        paragraphs: [
          'Cooking essentials represent high-velocity repeat purchases across urban and rural India:',
        ],
        bullets: [
          'Edible Oils: Kachi Ghani Mustard Oil, Refined Soyabean Oil, Refined Sunflower Oil, and Groundnut Oil in 1 L pouches and 5 L jars.',
          'Pulses, Sugar & Salt: Unpolished Toor, Chana, Kabuli Chana & Moong Dal alongside Sulphur-free Crystal Sugar and Free Flow Iodised Salt.',
          'Spices & Masala: Everyday Indian culinary spices formulated under standardized food-safety and hygienic packaging norms.',
        ],
      },
      {
        heading: '3. Beverages, Packaged Water, Snacks & Convenience Foods',
        paragraphs: [
          'Rounding out the portfolio are Independence Packaged Drinking Water, refreshing beverage lines (including Campa assortments), packaged snacks and namkeen, UHT dairy products, and ready-to-eat culinary packs—giving distributors balanced basket economics across both staples and high-turn impulse goods.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are all products supplied across every Indian state immediately?',
        answer:
          'SKU assortment availability in a specific district depends on regional warehouse coverage, cold/ambient storage readiness, and active territory supply routes.',
      },
      {
        question: 'Where can partners inspect pack sizes and category details?',
        answer:
          'Visit our interactive Products Catalogue to filter across all 9 categories and inspect pack sizes and specification sheets.',
      },
    ],
    ctaLabel: 'Browse Full Product Catalogue',
    ctaRoute: '/products',
    relatedSlugs: [
      'independence-fmcg-dealership-apply-online-india',
      'independence-fmcg-distributorship-requirements-process',
      'fmcg-distribution-investment-infrastructure-checklist',
    ],
  },
  {
    slug: 'fmcg-distribution-investment-infrastructure-checklist',
    route: '/guides/fmcg-distribution-investment-infrastructure-checklist',
    title: 'Investment & Infrastructure Checklist for Starting an FMCG Distribution Business',
    seoTitle: 'Investment & Infrastructure Checklist for FMCG Distribution',
    metaDescription:
      'Plan working capital, godown storage, delivery vehicles, and statutory licenses before applying for an FMCG Dealership, Distributorship, or Super Stockist role.',
    category: 'Investment Planning',
    readingTime: '6 min read',
    publishedIso: '2026-12-01',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'FMCG distribution investment checklist India',
    secondaryKeywords: [
      'Independence FMCG investment requirements',
      'FMCG warehouse size requirements India',
      'working capital planning FMCG distributor',
      'FMCG business statutory licenses India',
    ],
    excerpt:
      'How to evaluate working capital components, storage size, transport readiness, and FSSAI/GST overhead objectively before committing to an FMCG territory.',
    intro:
      'Prospective FMCG partners often ask for a single flat investment figure—but responsible distribution planning separates fixed infrastructure readiness from variable working capital. City tier, local real-estate costs, beat density, and active SKU count all influence real capital requirements.',
    sections: [
      {
        heading: '1. Four Pillars of FMCG Capital Planning',
        paragraphs: [
          'Rather than relying on unverified online rumours, break your readiness assessment into four practical cost heads:',
        ],
        bullets: [
          'Premises & Storage Setup: Shop rent/deposit or dry godown racking, pest-control protocols, and basic ventilation.',
          'Opening Inventory & Working Capital: Initial SKU assortment aligned to expected 15–30 day cycle demand plus receivables buffer.',
          'Delivery & Handling Logistics: Two-wheeler, e-rickshaw, tempo, or commercial fleet fuel and manpower.',
          'Statutory & Billing Readiness: GST compliance, FSSAI food license, local trade registration, and computerized invoicing.',
        ],
      },
      {
        heading: '2. Why Indicative Norms Are Confirmed Only Post-Review',
        paragraphs: [
          'An urban metro district with 800 active kirana counters demands very different inventory buffering than a smaller semi-urban taluka. For this reason, our portal presents indicative infrastructure ranges and confirms exact deposit norms, consignment rules, and opening stock values solely in writing after territory evaluation.',
        ],
      },
      {
        heading: '3. Safeguard Your Capital Against Unauthorized Claims',
        paragraphs: [
          'Legitimate commercial partnerships never promise guaranteed fixed monthly profits regardless of sales volume, nor do they demand cash payments to personal accounts prior to verification. Always insist on formal written agreements and verify status through the portal tracker.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I verify exact security deposit amounts before submitting an application?',
        answer:
          'Security deposit norms and opening stock requirements vary by opportunity tier and assigned territory scale, and are communicated formally in writing only after initial evaluation and management review.',
      },
      {
        question: 'Where can I compare storage and fleet expectations across all 4 models?',
        answer:
          'Visit our Investment & Commercial Terms page to compare Dealership, Distributorship, Super Stockist, and C&F Agency benchmarks side by side.',
      },
    ],
    ctaLabel: 'Compare Tier Requirements',
    ctaRoute: '/investment',
    relatedSlugs: [
      'independence-fmcg-franchise-vs-dealership-vs-distributorship',
      'documents-required-fmcg-dealership-distributorship-india',
      'independence-fmcg-distributorship-requirements-process',
    ],
  },
  {
    slug: 'documents-required-fmcg-dealership-distributorship-india',
    route: '/guides/documents-required-fmcg-dealership-distributorship-india',
    title: 'Documents Required for FMCG Dealership, Distributorship & C&F Onboarding',
    seoTitle: 'Documents Required for FMCG Dealership & Distributorship',
    metaDescription:
      'Checklist of KYC, PAN, GST, FSSAI, business registration, and shop/godown ownership or lease documents needed for FMCG partner onboarding in India.',
    category: 'KYC & Documentation',
    readingTime: '5 min read',
    publishedIso: '2026-12-03',
    modifiedIso: '2026-12-10',
    primaryKeyword: 'Documents required for FMCG dealership distributorship',
    secondaryKeywords: [
      'FMCG distributor KYC documents India',
      'C&F agency documentation checklist',
      'GST FSSAI requirement for FMCG dealer',
      'warehouse lease document FMCG onboarding',
    ],
    excerpt:
      'Avoid "Documents Pending" hold-ups during verification by preparing legible, verified KYC, tax, entity, and property documents in advance.',
    intro:
      'Incomplete or blurry document scans are the most common reason partner applications pause at the "Documents Pending" stage. Organizing your personal KYC, entity registrations, tax numbers, and shop or godown records before opening the form ensures smooth progression across our 9-stage onboarding workflow.',
    sections: [
      {
        heading: '1. Core Personal & Entity KYC Records',
        paragraphs: [
          'Every channel tier begins with verifying the identity and tax standing of the applicant or authorized corporate signatory:',
        ],
        bullets: [
          'Identity Proof: Aadhaar Card, Voter ID, or Passport of proprietor / authorized signatory.',
          'Address Proof: Current utility bill, Aadhaar, or registered address verification.',
          'PAN Card: Individual PAN for sole proprietors, or Company/Firm PAN for partnerships/LLPs/private limited entities.',
          'Business Registration Proof: GST Certificate (mandatory for C&F/Super Stockists; where applicable for Dealers/Distributors), Partnership Deed, or Certificate of Incorporation.',
        ],
      },
      {
        heading: '2. Premises, Shop & Warehouse Documentation',
        paragraphs: [
          'Food and beverage storage locations must be legally occupied and inspectable:',
        ],
        bullets: [
          'Self-Owned Premises: Property tax receipt, sale deed, or municipal ownership document.',
          'Rented / Leased Premises: Valid, legible rent or long-term lease agreement showing sq. ft. area and address matching your application.',
          'C&F / Super Stockist Extras: Floor/storage capacity details, loading bay readiness, and fleet capability summary.',
        ],
      },
      {
        heading: '3. File Format & Privacy Security Tips',
        paragraphs: [
          'Upload crisp, uncropped PDF, JPG, PNG, or WEBP files under 5 MB per document. Never email sensitive KYC files to unverified third-party WhatsApp numbers; submit files directly inside the encrypted application portal where documents remain restricted to authorized verification reviewers.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What file formats and sizes are accepted on the portal?',
        answer:
          'The online form accepts verified PDF, JPG, PNG, and WEBP scans up to 5 MB per document slot.',
      },
      {
        question: 'What happens if a document is unclear or missing?',
        answer:
          'Reviewers can mark your file as "Documents Pending" with specific remarks visible when you verify your Reference ID and mobile number in the Application Tracking Portal.',
      },
    ],
    ctaLabel: 'View 9-Stage Verification Process',
    ctaRoute: '/process',
    relatedSlugs: [
      'independence-fmcg-dealership-apply-online-india',
      'independence-fmcg-cf-agency-eligibility-warehouse',
      'fmcg-distribution-investment-infrastructure-checklist',
    ],
  },
];

export function getGuideByRoute(route: string): GuideArticle | undefined {
  return GUIDE_ARTICLES.find((g) => g.route === route);
}

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDE_ARTICLES.find((g) => g.slug === slug);
}

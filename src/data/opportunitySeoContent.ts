import type { OpportunityCategory } from '../types';
import type { AppRoute } from '../components/Header';

export interface OpportunityFaqItem {
  question: string;
  answer: string;
}

export interface OpportunityStepItem {
  title: string;
  detail: string;
}

export interface InternalOpportunityLink {
  route: AppRoute;
  label: string;
  summary: string;
}

export interface OpportunitySeoContent {
  eyebrow: string;
  h1: string;
  heroIntro: string;
  businessModelHeading: string;
  businessModelParagraphs: string[];
  rolesHeading: string;
  rolesAndResponsibilities: string[];
  eligibilityNote: string;
  infrastructureNote: string;
  processHeading: string;
  processSteps: OpportunityStepItem[];
  documentGuidance: string;
  faqs: OpportunityFaqItem[];
  ctaHeading: string;
  ctaDescription: string;
  ctaButtonText: string;
  relatedLinks: InternalOpportunityLink[];
}

export const OPPORTUNITY_SEO_CONTENT: Record<OpportunityCategory, OpportunitySeoContent> = {
  dealership: {
    eyebrow: 'FMCG BUSINESS OPPORTUNITIES IN INDIA · RETAIL & TRADE CHANNEL',
    h1: 'Independence FMCG Dealership Opportunity in India',
    heroIntro:
      'Build a steady local presence with an Independence FMCG Dealership serving everyday household demand across neighbourhood markets, grocery clusters, and urban commercial hubs. Submit your online dealership inquiry for structured territory review and formal onboarding evaluation.',
    businessModelHeading: 'Dealership Business Model & Market Role',
    businessModelParagraphs: [
      'Within the Independence FMCG Distribution Network India, an authorized Dealer acts as a direct commercial point for retail shoppers, semi-wholesale buyers, and neighbourhood grocery counters. Dealers focus on fast-moving daily essentials—including chakki atta, edible oils, pulses, rice varieties, spices, sugar, salt, snacks, and packaged beverages.',
      'Unlike multi-district logistics hubs, the Independence FMCG Dealership model is built around high-visibility local market access and consistent shelf availability. Inventory movement, assortment planning, and replenishment cadence are coordinated through assigned regional supply channels based on local consumer demand.',
      'All indicative investment figures, security deposit norms, and commercial terms displayed on this portal remain subject to official territory assessment and written agreement execution. INDEPENDENCE FMCG does not publish fixed profit margins or guaranteed income projections.',
    ],
    rolesHeading: 'Key Roles & Responsibilities of a Dealer',
    rolesAndResponsibilities: [
      'Operate a clean, customer-accessible commercial shop or trade counter in an active local market.',
      'Maintain ready shelf stock across core food staples, edible oils, and fast-moving beverage SKUs.',
      'Handle retail or sub-wholesale billing in compliance with applicable GST and FSSAI food safety standards.',
      'Coordinate timely replenishment orders with the designated regional distributor or super stockist.',
      'Follow hygienic storage, FIFO stock rotation, and batch-date monitoring across all packaged food lines.',
      'Represent the Independence FMCG brand responsibly without making unauthorized sub-appointment claims.',
    ],
    eligibilityNote:
      'Final dealership eligibility is assessed against local market demand, commercial shop readiness, and KYC verification outcomes.',
    infrastructureNote:
      'Exact shop frontage, back-room storage area, and delivery support norms vary by city tier and are confirmed prior to agreement signing.',
    processHeading: 'Step-by-Step Dealership Application Process',
    processSteps: [
      {
        title: 'Online Dealership Registration',
        detail:
          'Complete the online form below with accurate personal, business, and shop location details for your preferred State, District, City, and PIN Code.',
      },
      {
        title: 'Reference ID Generation & Screening',
        detail:
          'Receive a unique Application Reference ID immediately upon submission. The onboarding desk conducts initial screening for completeness.',
      },
      {
        title: 'KYC & Premises Verification',
        detail:
          'Submitted PAN, identity, address, and commercial shop ownership or lease documents undergo administrative verification.',
      },
      {
        title: 'Business & Territory Assessment',
        detail:
          'The commercial team checks territory availability in your target PIN code to avoid channel overlap and evaluates trade preparedness.',
      },
      {
        title: 'Management Review & Formal Approval',
        detail:
          'Only applications cleared during management review receive formal approval and official commercial terms in writing.',
      },
      {
        title: 'Agreement Execution & Opening Stock',
        detail:
          'Upon signing the dealership agreement and completing confirmed onboarding formalities, initial SKU assortment dispatch is scheduled.',
      },
    ],
    documentGuidance:
      'Upload clear PDF, JPG, PNG, or WEBP scans (up to 5 MB per document). Uploaded files remain private and are reviewed exclusively by authorized administrators.',
    faqs: [
      {
        question: 'Who can apply for an Independence FMCG Dealership in India?',
        answer:
          'Indian citizens, sole proprietors, partnership firms, and registered companies with access to a suitable commercial shop and working capital readiness may apply. Final selection is subject to KYC verification and territory evaluation.',
      },
      {
        question: 'Are dealership fees, security deposits, or profit margins fixed upfront?',
        answer:
          'No. Any investment or deposit parameters shown on the website are indicative placeholders configurable by administration. Exact commercial terms, initial stock value, and deposit conditions are confirmed strictly in writing after formal evaluation.',
      },
      {
        question: 'Does submitting the online dealership application guarantee appointment?',
        answer:
          'No. Submitting an application starts the structured evaluation workflow. Approval depends on PIN code territory availability, document verification, business assessment, and management review.',
      },
      {
        question: 'Is GST registration mandatory at the time of dealership application?',
        answer:
          'PAN, identity proof, and address proof are essential for KYC. GST registration is collected where applicable under Indian tax thresholds and is verified prior to formal commercial billing setup.',
      },
      {
        question: 'How do I check the status of my submitted dealership application?',
        answer:
          'Use the Application Tracking Portal with your unique Application Reference ID (for example, IND-DLR-...) and registered 10-digit mobile number to check stage updates or pending document notices.',
      },
    ],
    ctaHeading: 'Ready to Apply for an Independence FMCG Dealership?',
    ctaDescription:
      'Review your KYC and shop documents below, select your target Indian PIN code, and generate your official Application Reference ID online.',
    ctaButtonText: 'Complete Dealership Application Below',
    relatedLinks: [
      {
        route: '/opportunities/distributorship',
        label: 'Independence FMCG Distributorship',
        summary: 'District or town-level primary distribution supplying retail kirana beats.',
      },
      {
        route: '/opportunities/super-stockist',
        label: 'Independence FMCG Super Stockist',
        summary: 'Regional multi-district inventory hub supplying appointed distributors.',
      },
      {
        route: '/opportunities/cf-agency',
        label: 'Independence FMCG C&F Agency',
        summary: 'State-scale warehousing, bulk consignment receipt, and primary dispatch hub.',
      },
    ],
  },

  distributorship: {
    eyebrow: 'FMCG BUSINESS OPPORTUNITIES IN INDIA · DISTRICT BEAT DISTRIBUTION',
    h1: 'Independence FMCG Distributorship Opportunity Across India',
    heroIntro:
      'Partner in expanding retail reach across India’s kirana stores, mini-marts, and local grocery outlets with an Independence FMCG Distributorship. Designed for active trade operators ready to manage scheduled retail beat coverage and dependable last-mile supply.',
    businessModelHeading: 'Distributorship Business Model & Retail Coverage Role',
    businessModelParagraphs: [
      'An Independence FMCG Distributorship serves as the frontline wholesale engine within the Independence FMCG Distribution Network India. Appointed distributors procure stock from designated Super Stockists or C&F hubs and execute regular beat-wise sales and delivery across assigned town, city, or district territories.',
      'Because household staples—such as atta, cooking oils, basmati rice, pulses, spices, snacks, and beverages—require frequent retail replenishment, distributor performance relies on disciplined outlet coverage, timely order fulfillment, and clean local warehousing.',
      'Every territory allocation and commercial norm remains subject to formal evaluation. Applicants should treat displayed resource figures as indicative estimates until confirmed officially in writing by management.',
    ],
    rolesHeading: 'Core Roles & Responsibilities of a Distributor',
    rolesAndResponsibilities: [
      'Service kirana stores, provision outlets, and local supermarkets on fixed weekly or bi-weekly beat routes.',
      'Maintain balanced inventory across fast-moving food staples, edible oils, and beverage assortments.',
      'Deploy local delivery transport (tempo, mini-van, or commercial utility vehicle) for timely order dispatch.',
      'Ensure dry, pest-free godown storage with strict batch-date rotation and damage prevention.',
      'Manage retail invoicing, receivables discipline, and applicable GST / FSSAI statutory compliance.',
      'Coordinate local market feedback and secondary sales tracking with regional sales teams.',
    ],
    eligibilityNote:
      'Priority is given to applicants with verifiable FMCG or grocery distribution experience, active retail relationships, and clean trade credentials—subject to official review.',
    infrastructureNote:
      'Godown area (indicatively 500–1,500 sq. ft.) and delivery fleet capacity are evaluated relative to the population density and outlet count of your chosen district.',
    processHeading: 'Step-by-Step Distributorship Onboarding Process',
    processSteps: [
      {
        title: 'Submit Territory & Business Profile',
        detail:
          'Fill in your enterprise name, existing retailer network reach, godown availability, and target district or beat territory in the form below.',
      },
      {
        title: 'Receive Application Reference ID',
        detail:
          'Upon successful submission, save your IND-DST Reference ID and registered mobile number for status tracking.',
      },
      {
        title: 'Initial Screening & KYC Check',
        detail:
          'Onboarding administrators validate identity proof, PAN, GST details (if applicable), and shop/godown proof.',
      },
      {
        title: 'Commercial & Beat Evaluation',
        detail:
          'Reviewers assess your existing retail outlet base, transport readiness, and working capital alignment for the selected market.',
      },
      {
        title: 'Territory Availability Confirmation',
        detail:
          'Territory governance ensures your requested city zone or district does not conflict with existing active distributors.',
      },
      {
        title: 'Management Sign-Off & Launch',
        detail:
          'Approved candidates receive written terms, execute the distributorship agreement, and onboard opening SKU stock.',
      },
    ],
    documentGuidance:
      'Attach clear PDF, JPG, PNG, or WEBP copies (max 5 MB each). Keeping shop/godown lease or ownership records ready helps avoid "Documents Pending" delays.',
    faqs: [
      {
        question: 'How is an Independence FMCG Distributorship different from a Dealership?',
        answer:
          'A Dealership generally focuses on direct retail or counter-based trade at a commercial shop, whereas an Independence FMCG Distributorship focuses on active beat-wise distribution and last-mile delivery across multiple kirana and grocery outlets in a town or district.',
      },
      {
        question: 'Do I need existing kirana retail contacts to apply for Distributorship?',
        answer:
          'Existing grocery or FMCG retail coverage strengthens your application during business evaluation, though new trade entrants with verified infrastructure and local market readiness may also apply for official consideration.',
      },
      {
        question: 'Are distributorship margins, credit policies, or investment amounts guaranteed?',
        answer:
          'No. Displayed investment figures are indicative and configurable. Official margins, payment terms, security deposits, and stock norms are finalized solely in the executed agreement after management approval.',
      },
      {
        question: 'Can I apply for Distributorship in multiple PIN codes or districts?',
        answer:
          'You may specify your preferred distribution territory (target district, city zones, or beat areas) in the application form. Final territory boundaries are determined during official territory assessment.',
      },
      {
        question: 'What happens if my godown or GST certificate is still under process?',
        answer:
          'You can indicate current shop/godown readiness in the form. However, missing mandatory verification documents may move your file to "Documents Pending" until verified records are supplied.',
      },
    ],
    ctaHeading: 'Apply for an Independence FMCG Distributorship',
    ctaDescription:
      'Provide your business, retail reach, and district territory details below to initiate formal distributorship review.',
    ctaButtonText: 'Start Distributorship Form',
    relatedLinks: [
      {
        route: '/opportunities/dealership',
        label: 'Independence FMCG Dealership',
        summary: 'Retail-facing shop or sub-wholesale trade counter in local commercial zones.',
      },
      {
        route: '/opportunities/super-stockist',
        label: 'Independence FMCG Super Stockist',
        summary: 'Multi-district bulk stockist anchoring supply to appointed distributors.',
      },
      {
        route: '/opportunities/cf-agency',
        label: 'Independence FMCG C&F Agency',
        summary: 'Large-scale regional warehousing and primary logistics hub.',
      },
    ],
  },

  cf_agency: {
    eyebrow: 'FMCG BUSINESS OPPORTUNITIES IN INDIA · STATE & ZONAL LOGISTICS HUB',
    h1: 'Independence FMCG C&F Agency (Carrying & Forwarding) Opportunity',
    heroIntro:
      'Anchor high-volume supply chain operations within the Independence FMCG Distribution Network India as a Carrying & Forwarding (C&F) Agency. Built for established logistics and warehousing enterprises equipped with RCC covered godowns, ERP billing desks, and regional freight capabilities.',
    businessModelHeading: 'C&F Agency Business Model & Supply Chain Function',
    businessModelParagraphs: [
      'An Independence FMCG C&F Agency acts as the primary state or zonal logistics backbone bridging production plants and regional market distribution. Rather than conducting direct retail sales, the C&F partner receives bulk inward consignments, stores products under strict food-grade warehousing norms, raises primary dispatch invoices, and supplies appointed Super Stockists and Distributors.',
      'Because C&F operations govern multi-crore inventory flow and state-level replenishment timelines, agencies require structured material handling systems, computerized inventory reconciliation, CCTV and fire safety compliance, and reliable commercial transport tie-ups.',
      'All C&F handling structures, consignment norms, and bank guarantee or security deposit terms are strictly governed by a formal C&F Agreement following physical warehouse inspection and senior management approval.',
    ],
    rolesHeading: 'Primary Roles & Responsibilities of a C&F Agency',
    rolesAndResponsibilities: [
      'Receive bulk factory dispatches, verify batch quantities/documentation, and log inward stock accurately.',
      'Operate a dry, hygienic, RCC-covered food warehouse with palletized storage, pest control, and FIFO discipline.',
      'Execute primary invoicing and dispatch orders for authorized Super Stockists and large Distributors.',
      'Maintain ERP/computerized inventory ledgers, e-Way bills, GST records, and insurance compliance.',
      'Ensure loading/unloading bay efficiency, trained warehouse manpower, and regional fleet coordination.',
      'Submit periodic stock, expiry-aging, and dispatch reconciliation reports to central operations.',
    ],
    eligibilityNote:
      'Applicants must be legally registered business entities holding active GSTIN, company PAN, and demonstrable warehousing/logistics experience.',
    infrastructureNote:
      'Indicative hub capacity (typically 3,000–10,000+ sq. ft. RCC covered warehouse with dock access) is verified through physical audit prior to formal appointment.',
    processHeading: 'Step-by-Step C&F Agency Evaluation Process',
    processSteps: [
      {
        title: 'Submit Entity & Warehouse Capabilities',
        detail:
          'Enter registered company details, GSTIN, warehouse area (sq. ft.), pallet/metric-ton capacity, loading bays, and transport capability.',
      },
      {
        title: 'Reference ID & Compliance Screening',
        detail:
          'Your IND-CFA application enters initial screening to confirm entity registration, PAN, and GST validity.',
      },
      {
        title: 'Corporate & Property KYC Verification',
        detail:
          'Certificate of Incorporation/Partnership Deed, signatory ID, GST certificate, and warehouse lease or ownership documents are verified.',
      },
      {
        title: 'Logistics & Financial Evaluation',
        detail:
          'Operations and finance teams review prior FMCG C&F track record, fleet access, and hub operational readiness.',
      },
      {
        title: 'Zonal Hub Audit & Management Review',
        detail:
          'Territorial demand at State/Zone level and physical warehouse suitability undergo final management sign-off.',
      },
      {
        title: 'C&F Agreement & System Onboarding',
        detail:
          'Only officially approved partners proceed to contract execution, security terms, and billing system integration.',
      },
    ],
    documentGuidance:
      'Mandatory uploads for C&F applications include authorized signatory ID, address proof, Company PAN, GST certificate, incorporation/registration proof, and warehouse ownership or long-term lease agreement.',
    faqs: [
      {
        question: 'What is the core role of an Independence FMCG C&F Agency?',
        answer:
          'A C&F Agency manages bulk stock storage, primary billing, and onward dispatch to Super Stockists and Distributors across an assigned State or regional zone—focusing on warehousing and logistics rather than direct retail selling.',
      },
      {
        question: 'Is GST registration and company registration mandatory for C&F Agency applicants?',
        answer:
          'Yes. Because C&F hubs manage high-volume interstate or intrastate stock movement and primary invoicing, valid GST registration, PAN, and legal business registration documents are mandatory.',
      },
      {
        question: 'Can a leased warehouse be proposed for an Independence FMCG C&F Agency?',
        answer:
          'Yes, both owned and long-term leased RCC covered warehouses are eligible for evaluation, provided you submit valid lease documentation and the facility passes physical safety and dock-access verification.',
      },
      {
        question: 'How are C&F Agency commission rates or handling fees decided?',
        answer:
          'C&F commercial structures, handling fees, and security deposit or bank guarantee requirements are not standardized publicly; they are finalized exclusively in the formal written C&F Agreement after hub evaluation.',
      },
      {
        question: 'How long does C&F Agency evaluation take after online submission?',
        answer:
          'Evaluation timelines depend on document completeness, zonal hub requirements, and physical warehouse inspection schedules. Applicants can monitor live progress using their IND-CFA Reference ID.',
      },
    ],
    ctaHeading: 'Submit Your Independence FMCG C&F Agency Proposal',
    ctaDescription:
      'Share your registered entity credentials, warehouse specifications, and fleet details below to initiate formal C&F hub screening.',
    ctaButtonText: 'Complete C&F Agency Application',
    relatedLinks: [
      {
        route: '/opportunities/super-stockist',
        label: 'Independence FMCG Super Stockist',
        summary: 'Multi-district wholesale supply partner linking C&F hubs with local distributors.',
      },
      {
        route: '/opportunities/distributorship',
        label: 'Independence FMCG Distributorship',
        summary: 'District/city primary distribution serving kirana and modern retail stores.',
      },
      {
        route: '/opportunities/dealership',
        label: 'Independence FMCG Dealership',
        summary: 'Direct retail-facing or sub-wholesale trade dealership opportunity.',
      },
    ],
  },

  super_stockist: {
    eyebrow: 'FMCG BUSINESS OPPORTUNITIES IN INDIA · MULTI-DISTRICT SUPPLY HUB',
    h1: 'Independence FMCG Super Stockist Opportunity for Regional Supply',
    heroIntro:
      'Scale your wholesale operations as an Independence FMCG Super Stockist anchoring inventory availability across multiple districts. Serve appointed Distributors across regional clusters while maintaining disciplined buffer stock, clean godown operations, and timely inter-district dispatch.',
    businessModelHeading: 'Super Stockist Business Model & Regional Network Role',
    businessModelParagraphs: [
      'Within the Independence FMCG Distribution Network India, an Independence FMCG Super Stockist bridges large State C&F warehouses and district-level FMCG Distributors. Super Stockists hold multi-category opening inventory across staples, edible oils, pulses, flours, rice, spices, and beverages so surrounding districts receive rapid, uninterrupted stock replenishment.',
      'This tier is structured for experienced regional wholesalers and trade houses that already manage sub-distributor or wholesale buyer relationships, operate pest-controlled FMCG godowns, and run dedicated goods carrier vehicles for inter-district deliveries.',
      'Territory clusters, opening inventory commitments, and commercial terms are configurable per region and become binding only upon formal Management Review and signed written agreement.',
    ],
    rolesHeading: 'Key Roles & Responsibilities of a Super Stockist',
    rolesAndResponsibilities: [
      'Stock and supply appointed Independence FMCG Distributors across designated district clusters.',
      'Maintain sufficient safety buffer stock across high-velocity staple and beverage SKUs to prevent stock-outs.',
      'Operate a 1,500–4,000+ sq. ft. (indicative) dry, pest-controlled FMCG godown with proper stacking.',
      'Coordinate inter-district goods carrier dispatch and timely order turnaround for regional partners.',
      'Manage computerized billing desks, GST compliance, FSSAI licensing, and transit insurance.',
      'Support regional expansion by onboarding and servicing secondary distribution routes as authorized.',
    ],
    eligibilityNote:
      'Established FMCG wholesale background, active distributor/sub-dealer reach, GST/PAN compliance, and sound working capital readiness are evaluated during screening.',
    infrastructureNote:
      'Godown space, metric-ton storage capacity, and inter-district delivery vehicles are assessed relative to the cluster size assigned.',
    processHeading: 'Step-by-Step Super Stockist Application Process',
    processSteps: [
      {
        title: 'Submit Regional Profile & Infrastructure',
        detail:
          'Provide company name, PAN, GSTIN, godown area, storage capacity, transport facilities, and existing distributor/retailer reach below.',
      },
      {
        title: 'Reference ID & Screening',
        detail:
          'An IND-SSK Application Reference ID is issued immediately, and the onboarding team verifies submission completeness.',
      },
      {
        title: 'KYC & Godown Document Verification',
        detail:
          'Identity, PAN, GST details, business registration, and godown ownership or lease records are examined.',
      },
      {
        title: 'Wholesale & Network Evaluation',
        detail:
          'Commercial reviewers assess your FMCG wholesale history, active sub-dealer reach, and fleet capacity.',
      },
      {
        title: 'Regional Cluster & Management Review',
        detail:
          'Multi-district territory availability is checked for non-overlap before final senior management review.',
      },
      {
        title: 'Agreement Execution & Buffer Stocking',
        detail:
          'Approved Super Stockists execute formal regional agreements and schedule multi-category opening inventory dispatch.',
      },
    ],
    documentGuidance:
      'Prepare PDF, JPG, PNG, or WEBP scans (up to 5 MB each) of your identity/address proof, PAN card, GST registration, godown ownership/lease document, and business documents.',
    faqs: [
      {
        question: 'What is the difference between a Super Stockist and a Distributor?',
        answer:
          'A Distributor delivers directly to local kirana stores and retail outlets within a town or district, whereas an Independence FMCG Super Stockist supplies bulk inventory to multiple appointed Distributors across a multi-district regional cluster.',
      },
      {
        question: 'Who is best suited for an Independence FMCG Super Stockist appointment?',
        answer:
          'Existing FMCG wholesalers, regional stockists, or trade enterprises with a clean godown facility, inter-district goods transport, valid GST/PAN, and an established wholesale or sub-distributor network.',
      },
      {
        question: 'Are Super Stockist territory boundaries exclusive and permanent?',
        answer:
          'Territory clusters and operational terms are defined strictly in the formal written Super Stockist Agreement upon approval, subject to performance and compliance norms.',
      },
      {
        question: 'Does the portal guarantee specific ROI or monthly turnover for Super Stockists?',
        answer:
          'No. INDEPENDENCE FMCG never promises guaranteed income, turnover, or fixed margins prior to formal evaluation and written contract execution.',
      },
      {
        question: 'Can I update or track missing documents after submitting my application?',
        answer:
          'Yes. Use the Application Tracking Portal with your IND-SSK Reference ID and registered mobile number to view current stage status, pending document requests, and official remarks.',
      },
    ],
    ctaHeading: 'Apply to Become an Independence FMCG Super Stockist',
    ctaDescription:
      'Complete your regional wholesale profile, godown capacity, and KYC uploads below to start official territory evaluation.',
    ctaButtonText: 'Submit Super Stockist Application',
    relatedLinks: [
      {
        route: '/opportunities/cf-agency',
        label: 'Independence FMCG C&F Agency',
        summary: 'State-level warehousing hub managing primary stock receipt and dispatch.',
      },
      {
        route: '/opportunities/distributorship',
        label: 'Independence FMCG Distributorship',
        summary: 'District beat-level distribution serving kirana and retail counters.',
      },
      {
        route: '/opportunities/dealership',
        label: 'Independence FMCG Dealership',
        summary: 'Direct retail shop or sub-wholesale trade dealership in local markets.',
      },
    ],
  },
};

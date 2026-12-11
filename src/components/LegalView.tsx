import React from 'react';
import { ArrowRight, FileCheck, Lock, ShieldAlert } from 'lucide-react';
import { DEFAULT_WEBSITE_SETTINGS, resolveConfiguredContactField } from '../data/seedData';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { WebsiteSettings } from '../types';

export type LegalDocType = 'privacy' | 'terms' | 'disclaimer';

interface LegalViewProps {
  docType: LegalDocType;
  settings: WebsiteSettings;
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const LegalView: React.FC<LegalViewProps> = ({ docType, settings, onNavigate }) => {
  const contactEmail = resolveConfiguredContactField(
    settings.contactEmail,
    DEFAULT_WEBSITE_SETTINGS.contactEmail || ''
  );
  const contactPhone = resolveConfiguredContactField(
    settings.contactPhone,
    DEFAULT_WEBSITE_SETTINGS.contactPhone || ''
  );
  const officeAddress = resolveConfiguredContactField(
    settings.officeAddress,
    DEFAULT_WEBSITE_SETTINGS.officeAddress || ''
  );

  const metaByType = {
    privacy: {
      crumb: 'Privacy Policy',
      eyebrow: 'DATA PROTECTION & KYC PRIVACY',
      title: 'Privacy Policy & Applicant KYC Data Protection',
      subtitle:
        'How Independence FMCG Partners collects, validates, stores, and restricts applicant information and KYC documents.',
      icon: Lock,
    },
    terms: {
      crumb: 'Terms & Conditions',
      eyebrow: 'PORTAL GOVERNANCE & COMMERCIAL RULES',
      title: 'Terms and Conditions for Portal Use & Partner Applications',
      subtitle:
        'Conditions governing access to this portal, online partner applications, territory screening, and written commercial agreements.',
      icon: FileCheck,
    },
    disclaimer: {
      crumb: 'Legal Disclaimer',
      eyebrow: 'BRAND, TRADEMARK & NON-AFFILIATION NOTICE',
      title: 'Brand, Trademark & Commercial Transparency Disclaimer',
      subtitle:
        'Transparent platform identity disclosure, third-party trademark clarification, and applicant anti-fraud safeguards.',
      icon: ShieldAlert,
    },
  }[docType];

  const Icon = metaByType.icon;

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1060px] mx-auto px-4 sm:px-6 space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-300 flex items-center gap-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-white hover:underline"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300 font-medium">{metaByType.crumb}</span>
          </nav>

          <p className="text-xs font-semibold tracking-wider text-amber-300 inline-flex items-center gap-1.5">
            <Icon className="w-3.5 h-3.5" />
            <span>{metaByType.eyebrow}</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">{metaByType.title}</h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            {metaByType.subtitle}
          </p>
        </div>
      </div>

      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          {docType === 'privacy' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  1. Information Collected Through This Portal
                </h2>
                <p>
                  When you submit a Dealership, Distributorship, Super Stockist, C&amp;F Agency, or
                  Business Enquiry form on <strong>independencefmcgpartners.in</strong>, we collect
                  the contact, business, territory, and KYC documentation you voluntarily provide
                  (such as name, mobile number, email address, state/district/PIN code, PAN, GSTIN,
                  and property or godown records).
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  2. Purpose &amp; Restricted Access to KYC Documents
                </h2>
                <p>
                  Submitted applicant records and uploaded files are used solely to evaluate channel
                  partner eligibility, verify territory availability, prevent duplicate territory
                  submissions, and communicate onboarding stage updates through the Application
                  Tracking Portal. Uploaded KYC documents are stored in private access-controlled
                  storage and are never publicly indexed or published.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  3. Tracking Verification &amp; Data Protection
                </h2>
                <p>
                  Access to application status requires both your unique Application Reference ID
                  and verification of your registered mobile number. We do not sell, rent, or trade
                  applicant contact or KYC records to third-party marketing lists.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  4. Privacy Requests &amp; Contact
                </h2>
                <p>
                  To request clarification, correction, or deletion of submitted enquiry or
                  application records, write to{' '}
                  <a href={`mailto:${contactEmail}`} className="text-[#0F2447] font-semibold underline">
                    {contactEmail}
                  </a>{' '}
                  or call <span className="font-mono-tabular font-semibold">{contactPhone}</span>.
                </p>
              </section>
            </>
          )}

          {docType === 'terms' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  1. Scope of Portal &amp; No Guarantee of Appointment
                </h2>
                <p>
                  This portal facilitates preliminary online partner applications and business
                  enquiries across Dealership, Distributorship, Super Stockist, and C&amp;F Agency
                  categories in India. Submitting an online form or receiving an Application
                  Reference ID initiates evaluation only and does not constitute a binding offer,
                  franchise grant, or territory reservation.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  2. Accuracy of Applicant Information
                </h2>
                <p>
                  Applicants are responsible for submitting truthful identity, PAN, GSTIN, business
                  registration, and premises/warehouse records. Misrepresentation, forged files, or
                  duplicate overlapping filings may result in application rejection.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  3. Indicative Commercial Information &amp; Written Agreements
                </h2>
                <p>
                  All warehouse sizes, fleet descriptions, working capital ranges, and security
                  deposit notes displayed on this website are indicative educational benchmarks.
                  Binding commercial terms, territory boundaries, stock commitments, and handling
                  norms take effect exclusively upon execution of a formal written agreement.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  4. Governing Contact &amp; Jurisdiction
                </h2>
                <p>
                  Disputes or portal usage questions are subject to applicable Indian commercial laws.
                  Portal correspondence address: {officeAddress}
                </p>
              </section>
            </>
          )}

          {docType === 'disclaimer' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  1. Independent Platform Identity &amp; Non-Affiliation Notice
                </h2>
                <p>
                  <strong>Independence FMCG Partners</strong> (accessible at{' '}
                  <strong>independencefmcgpartners.in</strong>) operates as an independent private
                  B2B FMCG partnership facilitation and application information platform. Unless
                  explicitly authorized in writing, this website is not an official corporate domain
                  of Reliance Industries Limited or Reliance Consumer Products Limited (RCPL).
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  2. Third-Party Trademarks &amp; Product References
                </h2>
                <p>
                  All brand names, product labels, slogans, and packaging imagery shown for portfolio
                  identification remain the trademarks and intellectual property of their respective
                  registered owners. References are provided strictly for descriptive B2B category
                  identification.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  3. No Guaranteed Margins, Earnings, or Approval
                </h2>
                <p>
                  Nothing on this website promises fixed monthly income, guaranteed ROI, or
                  automatic territory allotment. Commercial feasibility varies by local market
                  demand, city tier, operating costs, and compliance verification.
                </p>
              </section>
              <section className="space-y-2 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-950">
                <h2 className="font-display text-base font-bold">
                  4. Applicant Payment &amp; Anti-Fraud Advisory
                </h2>
                <p className="text-xs sm:text-sm">
                  Applicants should never remit registration charges, processing fees, or security
                  deposits to unverified personal bank accounts or unknown UPI handles. Always verify
                  application stages via the Tracking Portal and finalize commercial transactions only
                  under duly executed written agreements.
                </p>
              </section>
            </>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacy-policy');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                Privacy Policy
              </a>
              <a
                href="/terms-and-conditions"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/terms-and-conditions');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                Terms &amp; Conditions
              </a>
              <a
                href="/disclaimer"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/disclaimer');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                Legal Disclaimer
              </a>
              <a
                href="/process"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/process');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                9-Stage Onboarding
              </a>
              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/guides');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                Partner Guides
              </a>
              <a
                href="/locations"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/locations');
                }}
                className="text-[#0F2447] hover:text-[#EA580C] underline-offset-2 hover:underline"
              >
                Pan-India Coverage
              </a>
            </div>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2447] hover:text-[#EA580C]"
            >
              <span>Contact Support Desk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

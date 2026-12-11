import React from 'react';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import { APPLICATION_WORKFLOW_STEPS } from '../types';

interface ProcessViewProps {
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

const STEP_DESCRIPTIONS: Record<string, string> = {
  'Application Submitted':
    'Applicant submits online form with territory selection and KYC/property documents. A unique Reference ID is generated immediately.',
  'Initial Screening':
    'Onboarding desk verifies application completeness, category alignment, and basic eligibility.',
  'Under Verification':
    'Identity, PAN, GST (if applicable), and business registration records undergo verification.',
  'Documents Pending':
    'If any mandatory KYC, property, or warehouse document is missing or unclear, applicants are notified with specific pending items.',
  'Business Evaluation':
    'Commercial team assesses FMCG experience, existing retail coverage, logistics readiness, and financial preparedness.',
  'Territory Availability Check':
    'Territory administration confirms open status for the selected State, District, City, and PIN Code without partner overlap.',
  'Management Review':
    'Senior leadership conducts final commercial and compliance sign-off.',
  Approved:
    'Formal approval issued. Authorized team initiates agreement execution and initial stock onboarding.',
  Rejected:
    'Application could not be approved at this cycle due to territory saturation, eligibility gaps, or verification outcomes.',
};

export const ProcessView: React.FC<ProcessViewProps> = ({ onNavigate }) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-300 mb-3 flex items-center gap-2">
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-white hover:underline">
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300 font-medium">9-Stage Onboarding Process</span>
          </nav>
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
            TRANSPARENT ONBOARDING WORKFLOW
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3 text-balance">
            FMCG Dealership Application &amp; 9-Stage Partner Onboarding Process
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
            Every Dealership, C&amp;F Agency, Super Stockist, and Distributorship application follows
            a structured 9-stage evaluation workflow trackable online with your Reference ID.
          </p>
        </div>
      </div>

      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <ol className="space-y-3.5">
          {APPLICATION_WORKFLOW_STEPS.map((step, index) => (
            <li
              key={step}
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 bg-white border border-slate-200 rounded-xl shadow-xs"
            >
              <div className="font-mono-tabular text-sm font-bold text-white bg-[#0F2447] w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                {String(index + 1).padStart(2, '0')}
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#0F2447]">{step}</h2>
                <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                  {STEP_DESCRIPTIONS[step]}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F2447]">
            Checklist to Avoid Delays During Verification
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Most applications placed in <strong>Documents Pending</strong> can move smoothly when
            PAN, address proof, GST details, and shop or godown lease/ownership papers are clear
            and match your application form. Before starting, review our{' '}
            <a
              href="/guides/independence-fmcg-dealership-apply-online-india"
              onClick={(e) => handleLink(e, '/guides/independence-fmcg-dealership-apply-online-india')}
              className="font-semibold text-[#0B5ED7] hover:underline"
            >
              step-by-step online application guide
            </a>
            , compare{' '}
            <a
              href="/investment"
              onClick={(e) => handleLink(e, '/investment')}
              className="font-semibold text-[#0B5ED7] hover:underline"
            >
              4-tier storage and capital norms
            </a>
            , and confirm your mapped district in{' '}
            <a
              href="/locations"
              onClick={(e) => handleLink(e, '/locations')}
              className="font-semibold text-[#0B5ED7] hover:underline"
            >
              Pan-India territory coverage
            </a>
            . Need clarification? Reach our{' '}
            <a
              href="/contact"
              onClick={(e) => handleLink(e, '/contact')}
              className="font-semibold text-[#0B5ED7] hover:underline"
            >
              business support desk
            </a>
            .
          </p>
        </section>

        <div className="p-6 sm:p-7 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2447]">
              Ready to submit or check an existing application?
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Start a new channel partner application, inspect required documents, or verify live status.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="/guides/documents-required-fmcg-dealership-distributorship-india"
              onClick={(e) =>
                handleLink(e, '/guides/documents-required-fmcg-dealership-distributorship-india')
              }
              className="px-4 py-2.5 bg-white border border-slate-300 text-sm font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50 transition-colors"
            >
              KYC Document Guide
            </a>
            <a
              href="/track"
              onClick={(e) => handleLink(e, '/track')}
              className="px-4 py-2.5 bg-white border border-slate-300 text-sm font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50 transition-colors"
            >
              Track Application
            </a>
            <a
              href="/opportunities/dealership"
              onClick={(e) => handleLink(e, '/opportunities/dealership')}
              className="px-5 py-2.5 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors"
            >
              Start Application
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

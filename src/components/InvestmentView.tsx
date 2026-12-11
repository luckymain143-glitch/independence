import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { InvestmentSetting, OpportunityCategory } from '../types';

interface InvestmentViewProps {
  investments: Record<OpportunityCategory, InvestmentSetting>;
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

const ROUTE_MAP: Record<OpportunityCategory, AppRoute> = {
  dealership: '/opportunities/dealership',
  cf_agency: '/opportunities/cf-agency',
  super_stockist: '/opportunities/super-stockist',
  distributorship: '/opportunities/distributorship',
};

export const InvestmentView: React.FC<InvestmentViewProps> = ({ investments, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<OpportunityCategory>('dealership');
  const active = investments[activeTab];
  const categories = Object.keys(investments) as OpportunityCategory[];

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
            <span className="text-amber-300 font-medium">Investment &amp; Norms</span>
          </nav>
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
            COMMERCIAL &amp; INFRASTRUCTURE NORMS
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3 text-balance">
            FMCG Distribution Business — Indicative Investment &amp; Infrastructure Norms
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
            Review indicative infrastructure, storage, logistics, and KYC documentation standards
            across Dealership, Distributorship, Super Stockist, and C&amp;F Agency partnerships.
          </p>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Opportunity Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {categories.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === key
                  ? 'bg-[#0F2447] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
              }`}
            >
              {investments[key].title}
            </button>
          ))}
        </div>

        {/* Active Investment Sheet */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-semibold text-[#EA580C] mb-1">{active.termsLabel}</p>
              <h2 className="font-display text-2xl font-bold text-[#0F2447]">{active.title}</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
                {active.summary}
              </p>
            </div>
            <a
              href={ROUTE_MAP[activeTab]}
              onClick={(e) => handleLink(e, ROUTE_MAP[activeTab])}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] shrink-0 whitespace-nowrap transition-colors"
            >
              <span>Apply for {active.title}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: 'Initial Investment Scope', val: active.initialInvestment },
              { label: 'Security Deposit Policy', val: active.securityDeposit },
              { label: 'Opening Stock Norm', val: active.initialStock },
              { label: 'Office / Retail Infrastructure', val: active.infrastructure },
              { label: 'Warehouse / Godown Space', val: active.warehouse },
              { label: 'Transportation & Fleet', val: active.transportation },
              { label: 'Compliance & Other Requirements', val: active.otherCharges },
            ].map((row) => (
              <div key={row.label} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs font-semibold text-slate-500 mb-1">{row.label}</p>
                <p className="text-sm font-medium text-slate-900 leading-relaxed">
                  {row.val || 'Assessed during territory review'}
                </p>
              </div>
            ))}
          </div>

          {/* Eligibility & Documentation Checklists */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-[#0F2447]">
                <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                <h3 className="font-display text-base font-bold">Eligibility Criteria</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {(active.eligibilityPoints || []).map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#15803D] font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-[#0F2447]">
                <FileText className="w-4 h-4 text-[#EA580C]" />
                <h3 className="font-display text-base font-bold">Required Documents</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {(active.requiredDocuments || []).map((doc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#EA580C] font-bold">•</span>
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
            {active.disclaimer}
          </div>
        </div>

        {/* 4-Tier Channel Comparison Matrix */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2447]">
                Channel Partner Comparison Overview
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare storage, logistics, and operational focus across all four partnership tiers.
              </p>
            </div>
            <a
              href="/guides/fmcg-distribution-investment-infrastructure-checklist"
              onClick={(e) => handleLink(e, '/guides/fmcg-distribution-investment-infrastructure-checklist')}
              className="text-xs font-semibold text-[#0B5ED7] hover:underline"
            >
              Read Capital Planning Checklist →
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Partner Tier</th>
                  <th className="py-3.5 px-5">Storage / Godown</th>
                  <th className="py-3.5 px-5">Delivery Fleet</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {categories.map((key) => {
                  const tier = investments[key];
                  return (
                    <tr key={key} className="hover:bg-slate-50/70">
                      <td className="py-4 px-5 font-semibold text-[#0F2447] whitespace-nowrap">
                        {tier.title}
                      </td>
                      <td className="py-4 px-5 text-slate-600 font-mono-tabular text-xs sm:text-sm">
                        {tier.warehouse}
                      </td>
                      <td className="py-4 px-5 text-slate-600 text-xs sm:text-sm">
                        {tier.transportation}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <a
                          href={ROUTE_MAP[key]}
                          onClick={(e) => handleLink(e, ROUTE_MAP[key])}
                          className="text-xs font-bold text-[#0B5ED7] hover:underline"
                        >
                          Apply →
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Capital Planning Factors & Commercial Clarifications */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F2447]">
              Capital Planning Factors &amp; Commercial Clarifications
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Understand how working capital, storage readiness, and compliance documentation affect
              your channel tier evaluation before submitting an online application.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <h3 className="font-display font-bold text-[#0F2447]">
                1. City Tier &amp; Territory Scale
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Indicative opening stock values and godown dimensions vary between metro corridors,
                tier-2 towns, and multi-district rural clusters. Check district coverage in our{' '}
                <a
                  href="/locations"
                  onClick={(e) => handleLink(e, '/locations')}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  Pan-India Territory Directory
                </a>
                .
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <h3 className="font-display font-bold text-[#0F2447]">
                2. Deposit Terms &amp; Written Contracts
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Security deposit rules, billing cycles, and handling margins are never auto-fixed
                online—all final commercial figures require formal review under the{' '}
                <a
                  href="/process"
                  onClick={(e) => handleLink(e, '/process')}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  9-stage onboarding process
                </a>
                .
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <h3 className="font-display font-bold text-[#0F2447]">
                3. Dealership vs Distributorship Cost
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Compare shop-led retail dealership vs beat-based kirana distributorship before
                applying in our{' '}
                <a
                  href="/guides/independence-fmcg-franchise-vs-dealership-vs-distributorship"
                  onClick={(e) =>
                    handleLink(
                      e,
                      '/guides/independence-fmcg-franchise-vs-dealership-vs-distributorship'
                    )
                  }
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  Franchise vs Dealership vs Distributorship guide
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

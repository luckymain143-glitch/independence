import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LOGISTICS_IMAGE } from '../data/seedData';
import type { ProductCategory, WebsiteSettings } from '../types';
import type { AppRoute, NavigateOptions } from './Header';

interface AboutViewProps {
  settings: WebsiteSettings;
  categories: ProductCategory[];
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ settings, categories, onNavigate }) => {
  return (
    <div className="bg-white">
      <div className="bg-[#0F2447] text-white py-14 border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
            CORPORATE PROFILE
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3 text-balance">
            About {settings.companyName}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            {settings.tagline} — Structured Food &amp; Beverage distribution connecting staples,
            edible oils, and everyday essentials across India.
          </p>
        </div>
      </div>

      {/* Key Network Metrics Strip */}
      <div className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: '28 + 8', label: 'States & Union Territories Covered' },
            { value: '4 Tiers', label: 'Dealership, Distributor, Super Stockist & C&F' },
            { value: String(categories.length || 9), label: 'Core FMCG Consumer Categories' },
            { value: '9-Stage', label: 'Verifiable Digital Onboarding Workflow' },
          ].map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2447] font-mono-tabular">
                {stat.value}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 space-y-14">
        {/* Company Introduction & Brand Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0F2447]">
              01. Company Introduction &amp; Brand Overview
            </h2>
            <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {settings.aboutIntro}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F2447] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors"
              >
                <span>Explore Product Range</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/process')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 text-[#0F2447] text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors"
              >
                <span>Onboarding Process</span>
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px]">
            <img
              src={LOGISTICS_IMAGE}
              alt="INDEPENDENCE FMCG Corporate Supply Chain"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Vision & Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-7 bg-slate-50 border border-slate-200 rounded-xl">
            <h3 className="font-display text-xl font-bold text-[#0F2447] mb-3">02. Our Vision</h3>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {settings.vision}
            </p>
          </div>
          <div className="p-7 bg-slate-50 border border-slate-200 rounded-xl">
            <h3 className="font-display text-xl font-bold text-[#0F2447] mb-3">03. Our Mission</h3>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {settings.mission}
            </p>
          </div>
        </div>

        {/* Objectives, Quality, Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 border border-slate-200 rounded-xl bg-white">
            <h3 className="font-display text-lg font-bold text-[#0F2447] mb-3">
              04. Business Objectives
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {settings.objectives}
            </p>
          </div>
          <div className="p-6 border border-slate-200 rounded-xl bg-white">
            <h3 className="font-display text-lg font-bold text-[#0F2447] mb-3">
              05. Quality Commitment
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {settings.qualityCommitment}
            </p>
          </div>
          <div className="p-6 border border-slate-200 rounded-xl bg-white">
            <h3 className="font-display text-lg font-bold text-[#0F2447] mb-3">
              06. Distribution Strategy
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {settings.distributionStrategy}
            </p>
          </div>
        </div>

        {/* Product Portfolio & Business Partner Network */}
        <div className="border-t border-slate-200 pt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h3 className="font-display text-xl font-bold text-[#0F2447] mb-3">
              07. Product Portfolio Categories
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              Our food and beverage portfolio spans {categories.length} core consumer categories:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-800">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onNavigate('/products', { productCategory: c.id })}
                  className="px-3.5 py-2.5 bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#0F2447] rounded-lg font-medium text-left flex items-center justify-between transition-colors"
                >
                  <span>{c.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-xl font-bold text-[#0F2447] mb-3">
              08. Business Partner Network
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              INDEPENDENCE FMCG invites qualified entrepreneurs, warehousing operators, and retail
              distributors across all 28 States and 8 Union Territories to partner across four
              structured levels:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/opportunities/dealership')}
                className="px-4 py-3.5 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors text-left flex items-center justify-between"
              >
                <span>FMCG Dealership</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities/distributorship')}
                className="px-4 py-3.5 bg-[#EA580C] text-white text-sm font-semibold rounded-lg hover:bg-[#C2410C] transition-colors text-left flex items-center justify-between"
              >
                <span>FMCG Distributorship</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities/super-stockist')}
                className="px-4 py-3.5 bg-white border border-slate-300 text-[#0F2447] text-sm font-semibold rounded-lg hover:border-[#0F2447] hover:bg-slate-50 transition-colors text-left flex items-center justify-between"
              >
                <span>Super Stockist</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities/cf-agency')}
                className="px-4 py-3.5 bg-white border border-slate-300 text-[#0F2447] text-sm font-semibold rounded-lg hover:border-[#0F2447] hover:bg-slate-50 transition-colors text-left flex items-center justify-between"
              >
                <span>C&amp;F Agency</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';

interface NotFoundViewProps {
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ onNavigate }) => {
  return (
    <div className="bg-slate-50 min-h-[70vh] py-16 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5 shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-[#0F2447] text-white flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-mono-tabular font-bold tracking-wider text-[#EA580C] uppercase">
            ERROR 404 · PAGE NOT FOUND
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2447]">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The URL you requested does not match an active page on Independence FMCG Partners. Use
            the verified links below to return home or explore partner opportunities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
          {[
            { label: 'Homepage', route: '/' as AppRoute },
            { label: 'FMCG Dealership', route: '/opportunities/dealership' as AppRoute },
            { label: 'FMCG Distributorship', route: '/opportunities/distributorship' as AppRoute },
            { label: 'Product Portfolio', route: '/products' as AppRoute },
          ].map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.route);
              }}
              className="p-3 bg-slate-50 border border-slate-200 hover:border-[#0F2447] rounded-lg text-xs font-bold text-[#0F2447] flex items-center justify-between"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#EA580C]" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

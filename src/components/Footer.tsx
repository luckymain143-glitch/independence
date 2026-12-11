import React from 'react';
import { DEFAULT_WEBSITE_SETTINGS, resolveConfiguredContactField } from '../data/seedData';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { WebsiteSettings } from '../types';

interface FooterProps {
  settings: WebsiteSettings;
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route);
  };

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

  return (
    <footer className="bg-[#0F2447] text-slate-200 border-t border-slate-800">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="font-display text-lg font-bold text-white tracking-tight mb-2">
            {settings.companyName} Partners
          </p>
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-3">
            {settings.tagline}
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">
            Independent Pan-India B2B FMCG partnership facilitation portal covering 28 States and 8
            Union Territories for Dealership, C&amp;F Agency, Super Stockist, and Distributorship
            applications.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Business Opportunities
          </p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <a
                href="/opportunities/dealership"
                onClick={(e) => handleLinkClick(e, '/opportunities/dealership')}
                className="hover:text-white transition-colors"
              >
                FMCG Dealership
              </a>
            </li>
            <li>
              <a
                href="/opportunities/cf-agency"
                onClick={(e) => handleLinkClick(e, '/opportunities/cf-agency')}
                className="hover:text-white transition-colors"
              >
                C&amp;F Agency (Carrying &amp; Forwarding)
              </a>
            </li>
            <li>
              <a
                href="/opportunities/super-stockist"
                onClick={(e) => handleLinkClick(e, '/opportunities/super-stockist')}
                className="hover:text-white transition-colors"
              >
                Super Stockist
              </a>
            </li>
            <li>
              <a
                href="/opportunities/distributorship"
                onClick={(e) => handleLinkClick(e, '/opportunities/distributorship')}
                className="hover:text-white transition-colors"
              >
                FMCG Distributorship
              </a>
            </li>
            <li>
              <a
                href="/locations"
                onClick={(e) => handleLinkClick(e, '/locations')}
                className="hover:text-white transition-colors"
              >
                Pan-India State Coverage
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Resources, Tracking &amp; Legal
          </p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <a
                href="/about"
                onClick={(e) => handleLinkClick(e, '/about')}
                className="hover:text-white transition-colors"
              >
                About Us
              </a>
            </li>
            <li>
              <a
                href="/products"
                onClick={(e) => handleLinkClick(e, '/products')}
                className="hover:text-white transition-colors"
              >
                Our Products
              </a>
            </li>
            <li>
              <a
                href="/investment"
                onClick={(e) => handleLinkClick(e, '/investment')}
                className="hover:text-white transition-colors"
              >
                Investment Details
              </a>
            </li>
            <li>
              <a
                href="/process"
                onClick={(e) => handleLinkClick(e, '/process')}
                className="hover:text-white transition-colors"
              >
                Application Process
              </a>
            </li>
            <li>
              <a
                href="/guides"
                onClick={(e) => handleLinkClick(e, '/guides')}
                className="hover:text-white transition-colors"
              >
                Partner Guides &amp; Checklists
              </a>
            </li>
            <li>
              <a
                href="/track"
                onClick={(e) => handleLinkClick(e, '/track')}
                className="hover:text-white transition-colors"
              >
                Track Application
              </a>
            </li>
            <li>
              <a
                href="/admin"
                onClick={(e) => handleLinkClick(e, '/admin')}
                className="hover:text-white transition-colors"
              >
                Admin Portal
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Corporate Office &amp; Support
          </p>
          <div className="space-y-2.5 text-sm text-slate-300">
            <p>{officeAddress}</p>
            <p>
              Email:{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="hover:text-white underline-offset-2 hover:underline break-all"
              >
                {contactEmail}
              </a>
            </p>
            <p>
              Phone:{' '}
              <a
                href={`tel:${contactPhone.replace(/[^+\d]/g, '')}`}
                className="hover:text-white underline-offset-2 hover:underline font-mono-tabular"
              >
                {contactPhone}
              </a>
            </p>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className="mt-2 inline-block px-4 py-2 bg-white text-[#0F2447] text-xs font-semibold rounded-lg hover:bg-slate-100 transition-colors"
            >
              Submit Business Enquiry
            </a>
          </div>
        </div>
      </div>

      {/* Transparency & Legal Links Bar */}
      <div className="border-t border-slate-800/80 bg-[#0B1C38]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3.5 text-xs text-slate-300 leading-relaxed flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <p className="max-w-4xl">
            <strong>Transparency Notice:</strong> Independence FMCG Partners (independencefmcgpartners.in)
            is an independent private B2B application facilitation portal. Product names and
            packaging trademarks remain the property of their respective owners; submission does not
            guarantee approval and commercial terms are confirmed strictly by written agreement.
          </p>
          <nav aria-label="Legal navigation" className="flex flex-wrap items-center gap-4 shrink-0 font-medium">
            <a
              href="/privacy-policy"
              onClick={(e) => handleLinkClick(e, '/privacy-policy')}
              className="hover:text-white hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms-and-conditions"
              onClick={(e) => handleLinkClick(e, '/terms-and-conditions')}
              className="hover:text-white hover:underline"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/disclaimer"
              onClick={(e) => handleLinkClick(e, '/disclaimer')}
              className="hover:text-white hover:underline"
            >
              Disclaimer
            </a>
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 pb-20 sm:pb-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} {settings.companyName} Partners. Private commercial
            facilitation entity.
          </p>
          <p className="font-medium text-slate-300">
            Pan-India Coverage · 28 States &amp; 8 Union Territories
          </p>
        </div>
      </div>
    </footer>
  );
};

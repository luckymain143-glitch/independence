import React from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Clock, HelpCircle } from 'lucide-react';
import { GUIDE_ARTICLES, getGuideByRoute } from '../data/guidesData';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';

interface GuidesViewProps {
  route: AppRoute;
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const GuidesView: React.FC<GuidesViewProps> = ({ route, onNavigate }) => {
  const article = route.startsWith('/guides/') ? getGuideByRoute(route) : undefined;

  if (article) {
    const related = GUIDE_ARTICLES.filter((g) => article.relatedSlugs.includes(g.slug));

    return (
      <div className="bg-slate-50 min-h-[75vh]">
        <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
          <div className="max-w-[1060px] mx-auto px-4 sm:px-6 space-y-3">
            <nav aria-label="Breadcrumb" className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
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
              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/guides');
                }}
                className="hover:text-white hover:underline"
              >
                Partner Guides
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-amber-300 font-medium">{article.category}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-3 text-xs text-amber-300 font-semibold">
              <span>{article.category.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-200 font-normal">
                <Clock className="w-3.5 h-3.5" />
                {article.readingTime}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200 font-normal">Updated {article.modifiedIso}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold text-balance leading-tight">
              {article.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-3xl">
              {article.excerpt}
            </p>
          </div>
        </div>

        <article className="max-w-[1060px] mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
            <p className="text-base text-slate-700 leading-relaxed border-l-4 border-[#EA580C] pl-4">
              {article.intro}
            </p>

            {article.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#0F2447]">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    {p}
                  </p>
                ))}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5 pt-1">
                    {section.bullets.map((b, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Article CTA Strip */}
            <div className="p-5 sm:p-6 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#EA580C] uppercase tracking-wider">
                  NEXT STEP ON PORTAL
                </p>
                <p className="text-sm font-bold text-[#0F2447]">
                  Ready to evaluate this channel model for your territory?
                </p>
              </div>
              <a
                href={article.ctaRoute}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(article.ctaRoute);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F2447] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors shrink-0"
              >
                <span>{article.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Article FAQs */}
          {article.faqs.length > 0 && (
            <section
              aria-labelledby="guide-faqs-heading"
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <HelpCircle className="w-5 h-5 text-[#EA580C]" />
                <h2 id="guide-faqs-heading" className="font-display text-lg font-bold text-[#0F2447]">
                  Frequently Asked Questions
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {article.faqs.map((f, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F2447]">{f.question}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{f.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related Guides */}
          <section aria-labelledby="related-guides-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 id="related-guides-heading" className="font-display text-lg font-bold text-[#0F2447]">
                Related Partner Guides
              </h2>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="/locations"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/locations');
                  }}
                  className="text-xs font-semibold text-[#0B5ED7] hover:underline"
                >
                  Pan-India Territory Directory
                </a>
                <a
                  href="/guides"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/guides');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2447] hover:text-[#EA580C]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All 8 Guides</span>
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {related.map((rel) => (
                <a
                  key={rel.slug}
                  href={rel.route}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(rel.route);
                  }}
                  className="bg-white border border-slate-200 hover:border-[#0F2447] rounded-xl p-5 space-y-2 transition-colors block"
                >
                  <p className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                    {rel.category}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#0F2447] leading-snug">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{rel.excerpt}</p>
                </a>
              ))}
            </div>
          </section>
        </article>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-3">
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
            <span className="text-amber-300 font-medium">Partner Guides</span>
          </nav>
          <p className="text-xs font-semibold tracking-wider text-amber-300">
            PAN-INDIA FMCG KNOWLEDGE HUB
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-balance">
            FMCG Partner Guides — Dealership, Distributorship &amp; Logistics Resources
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            Practical, transparent educational guides covering channel eligibility, warehousing,
            KYC documentation, and Pan-India FMCG onboarding workflows—without exaggerated earnings
            claims.
          </p>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GUIDE_ARTICLES.map((item) => (
            <article
              key={item.slug}
              className="bg-white border border-slate-200 hover:border-[#0F2447] rounded-xl p-6 flex flex-col justify-between gap-4 transition-all hover:shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#EA580C] uppercase tracking-wider">
                    {item.category}
                  </span>
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {item.readingTime}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#0F2447] leading-snug">
                  <a
                    href={item.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.route);
                    }}
                    className="hover:text-[#0B5ED7] transition-colors"
                  >
                    {item.title}
                  </a>
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{item.excerpt}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Updated {item.modifiedIso}</span>
                <a
                  href={item.route}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.route);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2447] hover:text-[#EA580C]"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F2447]">
              Ready to Explore Opportunities or Verify Territory Coverage?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Move directly from research to application, compare godown norms, or browse mapped
              Indian states and districts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href="/investment"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/investment');
              }}
              className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50"
            >
              Compare Investment Norms
            </a>
            <a
              href="/locations"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/locations');
              }}
              className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50"
            >
              Pan-India Coverage
            </a>
            <a
              href="/opportunities/dealership"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/opportunities/dealership');
              }}
              className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566]"
            >
              Apply for Dealership
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

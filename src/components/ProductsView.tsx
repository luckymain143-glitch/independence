import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Maximize2, Package, Search, X } from 'lucide-react';
import { resolveAuthenticProductImage } from '../data/seedData';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { Product, ProductCategory } from '../types';

interface ProductsViewProps {
  categories: ProductCategory[];
  products: Product[];
  initialCategory?: string;
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  categories,
  products,
  initialCategory = 'all',
  onNavigate,
}) => {
  const validInitialCat =
    initialCategory &&
    (initialCategory === 'all' || categories.some((c) => c.id === initialCategory))
      ? initialCategory
      : 'all';
  const [catOverride, setCatOverride] = useState<{
    forInitial: string;
    value: string;
  } | null>(null);
  const activeCat =
    catOverride && catOverride.forInitial === validInitialCat ? catOverride.value : validInitialCat;
  const setActiveCat = (nextCat: string) =>
    setCatOverride({ forInitial: validInitialCat, value: nextCat });

  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProduct]);

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === 'published'),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedProducts.filter((p) => {
      const catOk = activeCat === 'all' || p.categoryId === activeCat;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [publishedProducts, activeCat, search]);

  const selectedProductImage = selectedProduct
    ? resolveAuthenticProductImage(selectedProduct.imageUrl, selectedProduct.categoryId)
    : '';

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav aria-label="Breadcrumb" className="text-xs text-slate-300 mb-3 flex items-center gap-2">
              <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-white hover:underline">
                Home
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-amber-300 font-medium">Products Portfolio</span>
            </nav>
            <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
              FOOD &amp; BEVERAGE PORTFOLIO
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2 text-balance">
              Independence FMCG Products Catalogue &amp; Category Range
            </h1>
            <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
              Explore our Independence staples, edible oils, basmati rice, pulses, spices, snacks,
              beverages, dairy, and daily essentials structured for Pan-India retail and wholesale
              distribution.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search FMCG products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or categories..."
              className="w-full pl-9 pr-9 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Category Segmented Filter Bar */}
        <div className="flex flex-wrap items-center gap-2" role="region" aria-label="Product categories filter">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeCat === 'all'
                ? 'bg-[#0F2447] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            All Categories ({publishedProducts.length})
          </button>
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeCat === cat.id
                    ? 'bg-[#0F2447] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-900 mb-1">No matching products found</h2>
            <p className="text-sm text-slate-600 mb-4">
              Try clearing your search filter or switching to another FMCG category.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCat('all');
                setSearch('');
              }}
              className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566] transition-colors"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((prod) => {
              const imgSrc = resolveAuthenticProductImage(prod.imageUrl, prod.categoryId);
              const showFallback = !imgSrc || failedImages[prod.id];
              return (
                <div
                  key={prod.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0F2447] hover:shadow-md transition-all"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(prod)}
                      aria-label={`Inspect ${prod.name}`}
                      className="relative w-full h-80 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100 p-4 flex items-center justify-center overflow-hidden cursor-zoom-in"
                    >
                      {!showFallback ? (
                        <>
                          <img
                            src={imgSrc}
                            alt={`${prod.name} – ${prod.categoryName} retail & wholesale packaging`}
                            width={480}
                            height={320}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [prod.id]: true }))
                            }
                            className="max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-[1.02] transition-transform duration-200"
                          />
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 border border-slate-200 shadow-sm text-[11px] font-semibold text-[#0F2447] opacity-90 group-hover:bg-[#0F2447] group-hover:text-white transition-colors">
                            <Maximize2 className="w-3 h-3" />
                            <span>Inspect</span>
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 flex flex-col items-center justify-center text-center p-6">
                          <Package className="w-10 h-10 text-[#0F2447] mb-2" />
                          <p className="font-display text-sm font-bold text-[#0F2447]">
                            {prod.categoryName}
                          </p>
                          <p className="text-xs text-slate-600 mt-1 max-w-[220px]">
                            {prod.name}
                          </p>
                        </div>
                      )}
                    </button>
                    <div className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <span className="font-semibold text-[#EA580C]">{prod.categoryName}</span>
                        {prod.packSizes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{prod.packSizes}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#0F2447] mb-2">
                        {prod.name}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed mb-2">
                        {prod.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(prod)}
                      className="text-xs font-semibold text-[#0F2447] hover:text-[#EA580C] transition-colors"
                    >
                      Product Specifications
                    </button>
                    <a
                      href="/opportunities/distributorship"
                      onClick={(e) => handleLink(e, '/opportunities/distributorship')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      <span>Partner Enquiry</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Category Breadth, Quality Norms & Channel Cross-Links */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-b border-slate-100 pb-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-[#0F2447]">
                Published FMCG Categories &amp; Packaging Norms
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Our staples range spans retail consumer packs (200 g to 5 kg) alongside bulk trade
                sacks (10 kg to 30 kg) structured for kirana counters, supermarkets, and regional
                distributors.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-sm font-bold text-[#0F2447]">
                Regional SKU Availability
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Regional rice varieties, mustard vs refined oils, and beverage packs roll out in
                line with state-level demand and assigned supply hub stocks.{' '}
                <a
                  href="/locations"
                  onClick={(e) => handleLink(e, '/locations')}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  Check Pan-India coverage
                </a>
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-sm font-bold text-[#0F2447]">
                FSSAI Hygiene &amp; Batch Compliance
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                All channel partners follow dry, pest-controlled storage and FIFO batch rotation
                before dispatch to retail shops or kirana beats.
              </p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0F2447]">
                Looking to Stock or Distribute Independence FMCG Products?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Choose the commercial tier aligned with your shop, beat route, or warehousing
                capacity.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href="/guides/independence-fmcg-product-portfolio-overview"
                onClick={(e) => handleLink(e, '/guides/independence-fmcg-product-portfolio-overview')}
                className="px-4 py-2.5 bg-white border border-slate-300 text-xs font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50"
              >
                Read Portfolio Guide
              </a>
              <a
                href="/opportunities/dealership"
                onClick={(e) => handleLink(e, '/opportunities/dealership')}
                className="px-4 py-2.5 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566]"
              >
                Apply for Dealership
              </a>
              <a
                href="/opportunities/distributorship"
                onClick={(e) => handleLink(e, '/opportunities/distributorship')}
                className="px-4 py-2.5 bg-[#EA580C] text-white text-xs font-semibold rounded-lg hover:bg-[#C2410C]"
              >
                Apply for Distributorship
              </a>
              <a
                href="/opportunities/cf-agency"
                onClick={(e) => handleLink(e, '/opportunities/cf-agency')}
                className="px-4 py-2.5 bg-white border border-slate-300 text-xs font-semibold text-[#0F2447] rounded-lg hover:bg-slate-50"
              >
                C&amp;F Agency Proposal
              </a>
            </div>
          </div>
        </section>
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedProduct.name}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden max-h-[92vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-[#EA580C]">
                  {selectedProduct.categoryName}
                </p>
                <h3 className="font-display text-lg font-bold text-[#0F2447]">
                  {selectedProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close product modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {selectedProductImage && !failedImages[selectedProduct.id] ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-center max-h-[440px]">
                  <img
                    src={selectedProductImage}
                    alt={`${selectedProduct.name} packaging specification`}
                    referrerPolicy="no-referrer"
                    className="max-h-[400px] w-auto max-w-full object-contain rounded-lg"
                  />
                </div>
              ) : (
                <div className="h-56 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center p-6">
                  <Package className="w-10 h-10 text-[#0F2447] mb-2" />
                  <p className="font-display text-sm font-bold text-[#0F2447]">
                    {selectedProduct.categoryName}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{selectedProduct.name}</p>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>Category: {selectedProduct.categoryName}</span>
                {selectedProduct.packSizes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Pack Sizes: {selectedProduct.packSizes}
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedProduct.description}
              </p>
              {selectedProduct.productInfo && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                  <strong>Product Information:</strong> {selectedProduct.productInfo}
                </div>
              )}
              <div className="pt-2 flex flex-wrap justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
                <a
                  href="/contact"
                  onClick={(e) => {
                    setSelectedProduct(null);
                    handleLink(e, '/contact');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566]"
                >
                  <span>Enquire About This Category</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

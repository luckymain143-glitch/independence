import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, MapPin, Search } from 'lucide-react';
import { INDIA_LOCATIONS } from '../data/indiaLocations';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { Territory } from '../types';

interface LocationsViewProps {
  territories: Territory[];
  onNavigate: (route: AppRoute, options?: NavigateOptions) => void;
}

const REGIONAL_ZONES: Array<{
  id: string;
  name: string;
  states: string[];
  codes: string[];
}> = [
  {
    id: 'north',
    name: 'North India FMCG Distribution Zone',
    states: ['Delhi', 'Uttar Pradesh', 'Haryana', 'Punjab', 'Rajasthan', 'Uttarakhand', 'Himachal Pradesh', 'Jammu and Kashmir', 'Ladakh', 'Chandigarh'],
    codes: ['DL', 'UP', 'HR', 'PB', 'RJ', 'UK', 'HP', 'JK', 'LA', 'CH'],
  },
  {
    id: 'west',
    name: 'West India FMCG Distribution Zone',
    states: ['Maharashtra', 'Gujarat', 'Goa', 'Dadra and Nagar Haveli and Daman and Diu'],
    codes: ['MH', 'GJ', 'GA', 'DN'],
  },
  {
    id: 'south',
    name: 'South India FMCG Distribution Zone',
    states: ['Tamil Nadu', 'Karnataka', 'Telangana', 'Andhra Pradesh', 'Kerala', 'Puducherry', 'Lakshadweep', 'Andaman and Nicobar Islands'],
    codes: ['TN', 'KA', 'TG', 'AP', 'KL', 'PY', 'LD', 'AN'],
  },
  {
    id: 'east',
    name: 'East India FMCG Distribution Zone',
    states: ['West Bengal', 'Bihar', 'Odisha', 'Jharkhand'],
    codes: ['WB', 'BR', 'OD', 'JH'],
  },
  {
    id: 'central',
    name: 'Central India FMCG Distribution Zone',
    states: ['Madhya Pradesh', 'Chhattisgarh'],
    codes: ['MP', 'CG'],
  },
  {
    id: 'northeast',
    name: 'North-East India FMCG Distribution Zone',
    states: ['Assam', 'Sikkim', 'Meghalaya', 'Tripura', 'Arunachal Pradesh', 'Manipur', 'Mizoram', 'Nagaland'],
    codes: ['AS', 'SK', 'ML', 'TR', 'AR', 'MN', 'MZ', 'NL'],
  },
];

export const LocationsView: React.FC<LocationsViewProps> = ({ territories, onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeZoneId, setActiveZoneId] = useState<string>('all');
  const [selectedStateCode, setSelectedStateCode] = useState<string>('MH');

  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const zoneCodes =
      activeZoneId === 'all'
        ? null
        : REGIONAL_ZONES.find((z) => z.id === activeZoneId)?.codes || null;

    return INDIA_LOCATIONS.filter((s) => {
      const zoneOk = !zoneCodes || zoneCodes.includes(s.code);
      const searchOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.districts.some(
          (d) =>
            d.district.toLowerCase().includes(q) ||
            d.cities.some((c) => c.city.toLowerCase().includes(q) || c.pinCode.includes(q))
        );
      return zoneOk && searchOk;
    });
  }, [searchQuery, activeZoneId]);

  const activeState = useMemo(
    () =>
      filteredStates.find((s) => s.code === selectedStateCode) ||
      filteredStates[0] ||
      INDIA_LOCATIONS.find((s) => s.code === selectedStateCode) ||
      INDIA_LOCATIONS[0],
    [selectedStateCode, filteredStates]
  );

  const stateTerritoryRules = useMemo(
    () => territories.filter((t) => t.state === activeState.name),
    [territories, activeState]
  );

  const totalDistricts = useMemo(
    () => INDIA_LOCATIONS.reduce((acc, s) => acc + s.districts.length, 0),
    []
  );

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
            <span className="text-amber-300 font-medium">Pan-India Coverage</span>
          </nav>

          <p className="text-xs font-semibold tracking-wider text-amber-300">
            28 STATES &amp; 8 UNION TERRITORIES · {totalDistricts}+ DISTRICTS MAPPED
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-balance">
            Pan-India FMCG Territory Directory (28 States &amp; 8 Union Territories)
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            Check mapped districts, commercial hub PIN codes, and channel tier structure across
            every Indian State and Union Territory before submitting your online application.
          </p>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* 6 Regional Distribution Zones (matches ItemList structured data) */}
        <section aria-labelledby="regional-zones-heading" className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="regional-zones-heading" className="font-display text-xl font-bold text-[#0F2447]">
                Regional Distribution Zones Across India
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Filter states by regional logistics corridor or explore commercial requirements in our{' '}
                <a
                  href="/guides/fmcg-distribution-investment-infrastructure-checklist"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/guides/fmcg-distribution-investment-infrastructure-checklist');
                  }}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  Distribution Infrastructure Checklist
                </a>
                ,{' '}
                <a
                  href="/process"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/process');
                  }}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  9-Stage Process
                </a>
                , and{' '}
                <a
                  href="/products"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/products');
                  }}
                  className="font-semibold text-[#0B5ED7] hover:underline"
                >
                  Products Catalogue
                </a>
                .
              </p>
            </div>
            {activeZoneId !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveZoneId('all')}
                className="px-3 py-1.5 text-xs font-semibold text-[#0F2447] bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Show All 36 States &amp; UTs
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {REGIONAL_ZONES.map((zone) => {
              const selected = activeZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setActiveZoneId(selected ? 'all' : zone.id)}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    selected
                      ? 'bg-[#0F2447] text-white border-[#0F2447]'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#0F2447] hover:bg-white'
                  }`}
                >
                  <p className={`text-sm font-bold ${selected ? 'text-white' : 'text-[#0F2447]'}`}>
                    {zone.name}
                  </p>
                  <p className={`text-xs mt-1 leading-relaxed ${selected ? 'text-slate-200' : 'text-slate-600'}`}>
                    {zone.states.join(', ')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & State Grid */}
        <section aria-labelledby="states-directory-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 id="states-directory-heading" className="font-display text-lg font-bold text-[#0F2447]">
                Select State or Union Territory
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500">
                {filteredStates.length} / {INDIA_LOCATIONS.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Filter Indian States, Districts or PIN codes"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search state, district, city, or PIN code..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
              />
            </div>

            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {filteredStates.map((st) => {
                const isSelected = st.code === activeState.code;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => setSelectedStateCode(st.code)}
                    className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#0F2447] text-white'
                        : 'bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{st.name}</p>
                      <p className={`text-xs ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                        {st.type} · {st.districts.length} districts
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono-tabular font-bold px-2 py-0.5 rounded ${
                        isSelected ? 'bg-white/15 text-amber-300' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {st.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-bold text-[#EA580C] uppercase tracking-wider">
                    {activeState.type} · CODE {activeState.code}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0F2447] mt-0.5">
                    FMCG Business Opportunities in {activeState.name}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Mapped Districts</p>
                  <p className="font-mono-tabular text-2xl font-extrabold text-[#0F2447]">
                    {activeState.districts.length}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                Applicants in {activeState.name} may submit territory proposals across{' '}
                <strong>FMCG Dealership</strong>, <strong>FMCG Distributorship</strong>,{' '}
                <strong>Super Stockist</strong>, and <strong>C&amp;F Agency</strong> categories.
                Territory openness at PIN-code and district level is evaluated during Stage 6
                screening to prevent partner overlap.
                {stateTerritoryRules.length > 0 && (
                  <>
                    {' '}
                    Currently{' '}
                    <span className="font-mono-tabular font-semibold">
                      {stateTerritoryRules.length}
                    </span>{' '}
                    custom territory configuration entries are recorded for this region.
                  </>
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    label: 'Apply for Dealership',
                    route: '/opportunities/dealership' as AppRoute,
                    note: 'Neighbourhood shop / local retail trade',
                  },
                  {
                    label: 'Apply for Distributorship',
                    route: '/opportunities/distributorship' as AppRoute,
                    note: 'District beat supply to kirana outlets',
                  },
                  {
                    label: 'Apply as Super Stockist',
                    route: '/opportunities/super-stockist' as AppRoute,
                    note: 'Multi-district wholesale cluster supply',
                  },
                  {
                    label: 'Propose C&F Agency',
                    route: '/opportunities/cf-agency' as AppRoute,
                    note: 'State / zonal RCC warehouse logistics',
                  },
                ].map((cta) => (
                  <a
                    key={cta.route}
                    href={cta.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(cta.route);
                    }}
                    className="p-3.5 bg-slate-50 border border-slate-200 hover:border-[#0F2447] hover:bg-white rounded-lg flex items-center justify-between gap-2 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F2447]">{cta.label}</p>
                      <p className="text-xs text-slate-600">{cta.note}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#EA580C] shrink-0" />
                  </a>
                ))}
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-[#0F2447] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#EA580C]" />
                  <span>Districts &amp; Reference Hubs in {activeState.name}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {activeState.districts.map((dist) => (
                    <div
                      key={dist.district}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <p className="font-semibold text-[#0F2447] truncate">{dist.district}</p>
                      <p className="text-slate-600 font-mono-tabular truncate">
                        {dist.cities[0]?.city} · {dist.cities[0]?.pinCode}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#0F2447] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Territory Note:</strong> Listing a state or district here confirms regional
                  directory coverage in the onboarding portal; exact PIN-code availability is
                  verified during official territory screening.
                </p>
              </div>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact');
                }}
                className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg hover:bg-[#173566] shrink-0 text-center"
              >
                Regional Enquiry
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

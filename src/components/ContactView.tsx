import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { INDIA_LOCATIONS } from '../data/indiaLocations';
import {
  DEFAULT_WEBSITE_SETTINGS,
  resolveConfiguredContactField,
  resolveWhatsAppDigits,
} from '../data/seedData';
import { submitEnquiryDb } from '../services/databaseService';
import type { AppRoute, NavigateOptions } from '../data/seoConfigTypes';
import type { EnquiryRecord, WebsiteSettings } from '../types';

interface ContactViewProps {
  settings: WebsiteSettings;
  onNavigate?: (route: AppRoute, options?: NavigateOptions) => void;
}

export const ContactView: React.FC<ContactViewProps> = ({ settings, onNavigate }) => {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] =
    useState<EnquiryRecord['enquiryType']>('Business Enquiry');
  const [state, setState] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanMob = mobile.replace(/\D/g, '');
    if (!/^[6-9][0-9]{9}$/.test(cleanMob)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await submitEnquiryDb({
        name,
        mobile: cleanMob,
        email,
        enquiryType,
        state,
        message,
      });
      setSubmittedId(id);
      setName('');
      setMobile('');
      setEmail('');
      setState('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWa = resolveWhatsAppDigits(
    settings.whatsappNumber,
    DEFAULT_WEBSITE_SETTINGS.whatsappNumber || '918114284140'
  );
  const officeAddress = resolveConfiguredContactField(
    settings.officeAddress,
    DEFAULT_WEBSITE_SETTINGS.officeAddress || ''
  );
  const contactEmail = resolveConfiguredContactField(
    settings.contactEmail,
    DEFAULT_WEBSITE_SETTINGS.contactEmail || ''
  );
  const contactPhone = resolveConfiguredContactField(
    settings.contactPhone,
    DEFAULT_WEBSITE_SETTINGS.contactPhone || ''
  );

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <div className="bg-[#0F2447] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-300 mb-3 flex items-center gap-2">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('/');
                }
              }}
              className="hover:text-white hover:underline"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300 font-medium">Contact Us</span>
          </nav>
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
            CORPORATE DESK &amp; CHANNEL SUPPORT
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2 text-balance">
            Contact Independence FMCG Partners &amp; Business Support Desk
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
            Reach our Dealership, C&amp;F Agency, Super Stockist, and Distributor support desks
            across India.
          </p>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Corporate Contact Info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0F2447]">
              Corporate Contact Details
            </h2>

            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Registered Office Address</p>
                <p className="text-sm text-slate-800 mt-0.5 leading-relaxed">{officeAddress}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0F2447] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Business Email</p>
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-sm font-medium text-[#0F2447] hover:text-[#EA580C] hover:underline mt-0.5 inline-block break-all"
                >
                  {contactEmail}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Corporate Helpline</p>
                <a
                  href={`tel:${contactPhone.replace(/[^+\d]/g, '')}`}
                  className="text-sm font-mono-tabular font-medium text-slate-800 hover:text-[#EA580C] hover:underline mt-0.5 inline-block"
                >
                  {contactPhone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Support Desk Hours</p>
                <p className="text-sm text-slate-700 mt-0.5">
                  Monday – Saturday · 10:00 AM – 6:30 PM IST
                </p>
              </div>
            </div>

            {cleanWa.length >= 10 && (
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  WhatsApp Business Support
                </p>
                <p className="text-sm font-mono-tabular font-medium text-slate-800 mb-2.5">
                  +{cleanWa.startsWith('91') && cleanWa.length === 12 ? `91 ${cleanWa.slice(2)}` : cleanWa}
                </p>
                <a
                  href={`https://wa.me/${cleanWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#15803D] text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0F2447] shrink-0 mt-0.5" />
              <p>
                Portal onboarding updates are tracked securely via our Application Tracking Portal.
                Never remit upfront deposits or fees to unverified personal accounts prior to formal
                written agreement execution.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2447]">
              Quick Self-Service Links
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm font-medium">
              {[
                { route: '/opportunities/dealership' as AppRoute, label: 'Apply for FMCG Dealership' },
                { route: '/opportunities/distributorship' as AppRoute, label: 'Apply for FMCG Distributorship' },
                { route: '/locations' as AppRoute, label: 'Check Pan-India District Coverage' },
                { route: '/track' as AppRoute, label: 'Track Existing Application Status' },
                { route: '/disclaimer' as AppRoute, label: 'Payment & Anti-Fraud Advisory' },
              ].map((item) => (
                <li key={item.route}>
                  <a
                    href={item.route}
                    onClick={(e) => {
                      if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onNavigate(item.route);
                      }
                    }}
                    className="text-[#0B5ED7] hover:text-[#EA580C] hover:underline"
                  >
                    {item.label} →
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Enquiry Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F2447]">
                Submit Business or Support Enquiry
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Share your territory and business background to receive a reference ID and response
                from our onboarding desk.
              </p>
            </div>

            {submittedId && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3 text-xs text-emerald-900">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Enquiry Submitted Successfully</p>
                  <p className="mt-0.5">
                    Reference: <span className="font-mono-tabular font-semibold">{submittedId}</span>. Our
                    regional desk will review your message shortly.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  required
                  type="text"
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
                />
              </div>
              <div>
                <label htmlFor="contact-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="contact-mobile"
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  required
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
                />
              </div>
              <div>
                <label htmlFor="contact-desk" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enquiry Desk *
                </label>
                <select
                  id="contact-desk"
                  value={enquiryType}
                  onChange={(e) =>
                    setEnquiryType(e.target.value as EnquiryRecord['enquiryType'])
                  }
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
                >
                  <option value="Business Enquiry">Business Enquiry</option>
                  <option value="Franchise Enquiry">Franchise Enquiry</option>
                  <option value="Dealership Support">Dealership Support</option>
                  <option value="C&F Support">C&amp;F Support</option>
                  <option value="Distributor Support">Distributor Support</option>
                  <option value="General Support">General Support</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contact-state" className="block text-xs font-semibold text-slate-700 mb-1.5">
                State / Union Territory (Optional)
              </label>
              <select
                id="contact-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
              >
                <option value="">Select State / UT</option>
                {INDIA_LOCATIONS.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Message / Enquiry Details *
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                minLength={5}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your territory, business background, or support request..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Sending Enquiry...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

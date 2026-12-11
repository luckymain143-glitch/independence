import React from 'react';
import { DEFAULT_WEBSITE_SETTINGS, resolveWhatsAppDigits } from '../data/seedData';

const DEFAULT_WHATSAPP_GREETING =
  'Hello Independence FMCG Team, I would like to know more about your dealership and distributorship opportunities.';

interface FloatingWhatsAppButtonProps {
  whatsappNumber?: string;
  greeting?: string;
}

export const FloatingWhatsAppButton: React.FC<FloatingWhatsAppButtonProps> = ({
  whatsappNumber,
  greeting = DEFAULT_WHATSAPP_GREETING,
}) => {
  const cleanWa = resolveWhatsAppDigits(
    whatsappNumber,
    DEFAULT_WEBSITE_SETTINGS.whatsappNumber || '918114284140'
  );

  if (cleanWa.length < 10) {
    return null;
  }

  const trimmedGreeting = greeting.trim();
  const href = trimmedGreeting
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(trimmedGreeting)}`
    : `https://wa.me/${cleanWa}`;

  const formattedDisplayNumber =
    cleanWa.startsWith('91') && cleanWa.length === 12
      ? `+91 ${cleanWa.slice(2)}`
      : `+${cleanWa}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with Independence FMCG on WhatsApp (${formattedDisplayNumber})`}
      title={`Chat with us on WhatsApp (${formattedDisplayNumber})`}
      data-testid="floating-whatsapp-button"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 inline-flex items-center justify-center w-12 h-12 sm:w-auto sm:h-auto sm:pl-2 sm:pr-4 sm:py-2 sm:gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] sm:bg-[#15803D] sm:hover:bg-[#166534] text-white shadow-lg shadow-slate-900/20 ring-1 ring-black/10 transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#15803D]"
    >
      <span
        aria-hidden="true"
        className="flex items-center justify-center sm:w-8 sm:h-8 sm:rounded-full sm:bg-[#25D366] shrink-0"
      >
        <svg
          viewBox="0 0 32 32"
          width="24"
          height="24"
          className="w-7 h-7 sm:w-5 sm:h-5 text-white"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16 3C8.82 3 3 8.82 3 16c0 2.48.7 4.89 2.02 6.97L3.4 28.6l5.8-1.52A12.93 12.93 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.62c-2.08 0-4.12-.58-5.9-1.68l-.42-.26-3.44.9.92-3.35-.28-.44A10.56 10.56 0 0 1 5.38 16c0-5.86 4.76-10.62 10.62-10.62S26.62 10.14 26.62 16 21.86 26.62 16 26.62z" />
          <path d="M21.82 18.67c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.72.16-.21.32-.82 1.03-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.57-.94-.84-1.58-1.88-1.76-2.2-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.1-1.12 2.67s1.15 3.1 1.31 3.31c.16.21 2.26 3.45 5.48 4.84.76.33 1.36.53 1.82.67.77.25 1.47.21 2.02.13.62-.09 1.88-.77 2.15-1.51.26-.74.26-1.38.18-1.51-.08-.13-.29-.21-.61-.37z" />
        </svg>
      </span>
      <span className="hidden sm:inline text-sm font-semibold tracking-tight whitespace-nowrap">
        Chat with Us
      </span>
    </a>
  );
};

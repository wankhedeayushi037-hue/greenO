import { useState } from 'react';
import { Headphones, MessageCircle, Phone } from 'lucide-react';
import {
  buildWhatsAppSupportUrl,
  getCustomerSupportConfig,
} from '../../config/supportConfig';
import { CustomerSupportSheet } from '../CustomerSupportSheet';

interface CateringSupportStripProps {
  variant: 'main' | 'quote' | 'supply';
}

export function CateringSupportStrip({ variant }: CateringSupportStripProps) {
  const [supportNotice, setSupportNotice] = useState<string | null>(null);
  const [isSupportSheetOpen, setIsSupportSheetOpen] = useState(false);

  const supportConfig = getCustomerSupportConfig();
  const whatsAppUrl = buildWhatsAppSupportUrl(supportConfig);

  const handleUnavailableWhatsApp = () => {
    setSupportNotice('Customer support is currently unavailable');
  };

  const handleOpenCall = () => {
    setSupportNotice(null);
    setIsSupportSheetOpen(true);
  };

  return (
    <>
      {variant === 'main' && (
        <section
          aria-label="Need help"
          className="bg-white border-t border-[#E6EEE0] px-3 py-2.5 shrink-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Headphones
                className="w-4.5 h-4.5 text-[#1A290E] shrink-0"
                aria-hidden="true"
              />
              <span className="text-[13px] font-bold text-[#141F0A] whitespace-nowrap">
                Need help?
              </span>
            </div>

            <div className="h-5 w-px bg-[#DCE5D2] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-2 shrink-0">
              {whatsAppUrl ? (
                <a
                  id="catering-whatsapp-btn"
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[34px] px-3 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#478D1E] text-[#1A4E09] text-[12px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              ) : (
                <button
                  id="catering-whatsapp-btn"
                  type="button"
                  onClick={handleUnavailableWhatsApp}
                  className="h-[34px] px-3 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#478D1E] text-[#1A4E09] text-[12px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </button>
              )}

              <button
                id="catering-call-btn"
                type="button"
                onClick={handleOpenCall}
                className="h-[34px] px-3 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#478D1E] text-[#1A4E09] text-[12px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
                <span>Call</span>
              </button>
            </div>
          </div>

          {supportNotice && (
            <div
              role="status"
              className="mt-2 rounded-lg bg-[#EFF7E4] border border-[#CFE2B8] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-[#22580E]"
            >
              <span>{supportNotice}</span>
              <button
                type="button"
                onClick={() => setSupportNotice(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </section>
      )}

      {variant === 'quote' && (
        <div className="pt-1 space-y-2">
          <div className="flex items-center justify-center gap-3 text-[12.5px]">
            <span className="text-[#566348] font-medium">Need help?</span>
            <span className="h-3.5 w-px bg-[#DCE5D2]" aria-hidden="true" />
            {whatsAppUrl ? (
              <a
                id="catering-quote-whatsapp-btn"
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#1A5009] hover:underline cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            ) : (
              <button
                id="catering-quote-whatsapp-btn"
                type="button"
                onClick={handleUnavailableWhatsApp}
                className="inline-flex items-center gap-1 font-bold text-[#1A5009] hover:underline cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>WhatsApp</span>
              </button>
            )}
            <span className="h-3.5 w-px bg-[#DCE5D2]" aria-hidden="true" />
            <button
              id="catering-quote-call-btn"
              type="button"
              onClick={handleOpenCall}
              className="inline-flex items-center gap-1 font-bold text-[#1A5009] hover:underline cursor-pointer"
            >
              <Phone className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
              <span>Call</span>
            </button>
          </div>

          {supportNotice && (
            <div
              role="status"
              className="rounded-lg bg-[#EFF7E4] border border-[#CFE2B8] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-[#22580E]"
            >
              <span>{supportNotice}</span>
              <button
                type="button"
                onClick={() => setSupportNotice(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      {variant === 'supply' && (
        <div className="pt-1 space-y-2">
          <div className="flex items-center justify-center gap-4 text-[12px] min-[390px]:text-[12.5px]">
            {whatsAppUrl ? (
              <a
                id="catering-supply-whatsapp-btn"
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B2B0E] hover:text-[#2F7514] cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>WhatsApp for help</span>
              </a>
            ) : (
              <button
                id="catering-supply-whatsapp-btn"
                type="button"
                onClick={handleUnavailableWhatsApp}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B2B0E] hover:text-[#2F7514] cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>WhatsApp for help</span>
              </button>
            )}
            <span className="h-3.5 w-px bg-[#DCE5D2]" aria-hidden="true" />
            <button
              id="catering-supply-call-btn"
              type="button"
              onClick={handleOpenCall}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1B2B0E] hover:text-[#2F7514] cursor-pointer"
            >
              <Phone className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
              <span>Call for help</span>
            </button>
          </div>

          {supportNotice && (
            <div
              role="status"
              className="rounded-lg bg-[#EFF7E4] border border-[#CFE2B8] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-[#22580E]"
            >
              <span>{supportNotice}</span>
              <button
                type="button"
                onClick={() => setSupportNotice(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      <CustomerSupportSheet
        isOpen={isSupportSheetOpen}
        onClose={() => setIsSupportSheetOpen(false)}
      />
    </>
  );
}

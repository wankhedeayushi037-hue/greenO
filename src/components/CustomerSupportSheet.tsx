import { useEffect, useId, useRef, useState } from 'react';
import { Check, Clock, Copy, Headphones, Phone, X } from 'lucide-react';
import {
  buildTelSupportUrl,
  CustomerSupportConfig,
  formatBusinessSchedule,
  formatSupportNumberDisplay,
  getCustomerSupportConfig,
  normalizeTelNumber,
} from '../config/supportConfig';

interface CustomerSupportSheetProps {
  isOpen: boolean;
  onClose: () => void;
  configOverride?: Partial<CustomerSupportConfig>;
}

const EXIT_ANIMATION_MS = 180;

export function CustomerSupportSheet({
  isOpen,
  onClose,
  configOverride,
}: CustomerSupportSheetProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const headingId = useId();
  const descId = useId();

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => window.cancelAnimationFrame(raf);
    }

    setVisible(false);
    setCopied(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, EXIT_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Dismiss via Escape key while sheet is open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!rendered) return null;

  const config = getCustomerSupportConfig(configOverride);
  const telUrl = buildTelSupportUrl(config);
  const displayNumber = formatSupportNumberDisplay(config);
  const copyValue = normalizeTelNumber(config.callNumber) || displayNumber;
  const schedule = formatBusinessSchedule(config);

  const handleCopyNumber = async () => {
    if (!copyValue) return;
    let didCopy = false;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(copyValue);
        didCopy = true;
      } catch {
        didCopy = false;
      }
    }

    if (!didCopy && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = copyValue;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2400);
    }
  };

  return (
    <div
      id="customer-support-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      aria-describedby={descId}
      onClick={onClose}
      className={`absolute inset-0 z-50 flex items-end bg-[#141F0A]/50 transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        id="customer-support-sheet"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-h-[85%] rounded-t-[22px] bg-white border-t border-[#E3ECD8] shadow-[0_-12px_32px_rgba(20,31,10,0.18)] flex flex-col overflow-hidden pb-[max(14px,env(safe-area-inset-bottom))] transition-transform duration-200 ease-out motion-reduce:transition-none ${
          visible ? 'translate-y-0' : 'translate-y-6'
        }`}
      >
        {/* Subtle handle bar */}
        <div className="pt-2 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-[#DCE6D0]" />
        </div>

        {/* Sheet Header */}
        <div className="px-4 pt-1.5 pb-3 border-b border-[#EBF1E4] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#EDF6E2] border border-[#D4E6BF] flex items-center justify-center text-[#2F7514] shrink-0">
              <Headphones className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id={headingId}
                className="font-sans text-[15.5px] font-extrabold text-[#111D07] leading-tight truncate"
              >
                Customer Support
              </h2>
              <p
                id={descId}
                className="text-[11px] text-[#556347] leading-tight truncate"
              >
                greenO Helpline &amp; Assistance
              </p>
            </div>
          </div>

          <button
            id="support-sheet-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close customer support"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Sheet Body */}
        <div className="px-4 pt-3.5 pb-2 space-y-3 overflow-y-auto no-scrollbar">
          {telUrl && displayNumber ? (
            <>
              {/* Official Number + Copy */}
              <div className="rounded-2xl bg-[#F6FAF0] border border-[#DCE8CD] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4D5E33]">
                      Official Helpline Number
                    </p>
                    <p
                      id="support-official-number"
                      className="mt-0.5 text-[15px] min-[360px]:text-[17px] font-extrabold text-[#141F0A] tracking-tight tabular-nums whitespace-nowrap"
                    >
                      {displayNumber}
                    </p>
                  </div>

                  <button
                    id="support-copy-number-btn"
                    type="button"
                    onClick={handleCopyNumber}
                    className={`shrink-0 h-8 px-2.5 min-[360px]:px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      copied
                        ? 'bg-[#2F7514] border-[#2F7514] text-white'
                        : 'bg-white border-[#C8DDB0] text-[#22580E] hover:bg-[#EFF7E4]'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Number copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Number</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Business Hours */}
                <div className="pt-2 border-t border-[#E0EAD3] flex items-start gap-2 text-[11.5px] text-[#3F4D31]">
                  <Clock
                    className="w-3.5 h-3.5 text-[#3F7E1C] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-snug">
                    <p className="font-semibold text-[#1E2C12]">
                      Business Hours
                    </p>
                    {schedule ? (
                      <p id="support-business-hours">
                        {schedule} ({config.timeZone})
                      </p>
                    ) : (
                      <p id="support-business-hours">
                        Hours not configured ({config.timeZone})
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions: Call Now (native tel: link) + Cancel */}
              <div className="space-y-2 pt-0.5">
                <a
                  id="support-call-now-btn"
                  href={telUrl}
                  className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-[#589C23] to-[#2F7514] hover:brightness-105 active:scale-[0.985] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-all shadow-[0_4px_12px_rgba(47,117,20,0.22)]"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call Now</span>
                </a>

                <button
                  id="support-cancel-btn"
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[42px] rounded-full bg-white hover:bg-[#F5F9EE] active:scale-[0.99] border border-[#D4E2C4] text-[#22580E] text-[13px] font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Friendly Unconfigured Support State */}
              <div
                id="support-unavailable-notice"
                role="status"
                className="rounded-2xl bg-[#F6FAF0] border border-[#DCE8CD] p-4 space-y-2 text-center"
              >
                <p className="text-[13.5px] font-bold text-[#141F0A]">
                  Customer support is currently unavailable
                </p>
                <p className="text-[11.5px] text-[#556347] leading-relaxed">
                  Our official customer support line has not been configured yet. Please check back soon.
                </p>
                {schedule && (
                  <p className="pt-1 text-[11px] font-medium text-[#3F4D31]">
                    Business Hours: {schedule} ({config.timeZone})
                  </p>
                )}
              </div>

              <button
                id="support-cancel-btn"
                type="button"
                onClick={onClose}
                className="w-full min-h-[42px] rounded-full bg-white hover:bg-[#F5F9EE] active:scale-[0.99] border border-[#D4E2C4] text-[#22580E] text-[13px] font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

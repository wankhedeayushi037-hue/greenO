import {
  ChangeEvent,
  ClipboardEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { X } from 'lucide-react';
import { LOGIN_ARTWORK_URL } from '../utils/assetPreloader';
import { SingleViewportScreen } from './layout/MobileLayout';

interface LoginSignupScreenProps {
  initialMobileNumber: string;
  onMobileNumberChange: (digits: string) => void;
  onBack: () => void;
  onSendOtp: (digits: string) => void;
  onContinueAsGuest: () => void;
}

type LegalDocType = 'terms' | 'privacy' | null;

function sanitizeMobileDigits(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, '');
  if (digitsOnly.length > 10) {
    if (digitsOnly.startsWith('91') && digitsOnly.length >= 12) {
      return digitsOnly.slice(2, 12);
    }
    if (digitsOnly.startsWith('0') && digitsOnly.length >= 11) {
      return digitsOnly.slice(1, 11);
    }
    return digitsOnly.slice(-10);
  }
  return digitsOnly.slice(0, 10);
}

function getMobileValidationError(digits: string): string {
  if (!digits) {
    return 'Please enter your 10-digit mobile number.';
  }
  if (digits.length < 10) {
    return `Enter all 10 digits (${digits.length}/10 entered).`;
  }
  if (!/^[6-9]\d{9}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) {
    return 'Enter a valid 10-digit mobile number starting with 6–9.';
  }
  return '';
}

export function LoginSignupScreen({
  initialMobileNumber,
  onMobileNumberChange,
  onBack,
  onSendOtp,
  onContinueAsGuest,
}: LoginSignupScreenProps) {
  const [digits, setDigits] = useState<string>(() =>
    sanitizeMobileDigits(initialMobileNumber)
  );
  const [blurredWithValue, setBlurredWithValue] = useState(false);
  const [pastedInvalid, setPastedInvalid] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalDocType>(null);
  const [artworkError, setArtworkError] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    setDigits(sanitizeMobileDigits(initialMobileNumber));
  }, [initialMobileNumber]);

  useEffect(() => {
    if (!legalModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLegalModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [legalModal]);

  const validationError = getMobileValidationError(digits);
  const isValid = validationError === '';

  // Never show red border or validation error on initial open or mid-typing of 1-9 digits
  const showInlineError =
    !isValid &&
    (submitAttempted ||
      pastedInvalid ||
      digits.length === 10 ||
      (blurredWithValue && digits.length > 0));

  const updateDigits = (nextDigits: string) => {
    setDigits(nextDigits);
    onMobileNumberChange(nextDigits);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizeMobileDigits(e.target.value);
    setPastedInvalid(false);
    if (cleaned.length === 0) {
      setBlurredWithValue(false);
    }
    updateDigits(cleaned);
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    const cleaned = sanitizeMobileDigits(pastedText);
    const err = getMobileValidationError(cleaned);
    setPastedInvalid(err !== '');
    updateDigits(cleaned);
  };

  const handleBlur = () => {
    if (digits.length > 0) {
      setBlurredWithValue(true);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!isValid || submittingRef.current) {
      inputRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    onSendOtp(digits);

    window.setTimeout(() => {
      submittingRef.current = false;
      setIsSubmitting(false);
    }, 350);
  };

  const handleGuestClick = () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    onContinueAsGuest();
    window.setTimeout(() => {
      submittingRef.current = false;
    }, 300);
  };

  const handleInputFocus = () => {
    // Only scroll into view if the viewport is constrained (e.g. mobile keyboard opened)
    window.setTimeout(() => {
      const container = document.getElementById('login-screen');
      if (container && container.scrollHeight > container.clientHeight) {
        inputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 180);
  };

  return (
    <SingleViewportScreen
      id="login-screen"
      ariaLabel="greenO Log In / Sign Up"
      className="bg-gradient-to-b from-[#F3F7E3] via-[#ECF4D8] to-[#F3F7E8]"
    >
      {/* Top Hero Artwork Section: Exact original greenO logo, tagline, farm landscape & updated greenO Produce Basket */}
      <div className="relative w-full shrink-0">
        {!artworkError ? (
          <div className="relative w-full aspect-[941/738] overflow-hidden bg-[#F3F7E3]">
            <img
              src={LOGIN_ARTWORK_URL}
              alt="greenO — Freshness for Every Need with farm fresh produce basket"
              decoding="async"
              onError={() => setArtworkError(true)}
              className="block w-full h-auto select-none pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-b from-transparent to-[#F0F6DF]"
            />

            <button
              id="login-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Back to Landing Page"
              className="absolute rounded-full cursor-pointer bg-transparent hover:bg-[#243114]/5 active:scale-[0.94] transition-transform duration-100 touch-manipulation flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#316B1E]"
              style={{
                left: '2.6%',
                top: '8.2%',
                width: '44px',
                height: '44px',
              }}
            />
          </div>
        ) : (
          <div className="relative px-4 pt-3 pb-3 text-center">
            <button
              id="login-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Back to Landing Page"
              className="absolute left-3 top-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1A1D16] hover:bg-[#243114]/5 cursor-pointer"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                ←
              </span>
            </button>
            <p className="pt-3 font-sans text-3xl font-bold text-[#316B1E]">
              greenO
            </p>
            <p className="mt-1 text-sm font-medium text-[#1A1D16]">
              Freshness for Every Need
            </p>
          </div>
        )}
      </div>

      {/* Genuine Interactive Form Card: proportional cqh layout with balanced 12-16px spacing above the footer */}
      <div className="relative z-10 px-[clamp(12px,4cqw,18px)] pt-[clamp(0px,1.4cqh,16px)] pb-[clamp(4px,1.8cqh,16px)] flex-1 flex flex-col justify-end">
        <section className="w-full flex-1 max-h-[clamp(250px,51.5cqh,475px)] flex flex-col justify-center rounded-[24px] bg-[#FEFEF9] px-[clamp(14px,5cqw,24px)] py-[clamp(4px,2.6cqh,28px)] shadow-[0_8px_24px_rgba(36,49,20,0.06)]">
          <h1
            className="font-sans text-center text-[clamp(20px,3.1cqh,26px)] font-bold tracking-tight text-[#1A1D16] leading-tight"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Log In / Sign Up
          </h1>
          <p className="mt-[clamp(1px,0.7cqh,8px)] text-center text-[clamp(12px,1.7cqh,14.5px)] text-[#4A5043] leading-snug">
            Enter your mobile number to continue.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-[clamp(4px,2.1cqh,22px)]">
            <label
              htmlFor="mobile-number-input"
              className="block text-[clamp(12.5px,3.4cqw,13.5px)] font-semibold text-[#1A1D16] leading-snug"
            >
              Mobile Number
            </label>

            <div
              className={`mt-0.5 flex items-center rounded-xl bg-white border transition-colors ${
                showInlineError
                  ? 'border-[#B42318] focus-within:border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/15'
                  : 'border-[#D4D8CE] focus-within:border-[#316B1E] focus-within:ring-2 focus-within:ring-[#316B1E]/15'
              }`}
            >
              <span
                className="pl-[clamp(10px,3.2cqw,14px)] pr-[clamp(8px,2.5cqw,12px)] text-[clamp(13.5px,3.8cqw,15px)] font-semibold text-[#1A1D16] select-none shrink-0"
                aria-label="Country code India plus 91"
              >
                +91
              </span>
              <span className="h-5 w-px bg-[#D4D8CE] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                id="mobile-number-input"
                name="mobileNumber"
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel-national"
                maxLength={10}
                value={digits}
                onChange={handleChange}
                onPaste={handlePaste}
                onBlur={handleBlur}
                onFocus={handleInputFocus}
                placeholder="Enter 10-digit mobile number"
                aria-invalid={showInlineError}
                aria-describedby="mobile-number-error"
                className="w-full h-[clamp(38px,5.6cqh,50px)] px-[clamp(8px,2.8cqw,12px)] py-1.5 bg-transparent text-[clamp(13.5px,3.8cqw,15px)] text-[#1A1D16] placeholder:text-[#868B80] placeholder:text-[clamp(11.5px,3.4cqw,14.5px)] focus:outline-none tabular-nums"
              />
            </div>

            {/* Reserved single-line slot prevents layout shift on validation errors */}
            <div className="h-[14px] mt-0.5 flex items-center">
              {showInlineError && (
                <p
                  id="mobile-number-error"
                  role="alert"
                  className="text-[11.5px] leading-none font-medium text-[#B42318] truncate"
                >
                  {validationError}
                </p>
              )}
            </div>

            <button
              id="send-otp-btn"
              type="submit"
              aria-disabled={!isValid || isSubmitting}
              className={`mt-[clamp(2px,0.5cqh,6px)] w-full h-[clamp(38px,5.6cqh,50px)] rounded-xl text-[15.5px] font-semibold text-white transition-all duration-100 touch-manipulation ${
                isValid && !isSubmitting
                  ? 'bg-[#316B1E] hover:bg-[#275718] active:scale-[0.98] cursor-pointer shadow-sm'
                  : 'bg-[#316B1E] opacity-85 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>

          {/* Terms of Service & Privacy Policy */}
          <p className="mt-[clamp(4px,1.8cqh,18px)] text-center text-[clamp(11px,1.45cqh,12.5px)] leading-[1.4] text-[#4A5043] px-2">
            By continuing, you agree to our{' '}
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="text-[#2B6B1B] underline underline-offset-2 font-medium hover:text-[#1F4F13] cursor-pointer"
            >
              Terms of Service
            </button>{' '}
            and acknowledge our{' '}
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="text-[#2B6B1B] underline underline-offset-2 font-medium hover:text-[#1F4F13] cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </p>

          {/* Continue as Guest */}
          <div className="mt-[clamp(2px,1.4cqh,16px)] text-center">
            <button
              id="continue-guest-btn"
              type="button"
              onClick={handleGuestClick}
              className="min-h-[clamp(34px,4.8cqh,44px)] px-4 inline-flex items-center justify-center text-[15px] font-semibold text-[#2B6B1B] underline underline-offset-4 hover:text-[#1F4F13] active:scale-[0.98] transition-transform duration-100 cursor-pointer"
            >
              Continue as Guest
            </button>
          </div>
        </section>
      </div>

      {/* Original Bottom Soft Green Curved Background Artwork */}
      <div className="pointer-events-none shrink-0 w-full overflow-hidden leading-none">
        {!artworkError ? (
          <div className="relative w-full aspect-[941/96] overflow-hidden bg-[#F3F7E8]">
            <img
              src={LOGIN_ARTWORK_URL}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="block w-full h-auto select-none"
              style={{ marginTop: '-167.48%' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-3.5 bg-gradient-to-b from-[#F1F6E3] to-transparent"
            />
          </div>
        ) : (
          <div className="h-[36px] w-full bg-[#D8EEB4]" />
        )}
      </div>


      {/* Accessible Terms / Privacy Modal Container */}
      {legalModal && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#18210B]/50 animate-screen-enter"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#FEFEF9] p-6 shadow-2xl border-t border-[#243114]/10 max-h-[75%] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2
                id="legal-modal-title"
                className="font-sans text-lg font-bold text-[#1A1D16]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {legalModal === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close legal notice"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#4A5043] hover:bg-[#EEF5DB] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm text-[#4A5043] leading-relaxed">
              {legalModal === 'terms'
                ? 'Terms of Service container prepared for greenO. Official policy terms will be published here once provided.'
                : 'Privacy Policy container prepared for greenO. Official privacy disclosures will be published here once provided.'}
            </p>

            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#316B1E] hover:bg-[#275718] text-white text-sm font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </SingleViewportScreen>
  );
}

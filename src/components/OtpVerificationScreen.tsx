import {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { formatMaskedIndianNumber } from '../navigation/router';
import { OTP_ARTWORK_URL } from '../utils/assetPreloader';
import { SingleViewportScreen } from './layout/MobileLayout';

interface OtpVerificationScreenProps {
  mobileNumber: string;
  onBack: () => void;
  onVerifyOtp: (otpCode: string) => { ok: true } | { ok: false; error: string };
  onResendOtp: () => void;
}

const RESEND_COUNTDOWN_SECONDS = 30;
const OTP_LENGTH = 6;

export function OtpVerificationScreen({
  mobileNumber,
  onBack,
  onVerifyOtp,
  onResendOtp,
}: OtpVerificationScreenProps) {
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: OTP_LENGTH }, () => '')
  );
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(RESEND_COUNTDOWN_SECONDS);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [artworkError, setArtworkError] = useState<boolean>(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const submittingRef = useRef(false);

  // Focus first OTP box cleanly on initial mount
  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 60);
    return () => window.clearTimeout(focusTimer);
  }, []);

  // Single 30-second countdown interval with clean unmount & restart safety
  useEffect(() => {
    if (secondsLeft <= 0) return;

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [secondsLeft]);

  const code = digits.join('');
  const isComplete = /^\d{6}$/.test(code);
  const maskedPhone = formatMaskedIndianNumber(mobileNumber);

  const handleDigitChange = (index: number, rawValue: string) => {
    const onlyDigits = rawValue.replace(/\D/g, '');
    setErrorMsg('');

    if (!onlyDigits) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Handle multi-digit autofill or fast typing inside a single box
    if (onlyDigits.length > 1) {
      const chars = onlyDigits.slice(0, OTP_LENGTH - index).split('');
      setDigits((prev) => {
        const next = [...prev];
        chars.forEach((ch, offset) => {
          next[index + offset] = ch;
        });
        return next;
      });
      const targetIdx = Math.min(OTP_LENGTH - 1, index + chars.length);
      inputRefs.current[targetIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = onlyDigits;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      setErrorMsg('');
      if (digits[index]) {
        e.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[index] = '';
          return next;
        });
        return;
      }
      if (index > 0) {
        e.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      return;
    }

    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedDigits = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);

    if (!pastedDigits) return;

    setErrorMsg('');
    const nextDigits = Array.from({ length: OTP_LENGTH }, (_, i) => {
      const pastedIdx = i - (pastedDigits.length === OTP_LENGTH ? 0 : index);
      if (pastedIdx >= 0 && pastedIdx < pastedDigits.length) {
        return pastedDigits[pastedIdx];
      }
      return pastedDigits.length === OTP_LENGTH ? '' : digits[i];
    });

    setDigits(nextDigits);
    const focusTarget =
      pastedDigits.length === OTP_LENGTH
        ? OTP_LENGTH - 1
        : Math.min(OTP_LENGTH - 1, index + pastedDigits.length);
    inputRefs.current[focusTarget]?.focus();
  };

 const handleSubmit = (e: FormEvent) => {
  e.preventDefault();

  if (submittingRef.current) return;

  const otpCode = digits.join('');

  if (!/^\d{6}$/.test(otpCode)) {
    setErrorMsg('Please enter all 6 digits.');
    return;
  }

  submittingRef.current = true;
  setIsSubmitting(true);
  setErrorMsg('');

  // Close the mobile keyboard
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }

  try {
    const result = onVerifyOtp(otpCode);

    if (!result.ok) {
      setErrorMsg(result.error);
    }
  } catch {
    setErrorMsg('Verification failed. Please try again.');
  } finally {
    submittingRef.current = false;
    setIsSubmitting(false);
  }
};

  const handleResendClick = () => {
    if (secondsLeft > 0) return;
    onResendOtp();
    setErrorMsg('');
    setDigits(Array.from({ length: OTP_LENGTH }, () => ''));
    setSecondsLeft(RESEND_COUNTDOWN_SECONDS);
    inputRefs.current[0]?.focus();
  };

  const handleBoxFocus = (index: number) => {
    setFocusedIndex(index);
    window.setTimeout(() => {
      const container = document.getElementById('otp-screen');
      if (container && container.scrollHeight > container.clientHeight) {
        inputRefs.current[index]?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      }
    }, 160);
  };

  const formattedCountdown = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <SingleViewportScreen
      id="otp-screen"
      ariaLabel="greenO OTP Verification"
      className="bg-[#FBF6F0] text-[#1D2B0D] justify-between"
    >
      {/* Top Artwork Slice: Excludes phone status bar; preserves original circular back arrow, greenO logo & fruit security illustration */}
      <div className="relative w-full shrink-0">
        {!artworkError ? (
          <div className="relative w-full aspect-[1046/485] overflow-hidden bg-[#FBF6F0]">
            <img
              src={OTP_ARTWORK_URL}
              alt="greenO security verification illustration with fresh apple, grapes, and citrus"
              decoding="async"
              onError={() => setArtworkError(true)}
              className="block w-full h-auto select-none pointer-events-none"
              style={{ marginTop: '-6.69%' }}
            />
            <button
              id="otp-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Back to Login / Signup"
              className="absolute rounded-full cursor-pointer bg-transparent hover:bg-[#1D2B0D]/5 active:scale-[0.94] transition-transform duration-100 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#316B1E]"
              style={{
                left: '10.13%',
                top: '16.91%',
                width: '44px',
                height: '44px',
                transform: 'translate(-50%, -50%)',
              }}
            />
          </div>
        ) : (
          <div className="relative px-4 pt-4 pb-3 text-center">
            <button
              id="otp-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Back to Login / Signup"
              className="absolute left-3 top-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white shadow-sm text-[#1D2B0D] cursor-pointer"
            >
              <span aria-hidden="true" className="text-lg">
                ←
              </span>
            </button>
            <p className="pt-2 font-sans text-2xl font-bold text-[#3F7A18]">
              greenO
            </p>
          </div>
        )}
      </div>

      {/* Interactive OTP Content Section */}
      <div className="relative z-10 px-[clamp(14px,4.5cqw,24px)] flex-1 flex flex-col justify-center">
        <div className="w-full text-center">
          <h1 className="font-display text-[clamp(22px,3.6cqh,30px)] font-bold tracking-tight text-[#1E350B] leading-tight">
            Verify your number
          </h1>

          <p className="mt-[clamp(4px,1cqh,8px)] text-[clamp(13px,3.5cqw,14.5px)] text-[#4B5340] leading-snug">
            Enter the 6-digit code sent to
          </p>

          <div className="mt-1 flex items-center justify-center gap-2.5 text-[clamp(14px,3.8cqw,15.5px)]">
            <span
              id="otp-masked-phone"
              className="font-bold text-[#1A240E] tabular-nums"
            >
              {maskedPhone}
            </span>
            <span className="h-4 w-px bg-[#D3D1C7]" aria-hidden="true" />
            <button
              id="otp-change-btn"
              type="button"
              onClick={onBack}
              className="min-h-[36px] px-1 font-semibold text-[#3F7A18] underline underline-offset-4 hover:text-[#2D5A10] cursor-pointer"
            >
              Change
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-[clamp(12px,2.8cqh,26px)]">
            {/* 6 Individual OTP Boxes */}
            <div
              className="grid grid-cols-6 gap-[clamp(5px,2cqw,10px)] max-w-[340px] mx-auto"
              role="group"
              aria-label="6-digit OTP code"
            >
              {digits.map((digit, index) => {
                const isActive = focusedIndex === index;
                const hasError = Boolean(errorMsg);
                return (
                  <input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    id={`otp-box-${index}`}
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={(e) => handlePaste(index, e)}
                    onFocus={() => handleBoxFocus(index)}
                    aria-label={`OTP digit ${index + 1}`}
                    aria-invalid={hasError}
                    className={`w-full aspect-[46/52] max-h-[54px] rounded-xl text-center text-[clamp(18px,4.8cqw,21px)] font-semibold tabular-nums text-[#1A240E] bg-[#FDFBF7] transition-colors focus:outline-none ${
                      hasError
                        ? 'border-2 border-[#B42318]'
                        : isActive
                        ? 'border-2 border-[#3F7A18] bg-white shadow-[0_2px_8px_rgba(63,122,24,0.12)]'
                        : 'border border-[#C9C7BD]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Reserved Error Slot */}
            <div className="h-[20px] mt-1.5 flex items-center justify-center">
              {errorMsg && (
                <p
                  id="otp-error-msg"
                  role="alert"
                  className="text-[12px] font-medium text-[#B42318]"
                >
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Resend OTP Countdown / Action */}
            <div className="mt-[clamp(6px,1.6cqh,16px)] text-center">
              <p className="text-[13.5px] text-[#4B5340]">
                Didn&apos;t receive the code?
              </p>
              {secondsLeft > 0 ? (
                <p
                  id="otp-resend-timer"
                  className="mt-0.5 text-[14px] font-bold text-[#3D4633] tabular-nums"
                >
                  Resend OTP in {formattedCountdown}
                </p>
              ) : (
                <button
                  id="otp-resend-btn"
                  type="button"
                  onClick={handleResendClick}
                  className="mt-0.5 min-h-[36px] px-3 text-[14px] font-bold text-[#3F7A18] underline underline-offset-4 hover:text-[#2D5A10] cursor-pointer"
                >
                  Resend OTP
                </button>
              )}
            </div>

            {/* Verify & Continue Button */}
            <button
              id="verify-continue-btn"
              type="submit"
              disabled={!isComplete || isSubmitting}
              className={`mt-[clamp(12px,2.6cqh,24px)] w-full max-w-[330px] mx-auto h-[48px] rounded-full inline-flex items-center justify-center gap-2 text-[15.5px] font-semibold transition-all duration-100 touch-manipulation ${
                isComplete && !isSubmitting
                  ? 'bg-[#316B1E] hover:bg-[#275718] active:scale-[0.98] text-white shadow-sm cursor-pointer'
                  : 'bg-[#CBD3B4] text-[#4D5642] cursor-not-allowed'
              }`}
            >
              <span>{isSubmitting ? 'Verifying...' : 'Verify & Continue'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {/* Security Assurance Note */}
          <div className="mt-[clamp(10px,2cqh,18px)] flex items-center justify-center gap-2 text-[12px] text-[#4B5340]">
            <ShieldCheck
              className="w-4 h-4 text-[#4C8720] shrink-0"
              aria-hidden="true"
            />
            <span>We use your number to verify your account.</span>
          </div>
        </div>
      </div>

      {/* Original Bottom Wavy Sage Artwork Slice */}
      <div className="pointer-events-none shrink-0 w-full overflow-hidden">
        {!artworkError ? (
          <div className="w-full aspect-[1046/84] overflow-hidden bg-[#FBF6F0]">
            <img
              src={OTP_ARTWORK_URL}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="block w-full h-auto select-none"
              style={{ marginTop: '-135.75%' }}
            />
          </div>
        ) : (
          <div className="h-[24px] w-full bg-[#E9EDD8]" />
        )}
      </div>
    </SingleViewportScreen>
  );
}

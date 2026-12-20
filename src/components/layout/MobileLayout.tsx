import { ReactNode, RefObject, useEffect, useState } from 'react';

/**
 * Permanent greenO Mobile-First Responsive Design Standard
 */

export const SUPPORTED_MOBILE_WIDTHS = [320, 360, 375, 390, 412, 430, 480] as const;

export const DESKTOP_PREVIEW_REFERENCE = {
  width: 390,
  height: 844,
} as const;

interface MobileAppShellProps {
  children: ReactNode;
  transitionKey?: string;
}

export function MobileAppShell({ children, transitionKey }: MobileAppShellProps) {
  const [viewportHeight, setViewportHeight] = useState<string>('100dvh');
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    let baselineHeight = Math.max(window.innerHeight, vv?.height ?? window.innerHeight);

    const syncViewport = () => {
      const currentHeight = vv?.height ?? window.innerHeight;
      if (currentHeight > baselineHeight) {
        baselineHeight = currentHeight;
      }
      const isCompactByKeyboard =
        window.innerWidth < 768 && baselineHeight - currentHeight > 120;
      setKeyboardOpen(isCompactByKeyboard);
      setViewportHeight(`${Math.round(currentHeight)}px`);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    vv?.addEventListener('resize', syncViewport);

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      vv?.removeEventListener('resize', syncViewport);
    };
  }, []);

  return (
    <div
      className="w-full overflow-hidden bg-[#E9EED8] flex items-center justify-center"
      style={{ height: viewportHeight }}
      data-keyboard-open={keyboardOpen ? 'true' : 'false'}
    >
      {/* 100% full-bleed responsive container on mobile (<768px); 390x844 reference preview frame on desktop */}
      <div className="mobile-app-shell relative h-full w-full md:w-[390px] md:h-[min(844px,94dvh)] md:rounded-[32px] md:shadow-2xl md:border md:border-[#243114]/15 overflow-hidden bg-white">
        <div key={transitionKey} className="h-full w-full min-h-0 animate-screen-enter">
          {children}
        </div>
      </div>
    </div>
  );
}

interface SingleViewportScreenProps {
  id?: string;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  scrollableWhenConstrained?: boolean;
  includeSafeAreaPadding?: boolean;
  dataAttributes?: Record<string, string | number | undefined>;
}

/**
 * Standard container for single-viewport onboarding & authentication screens
 * (Splash, Landing, Login / Signup, OTP Verification).
 */
export function SingleViewportScreen({
  id,
  ariaLabel,
  children,
  className = '',
  scrollableWhenConstrained = true,
  includeSafeAreaPadding = true,
  dataAttributes,
}: SingleViewportScreenProps) {
  const overflowClass = scrollableWhenConstrained
    ? 'overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar'
    : 'overflow-hidden';

  const safeAreaClass = includeSafeAreaPadding
    ? 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'
    : '';

  return (
    <main
      id={id}
      aria-label={ariaLabel}
      className={`relative h-full w-full flex flex-col m-0 p-0 ${overflowClass} ${safeAreaClass} ${className}`}
      {...dataAttributes}
    >
      {children}
    </main>
  );
}

interface ScrollableScreenProps {
  id?: string;
  ariaLabel: string;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  scrollRef?: RefObject<HTMLElement | null>;
  className?: string;
  mainClassName?: string;
}

/**
 * Single primary scrolling container with sticky safe-area header and
 * fixed bottom navigation anchored cleanly inside the mobile viewport.
 */
export function ScrollableScreen({
  id,
  ariaLabel,
  header,
  footer,
  children,
  scrollRef,
  className = 'bg-white text-[#141F0A]',
  mainClassName = '',
}: ScrollableScreenProps) {
  return (
    <div
      id={id}
      className={`relative h-full min-h-0 w-full flex flex-col overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${className}`}
      aria-label={ariaLabel}
    >
      {header}
      <main
        ref={scrollRef}
        className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar ${mainClassName}`}
      >
        {children}
      </main>
      {footer}
    </div>
  );
}

interface MobileChromeBarProps {
  children: ReactNode;
  className?: string;
}

export function MobileTopBar({ children, className = '' }: MobileChromeBarProps) {
  return (
    <header
      className={`shrink-0 z-20 pt-[env(safe-area-inset-top)] ${className}`}
    >
      <div className="px-[clamp(12px,4cqw,20px)] h-13 flex items-center justify-between gap-3">
        {children}
      </div>
    </header>
  );
}

export function MobileBottomBar({
  children,
  ariaLabel,
  className = '',
}: MobileChromeBarProps & { ariaLabel: string }) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`shrink-0 sticky bottom-0 z-30 pb-[env(safe-area-inset-bottom)] ${className}`}
    >
      <div className="h-[56px] px-[clamp(4px,2cqw,12px)] grid grid-cols-4 items-center">
        {children}
      </div>
    </nav>
  );
}

interface ResponsiveSectionProps {
  children: ReactNode;
  className?: string;
}

export function ResponsiveSection({
  children,
  className = '',
}: ResponsiveSectionProps) {
  return (
    <div className={`w-full px-[clamp(12px,4cqw,20px)] ${className}`}>
      {children}
    </div>
  );
}

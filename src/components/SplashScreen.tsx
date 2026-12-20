import { SyntheticEvent, useCallback, useEffect, useRef, useState } from 'react';
import { preloadLandingImage, SPLASH_IMAGE_URL } from '../utils/assetPreloader';
import { SingleViewportScreen } from './layout/MobileLayout';

interface SplashScreenProps {
  onComplete: () => void;
}

// Original splash animation duration (8000 ms) after GIF load
const SPLASH_CYCLE_MS = 8000;
const SPLASH_NETWORK_SAFETY_MS = 6000;
const SPLASH_ERROR_FALLBACK_MS = 1200;

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [splashState, setSplashState] = useState<'active' | 'complete'>('active');
  const [imageError, setImageError] = useState(false);
  const [naturalRatio, setNaturalRatio] = useState<number | null>(null);

  const imgRef = useRef<HTMLImageElement>(null);
  const completedRef = useRef(false);
  const cycleStartedRef = useRef(false);
  const cycleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimers = useCallback(() => {
    if (cycleTimerRef.current !== null) {
      window.clearTimeout(cycleTimerRef.current);
      cycleTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearTimers();
    setSplashState('complete');
    onCompleteRef.current();
  }, [clearTimers]);

  const startPostLoadCycle = useCallback(
    (durationMs: number) => {
      if (completedRef.current || cycleStartedRef.current) return;
      cycleStartedRef.current = true;
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      cycleTimerRef.current = window.setTimeout(() => {
        triggerComplete();
      }, durationMs);
    },
    [triggerComplete]
  );

  useEffect(() => {
    // Preload and decode Landing Page image simultaneously while Splash plays
    void preloadLandingImage();

    // Handle cached GIF that already completed loading before React attached onLoad
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setNaturalRatio(imgEl.naturalWidth / imgEl.naturalHeight);
      startPostLoadCycle(SPLASH_CYCLE_MS);
    } else {
      // Network safety timeout only if GIF stalls indefinitely
      safetyTimerRef.current = window.setTimeout(() => {
        triggerComplete();
      }, SPLASH_NETWORK_SAFETY_MS);
    }

    return () => {
      clearTimers();
    };
  }, [clearTimers, startPostLoadCycle, triggerComplete]);

  const handleImageLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      setNaturalRatio(naturalWidth / naturalHeight);
    }
    startPostLoadCycle(SPLASH_CYCLE_MS);
  };

  const handleImageError = () => {
    setImageError(true);
    startPostLoadCycle(SPLASH_ERROR_FALLBACK_MS);
  };

  return (
    <SingleViewportScreen
      id="splash-screen"
      ariaLabel="greenO Splash Screen"
      className="splash-backdrop items-center justify-center"
      scrollableWhenConstrained={false}
      includeSafeAreaPadding={false}
      dataAttributes={{
        'data-splash-duration': SPLASH_CYCLE_MS,
        'data-splash-state': splashState,
      }}
    >
      {!imageError ? (
        <img
          ref={imgRef}
          src={SPLASH_IMAGE_URL}
          alt="greenO Splash Screen"
          decoding="async"
          onLoad={handleImageLoad}
          onError={handleImageError}
          className="splash-edge-blend relative z-10 block h-auto select-none"
          style={
            naturalRatio
              ? {
                  width: `min(100cqw, calc(100cqh * ${naturalRatio}))`,
                  height: 'auto',
                }
              : {
                  width: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                }
          }
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-6">
          <span className="font-display text-4xl font-bold tracking-tight text-[#243114]">
            greenO
          </span>
        </div>
      )}
    </SingleViewportScreen>
  );
}

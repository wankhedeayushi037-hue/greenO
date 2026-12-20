import { useRef, useState } from 'react';
import { getLandingPreloadStatus, LANDING_IMAGE_URL } from '../utils/assetPreloader';
import { SingleViewportScreen } from './layout/MobileLayout';

interface LandingPageProps {
  onStartShopping: () => void;
}

export function LandingPage({ onStartShopping }: LandingPageProps) {
  const [shoppingStarted, setShoppingStarted] = useState(false);
  const [imageError, setImageError] = useState(
    () => getLandingPreloadStatus().landingFailed
  );
  const navigatingRef = useRef(false);

  const handleStart = () => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setShoppingStarted(true);
    onStartShopping();
    window.setTimeout(() => {
      navigatingRef.current = false;
    }, 300);
  };

  return (
    <SingleViewportScreen
      id="landing-page"
      ariaLabel="greenO Landing Page"
      className="landing-backdrop items-center justify-center"
      scrollableWhenConstrained={false}
      includeSafeAreaPadding={false}
      dataAttributes={{
        'data-shopping-started': shoppingStarted ? 'true' : 'false',
      }}
    >
      {!imageError ? (
        <div
          className="relative z-10 shrink-0 aspect-[941/1672]"
          style={{
            width: 'min(100cqw, calc(100cqh * 941 / 1672))',
            height: 'min(100cqh, calc(100cqw * 1672 / 941))',
          }}
        >
          <img
            src={LANDING_IMAGE_URL}
            alt="greenO - Freshness for every need"
            decoding="async"
            onError={() => setImageError(true)}
            className="landing-edge-blend block h-full w-full select-none"
          />
          <button
            id="start-shopping-btn"
            type="button"
            onClick={handleStart}
            disabled={shoppingStarted}
            aria-label="Start Shopping"
            className="absolute rounded-full cursor-pointer bg-transparent border-0 p-0 touch-manipulation transition-transform duration-100 hover:bg-white/10 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 disabled:pointer-events-none"
            style={{
              left: '23.91%',
              top: '87.32%',
              width: '52.07%',
              height: '6.46%',
            }}
          />
        </div>
      ) : (
        <div className="relative z-10 w-[calc(100%-32px)] max-w-[340px] rounded-3xl bg-[#F8FAF0] p-8 text-center shadow-lg border border-[#243114]/10">
          <h1 className="font-display text-3xl font-bold text-[#243114]">
            greenO
          </h1>
          <p className="mt-2 text-sm text-[#4D5E33]">Freshness for every need</p>
          <button
            id="start-shopping-btn"
            type="button"
            onClick={handleStart}
            disabled={shoppingStarted}
            className="mt-6 w-full min-h-[48px] rounded-full bg-[#667B34] hover:bg-[#556829] active:scale-[0.97] text-white font-semibold text-sm transition-transform duration-100 cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      )}
    </SingleViewportScreen>
  );
}

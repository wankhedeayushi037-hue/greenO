export const SPLASH_IMAGE_URL =
  '/assets/GREENO%20Splash%20Screen.gif';

export const LANDING_IMAGE_URL =
  '/assets/greeno-landing-page-24462f.jpg';

export const LOGIN_ARTWORK_URL =
  '/assets/aistudio/Greeno_Fresh_Produce_Login_Screen__5__e5305431.png';

export const OTP_ARTWORK_URL =
  '/assets/aistudio/GreenO_OTP_Verification_Screen__2__5794e5e4.png';

let landingPreloadPromise: Promise<boolean> | null = null;
let landingReady = false;
let landingFailed = false;

let loginPreloadPromise: Promise<boolean> | null = null;
let otpPreloadPromise: Promise<boolean> | null = null;

/**
 * Preloads and decodes the high-resolution Landing Page asset once per session
 * so the Splash -> Landing transition occurs with zero blank flashes or flicker.
 */
export function preloadLandingImage(): Promise<boolean> {
  if (landingPreloadPromise) {
    return landingPreloadPromise;
  }

  landingPreloadPromise = new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';

    const finishSuccess = () => {
      landingReady = true;
      landingFailed = false;
      resolve(true);
    };

    const finishError = () => {
      landingFailed = true;
      resolve(false);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finishSuccess).catch(finishSuccess);
      } else {
        finishSuccess();
      }
    };

    img.onerror = finishError;
    img.src = LANDING_IMAGE_URL;
  });

  return landingPreloadPromise;
}

export function preloadLoginImage(): Promise<boolean> {
  if (loginPreloadPromise) {
    return loginPreloadPromise;
  }

  loginPreloadPromise = new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(true)).catch(() => resolve(true));
      } else {
        resolve(true);
      }
    };
    img.onerror = () => resolve(false);
    img.src = LOGIN_ARTWORK_URL;
  });

  return loginPreloadPromise;
}

export function preloadOtpImage(): Promise<boolean> {
  if (otpPreloadPromise) {
    return otpPreloadPromise;
  }

  otpPreloadPromise = new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(true)).catch(() => resolve(true));
      } else {
        resolve(true);
      }
    };
    img.onerror = () => resolve(false);
    img.src = OTP_ARTWORK_URL;
  });

  return otpPreloadPromise;
}

export function getLandingPreloadStatus() {
  return { landingReady, landingFailed };
}

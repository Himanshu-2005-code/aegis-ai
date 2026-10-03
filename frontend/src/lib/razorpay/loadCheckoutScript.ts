const CHECKOUT_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise: Promise<void> | null = null;

/** Loads Razorpay's checkout widget script once and caches the promise -
 * every "Buy credits" click reuses it instead of re-injecting the script
 * tag. Resolves immediately if a previous load already succeeded. */
export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve();
  }

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CHECKOUT_SCRIPT_SRC;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Failed to load the Razorpay checkout script'));
      };
      document.body.appendChild(script);
    });
  }

  return scriptPromise;
}

/**
 * Official Razorpay Checkout SDK Loader (Frontend-only helper)
 * Only loads https://checkout.razorpay.com/v1/checkout.js when the backend
 * returns a real { razorpayOrderId, amount, currency, keyId } from:
 *   POST /api/v1/payments/razorpay/order
 *
 * NEVER initiates a real payment when credentials or backend are unavailable.
 */
const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout({
  keyId,
  razorpayOrderId,
  amount,
  currency = 'INR',
  name = 'BHOOMIMART',
  description = 'Order Payment',
  prefill = {},
  onSuccess,
  onFailure,
  onDismiss,
}) {
  if (!keyId || !razorpayOrderId) {
    throw new Error('Razorpay order credentials are missing. Ensure backend payment config is active.');
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK.');
  }

  const rzp = new window.Razorpay({
    key: keyId,
    amount,
    currency,
    name,
    description,
    order_id: razorpayOrderId,
    prefill,
    theme: { color: '#343A40' },
    handler: (response) => onSuccess?.(response),
    modal: {
      ondismiss: () => onDismiss?.(),
    },
  });

  rzp.on('payment.failed', (err) => onFailure?.(err));
  rzp.open();
}

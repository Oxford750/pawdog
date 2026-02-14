
import { PAYFAST_CONFIG } from '../constants';
import { PayFastPaymentData } from '../types';

/**
 * Generates a form and submits it to PayFast.
 * This is the standard way South African developers integrate PayFast without complex SDKs.
 */
export const initiatePayFastPayment = (amount: number, itemName: string, paymentId: string) => {
  const data: PayFastPaymentData = {
    merchant_id: PAYFAST_CONFIG.MERCHANT_ID,
    merchant_key: PAYFAST_CONFIG.MERCHANT_KEY,
    return_url: PAYFAST_CONFIG.RETURN_URL,
    cancel_url: PAYFAST_CONFIG.CANCEL_URL,
    notify_url: PAYFAST_CONFIG.NOTIFY_URL,
    m_payment_id: paymentId,
    amount: amount.toFixed(2),
    item_name: itemName,
  };

  // Create a form element to POST to PayFast
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = PAYFAST_CONFIG.BASE_URL;

  Object.entries(data).forEach(([key, value]) => {
    if (value) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    }
  });

  document.body.appendChild(form);
  form.submit();
};

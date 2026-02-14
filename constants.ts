
export const PAYFAST_CONFIG = {
  // Replace these with actual Merchant credentials for production
  MERCHANT_ID: '10000100', // Default sandbox ID
  MERCHANT_KEY: '46f0cd694581a', // Default sandbox Key
  PASS_PHRASE: '', // Optional: used for signature security
  BASE_URL: 'https://sandbox.payfast.co.za/eng/process', // Change to 'https://www.payfast.co.za/eng/process' for production
  RETURN_URL: window.location.origin + '/#/success',
  CANCEL_URL: window.location.origin + '/#/cancel',
  NOTIFY_URL: 'https://your-server.com/api/notify' // Where PayFast sends payment confirmation (ITN)
};

export const BANK_DETAILS = {
  account_name: 'Pawsitive Aid Fund NPO',
  bank: 'First National Bank (FNB)',
  account_number: '62883920102',
  branch_code: '250655',
  account_type: 'Current / Cheque',
  reference_prefix: 'PAF-'
};

export const COLORS = {
  primary: '#f97316', // Orange-500
  secondary: '#0f172a', // Slate-900
  accent: '#14b8a6', // Teal-500
};

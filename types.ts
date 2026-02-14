
export interface DonationTier {
  id: string;
  amount: number;
  label: string;
  description: string;
}

export interface PayFastPaymentData {
  merchant_id: string;
  merchant_key: string;
  return_url: string;
  cancel_url: string;
  notify_url: string;
  name_first?: string;
  name_last?: string;
  email_address?: string;
  m_payment_id: string;
  amount: string;
  item_name: string;
}

export interface RescueAppeal {
  id: string;
  dogName: string;
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  targetAmount: number;
  currentAmount: number;
  createdAt: number;
}

export interface DogInfo {
  breed: string;
  habits: string;
  careGuide: string;
  moreDetails?: string;
}

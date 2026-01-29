// Coinflow API types

export interface SubtotalAmount {
  cents: number;
  currency?: string;
}

export interface CardInfo {
  cardToken: string;
  expYear: string;
  expMonth: string;
  email: string;
  firstName: string;
  lastName: string;
  address1: string;
  city: string;
  state?: string;
  zip?: string;
  country: string;
}

export interface Authentication3DS {
  concludeChallenge?: boolean;
  colorDepth: number;
  screenHeight: number;
  screenWidth: number;
  timeZone: number;
  deviceInfo?: {
    completionIndicator: number;
  };
}

export interface CardCheckoutRequest {
  subtotal: SubtotalAmount;
  card: CardInfo;
  authentication3DS?: Authentication3DS;
  saveCard?: boolean;
}

export interface TokenCheckoutRequest {
  subtotal: SubtotalAmount;
  token: string;
  authentication3DS?: Authentication3DS;
}

export interface GetTotalsRequest {
  subtotal: SubtotalAmount;
  bin?: string;
}

export interface PaymentMethod {
  subtotal: SubtotalAmount;
  creditCardFees: SubtotalAmount;
  chargebackProtectionFees: SubtotalAmount;
  gasFees: SubtotalAmount;
  fxFees: SubtotalAmount;
  networkFees: SubtotalAmount;
  total: SubtotalAmount;
}

export interface GetTotalsResponse {
  card?: PaymentMethod;
}

export interface CheckoutResponse {
  paymentId: string;
}

export interface CustomerCard {
  type: string;
  last4: string;
  token: string;
}

export interface Customer {
  email?: string;
  cards?: CustomerCard[];
}

export interface GetCustomerResponse {
  customer: Customer | null;
}

export interface CoinflowError {
  message: string;
  code?: string;
}

import type {
  CardCheckoutRequest,
  CheckoutResponse,
  GetTotalsRequest,
  GetTotalsResponse,
  GetCustomerResponse,
  TokenCheckoutRequest,
} from '../types/coinflow';

const SANDBOX_BASE_URL = 'https://api-sandbox.coinflow.cash';
const MERCHANT_ID = 'swe-challenge';

export class CoinflowService {
  private baseUrl: string;
  private merchantId: string;
  private wallet: string;
  private blockchain: string;

  constructor(wallet: string, blockchain: string = 'solana') {
    this.baseUrl = SANDBOX_BASE_URL;
    this.merchantId = MERCHANT_ID;
    this.wallet = wallet;
    this.blockchain = blockchain;
  }

  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-coinflow-auth-wallet': this.wallet,
      'x-coinflow-auth-blockchain': this.blockchain,
    };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // If we can't parse the error, use the status text
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return response.json();
  }

  async getTotals(request: GetTotalsRequest): Promise<GetTotalsResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/checkout/totals/${this.merchantId}`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(request),
        }
      );
      return this.handleResponse<GetTotalsResponse>(response);
    } catch (error) {
      console.error('Error getting totals:', error);
      throw error;
    }
  }

  async cardCheckout(request: CardCheckoutRequest): Promise<CheckoutResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/checkout/card/${this.merchantId}`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(request),
        }
      );
      return this.handleResponse<CheckoutResponse>(response);
    } catch (error) {
      console.error('Error during card checkout:', error);
      throw error;
    }
  }

  async tokenCheckout(request: TokenCheckoutRequest): Promise<CheckoutResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/checkout/token/${this.merchantId}`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(request),
        }
      );
      return this.handleResponse<CheckoutResponse>(response);
    } catch (error) {
      console.error('Error during token checkout:', error);
      throw error;
    }
  }

  async getCustomer(): Promise<GetCustomerResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/customer/v2`, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      return this.handleResponse<GetCustomerResponse>(response);
    } catch (error) {
      console.error('Error getting customer:', error);
      throw error;
    }
  }
}

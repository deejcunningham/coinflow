import { useState, useRef, useEffect, FormEvent } from 'react';
import { CoinflowService } from './services/coinflow';
import type { CustomerCard } from './types/coinflow';
import { LoadingSpinner } from './App';
import TokenizeNewCard, { TokenizeNewCardRef } from './utils/TokenizeNewCard';
import RefreshCardToken, { RefreshCardTokenRef } from './utils/RefreshCardToken';

interface CustomCheckoutFormProps {
  wallet: string;
  blockchain: string;
  subtotal: { cents: number };
  onSuccess: () => void;
}

type CheckoutMode = 'new-card' | 'saved-card';

export function CustomCheckoutForm({
  wallet,
  blockchain,
  subtotal,
  onSuccess,
}: CustomCheckoutFormProps) {
  const [mode, setMode] = useState<CheckoutMode>('new-card');
  const [savedCards, setSavedCards] = useState<CustomerCard[]>([]);
  const [selectedCardIndex, setSelectedCardIndex] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [loadingCards, setLoadingCards] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totals, setTotals] = useState<{ total: number; fees: number } | null>(null);

  // New card refs
  const newCardFormRef = useRef<TokenizeNewCardRef>(null);

  // Saved card refs
  const savedCardFormRef = useRef<RefreshCardTokenRef>(null);

  // Form fields for new card
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address1, setAddress1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('US');
  const [expMonth, setExpMonth] = useState('');
  const [expYear, setExpYear] = useState('');
  const [saveCard, setSaveCard] = useState(false);

  const coinflowService = new CoinflowService(wallet, blockchain);

  // Load customer's saved cards
  useEffect(() => {
    const loadCustomer = async () => {
      try {
        setLoadingCards(true);
        const response = await coinflowService.getCustomer();
        if (response.customer?.cards && response.customer.cards.length > 0) {
          setSavedCards(response.customer.cards);
          setMode('saved-card');
        } else {
          setMode('new-card');
        }
      } catch (err) {
        console.error('Error loading customer:', err);
        setMode('new-card');
      } finally {
        setLoadingCards(false);
      }
    };

    loadCustomer();
  }, [wallet]);

  // Load totals
  useEffect(() => {
    const loadTotals = async () => {
      try {
        const response = await coinflowService.getTotals({ subtotal });
        if (response.card) {
          setTotals({
            total: response.card.total.cents / 100,
            fees:
              (response.card.creditCardFees.cents +
                response.card.chargebackProtectionFees.cents) /
              100,
          });
        }
      } catch (err) {
        console.error('Error loading totals:', err);
      }
    };

    loadTotals();
  }, [subtotal]);

  const handleNewCardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validate form fields
      if (!email || !firstName || !lastName || !address1 || !city || !country) {
        throw new Error('Please fill in all required fields');
      }

      if (!expMonth || !expYear) {
        throw new Error('Please enter card expiration date');
      }

      // Get tokenized card data
      if (!newCardFormRef.current) {
        throw new Error('Card form not initialized');
      }

      const tokenResponse = await newCardFormRef.current.getToken();
      if (!tokenResponse.token) {
        throw new Error('Failed to tokenize card');
      }

      // Process checkout
      const checkoutResponse = await coinflowService.cardCheckout({
        subtotal,
        card: {
          cardToken: tokenResponse.token,
          expYear,
          expMonth,
          email,
          firstName,
          lastName,
          address1,
          city,
          state,
          zip,
          country,
        },
        authentication3DS: {
          concludeChallenge: true,
          colorDepth: window.screen.colorDepth,
          screenHeight: window.screen.height,
          screenWidth: window.screen.width,
          timeZone: new Date().getTimezoneOffset(),
          deviceInfo: {
            completionIndicator: 1,
          },
        },
        saveCard: saveCard,
      });

      if (checkoutResponse.paymentId) {
        onSuccess();
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Checkout failed';
      setError(errorMessage);
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSavedCardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const selectedCard = savedCards[selectedCardIndex];
      if (!selectedCard) {
        throw new Error('No card selected');
      }

      // Get refreshed token with CVV
      if (!savedCardFormRef.current) {
        throw new Error('Card form not initialized');
      }

      const tokenResponse = await savedCardFormRef.current.getToken();
      
      if (!tokenResponse?.token) {
        throw new Error('Failed to refresh card token');
      }

      // Process checkout with saved card
      const checkoutResponse = await coinflowService.tokenCheckout({
        subtotal,
        token: tokenResponse.token,
        authentication3DS: {
          concludeChallenge: true,
          colorDepth: window.screen.colorDepth,
          screenHeight: window.screen.height,
          screenWidth: window.screen.width,
          timeZone: new Date().getTimezoneOffset(),
          deviceInfo: {
            completionIndicator: 1,
          },
        },
      });

      if (checkoutResponse.paymentId) {
        onSuccess();
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Checkout failed';
      setError(errorMessage);
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loadingCards) {
    return (
      <div className="w-full min-h-96 flex items-center justify-center">
        <LoadingSpinner className="!text-gray-900/20 !fill-gray-900" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white rounded-xl border border-black/5">
      {/* Mode Toggle */}
      {savedCards.length > 0 && (
        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setMode('saved-card')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              mode === 'saved-card'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Saved Cards
          </button>
          <button
            type="button"
            onClick={() => setMode('new-card')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              mode === 'new-card'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            New Card
          </button>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Totals Display */}
      {totals && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">Subtotal:</span>
            <span className="font-medium">${(subtotal.cents / 100).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">Fees:</span>
            <span className="font-medium">${totals.fees.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-base font-bold border-t pt-2">
            <span>Total:</span>
            <span>${totals.total.toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Saved Card Form */}
      {mode === 'saved-card' && savedCards.length > 0 && (
        <form onSubmit={handleSavedCardSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Card
            </label>
            <select
              value={selectedCardIndex}
              onChange={(e) => setSelectedCardIndex(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            >
              {savedCards.map((card, index) => (
                <option key={index} value={index}>
                  {card.type} ending in {card.last4}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              CVV
            </label>
            <RefreshCardToken
              ref={savedCardFormRef}
              merchantId="swe-challenge"
              cardType={savedCards[selectedCardIndex]?.type || ''}
              token={savedCards[selectedCardIndex]?.token || ''}
              env="sandbox"
              debug={true}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <LoadingSpinner className="!w-5 !h-5 !text-white/40 !fill-white" />
                Processing...
              </>
            ) : (
              `Pay $${totals?.total.toFixed(2) || (subtotal.cents / 100).toFixed(2)}`
            )}
          </button>
        </form>
      )}

      {/* New Card Form */}
      {mode === 'new-card' && (
        <form onSubmit={handleNewCardSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Card Number & CVV
            </label>
            <TokenizeNewCard ref={newCardFormRef} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exp Month
              </label>
              <input
                type="text"
                placeholder="MM"
                maxLength={2}
                value={expMonth}
                onChange={(e) => setExpMonth(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exp Year
              </label>
              <input
                type="text"
                placeholder="YY"
                maxLength={2}
                value={expYear}
                onChange={(e) => setExpYear(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name *
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name *
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address *
            </label>
            <input
              type="text"
              value={address1}
              onChange={(e) => setAddress1(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                City *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                State
              </label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ZIP Code
              </label>
              <input
                type="text"
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Country *
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase())}
                maxLength={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="saveCard"
              checked={saveCard}
              onChange={(e) => setSaveCard(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              disabled={loading}
            />
            <label htmlFor="saveCard" className="text-sm text-gray-700">
              Save this card for future purchases
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <LoadingSpinner className="!w-5 !h-5 !text-white/40 !fill-white" />
                Processing...
              </>
            ) : (
              `Pay $${totals?.total.toFixed(2) || (subtotal.cents / 100).toFixed(2)}`
            )}
          </button>
        </form>
      )}
    </div>
  );
}

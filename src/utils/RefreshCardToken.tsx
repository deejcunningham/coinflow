import { forwardRef, useImperativeHandle, useRef } from 'react';
import { CardType, CoinflowCvvOnlyInput, CoinflowCardTokenResponse } from '@coinflowlabs/react';

interface RefreshCardTokenProps {
  merchantId?: string;
  cardType: CardType | string;
  token: string;
  env?: 'sandbox' | 'prod';
  debug?: boolean;
}

export interface RefreshCardTokenRef {
  getToken(): Promise<CoinflowCardTokenResponse>;
}

const RefreshCardToken = forwardRef<RefreshCardTokenRef, RefreshCardTokenProps>(
  ({ merchantId = 'swe-challenge', cardType, token, env = 'sandbox', debug = true }, ref) => {
    const coinflowCardFormRef = useRef<{
      getToken(): Promise<CoinflowCardTokenResponse>;
    }>();

    useImperativeHandle(ref, () => ({
      getToken: () => {
        if (!coinflowCardFormRef.current) {
          return Promise.reject(new Error('Card form not initialized'));
        }
        
        return coinflowCardFormRef.current.getToken();
      },
    }));

    return (
      <div className="border border-gray-300 rounded-lg overflow-hidden h-12">
        <CoinflowCvvOnlyInput
          merchantId={merchantId}
          ref={coinflowCardFormRef}
          cardType={cardType as CardType}
          token={token}
          env={env}
          debug={debug}
          css={{
            base: 'font-family: Arial, sans-serif; padding: 8px 12px; border: 0; margin: 0; width: 100%; font-size: 14px; line-height: 24px; height: 48px; box-sizing: border-box;',
            focus: 'outline: 0;',
            error: 'box-shadow: 0 0 6px 0 rgba(224, 57, 57, 0.5);',
            cvv: {
              base: 'font-family: Arial, sans-serif; padding: 8px 12px; border: 0; margin: 0; width: 100%; font-size: 14px; line-height: 24px; height: 48px; box-sizing: border-box;',
              focus: 'outline: 0;',
              error: 'box-shadow: 0 0 6px 0 rgba(224, 57, 57, 0.5);',
            },
          }}
          origins={[window.location.origin]}
        />
      </div>
    );
  }
);

RefreshCardToken.displayName = 'RefreshCardToken';

export default RefreshCardToken;

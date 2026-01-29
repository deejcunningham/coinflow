import { forwardRef, useImperativeHandle, useRef } from 'react';
import {
  CoinflowCardTokenResponse,
  CoinflowCardNumberInput,
  CoinflowCvvInput
} from '@coinflowlabs/react';

interface TokenizeNewCardProps {
  merchantId?: string;
  env?: 'sandbox' | 'prod';
  debug?: boolean;
}

export interface TokenizeNewCardRef {
  getToken(): Promise<CoinflowCardTokenResponse>;
}

const TokenizeNewCard = forwardRef<TokenizeNewCardRef, TokenizeNewCardProps>(
  ({ merchantId = 'swe-challenge', env = 'sandbox', debug = true }, ref) => {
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
      <>
        <div className="border border-gray-300 rounded-lg overflow-hidden h-12">
          <CoinflowCardNumberInput
            merchantId={merchantId}
            ref={coinflowCardFormRef}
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
        <div className="border border-gray-300 rounded-lg overflow-hidden mt-4 h-12">
          <CoinflowCvvInput />
        </div>
      </>
    );
  }
);

TokenizeNewCard.displayName = 'TokenizeNewCard';

export default TokenizeNewCard;

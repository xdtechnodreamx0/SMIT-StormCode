'use client';

import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

let quotaTapInstalled = false;

function installGlobalQuotaListener() {
  if (typeof window === 'undefined' || quotaTapInstalled) return;
  quotaTapInstalled = true;

  const w = window as Window & { gm_authFailure?: () => void };
  const prevAuthFailure = w.gm_authFailure;
  w.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    if (typeof prevAuthFailure === 'function') prevAuthFailure();
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

interface GoogleMapsProviderProps {
  apiKey: string;
  children: React.ReactNode;
}

export function GoogleMapsProvider({ apiKey, children }: GoogleMapsProviderProps) {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    if (!apiKey) return;
    installGlobalQuotaListener();
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, [apiKey]);

  const banner = quotaExceeded ? (
    <div className="sticky top-0 z-[1100] border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 shadow-sm md:text-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-950 underline hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (!apiKey) {
    return (
      <>
        {banner}
        {children}
      </>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="en"
      region="PK"
      libraries={['marker', 'places', 'routes']}
    >
      {banner}
      {children}
    </APIProvider>
  );
}

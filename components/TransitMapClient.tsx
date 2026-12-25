'use client';

import dynamic from 'next/dynamic';
import type { TransitMapProps } from './TransitMap';

const TransitMapInner = dynamic(() => import('./TransitMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[340px] w-full flex-col items-center justify-center bg-canvas text-ink-muted">
      <div className="mb-3 h-7 w-7 animate-spin rounded-full border-2 border-border-main border-t-accent" />
      <p className="font-mono text-xs tracking-wide">Loading Karachi transit map...</p>
    </div>
  ),
});

export function TransitMapClient(props: TransitMapProps) {
  return <TransitMapInner {...props} />;
}

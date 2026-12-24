'use client';

import { ArrowLeftRight, AlertTriangle, Bell } from 'lucide-react';
import type { FilterMode, TransitStop } from '@/types/transit';

const FILTER_TABS: Array<{ id: FilterMode; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'BRT', label: 'BRT' },
  { id: 'PeoplesBus', label: 'Peoples Bus' },
  { id: 'Rickshaw', label: 'Rickshaw' },
  { id: 'RideHail', label: 'Ride-Hail' },
];

interface TopNavProps {
  stops: TransitStop[];
  originId: string;
  destinationId: string;
  activeFilter: FilterMode;
  hazardCount: number;
  onOriginChange: (stopId: string) => void;
  onDestinationChange: (stopId: string) => void;
  onSwap: () => void;
  onFilterChange: (filter: FilterMode) => void;
  onOpenReport: () => void;
  onOpenAlerts: () => void;
}

function BrandMark({ gradId }: { gradId: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="5" x2="30" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="#151b2b" stroke="#2a3040" />
      <path
        d="M24 10H14C11.5 10 10 11.7 10 14C10 16.3 11.5 18 14 18H22C24.5 18 26 19.7 26 22C26 24.3 24.5 26 22 26H12"
        stroke={`url(#${gradId})`}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TopNav({
  stops,
  originId,
  destinationId,
  activeFilter,
  hazardCount,
  onOriginChange,
  onDestinationChange,
  onSwap,
  onFilterChange,
  onOpenReport,
  onOpenAlerts,
}: TopNavProps) {
  return (
    <header className="z-30 shrink-0 border-b border-[#2a3040] bg-[#0e1525]/95 backdrop-blur-md">
      {/* Desktop Top Bar (64px) */}
      <div className="hidden h-16 items-center justify-between gap-4 px-5 lg:flex">
        <div className="flex shrink-0 items-center gap-2.5">
          <BrandMark gradId="nav-s-grad-desktop" />
          <span className="font-display text-lg tracking-tight text-[#eef0ff] whitespace-nowrap">
            Safar <span className="text-[#06b6d4]">Saathi</span>
          </span>
        </div>

        {/* Origin -> Destination selector pill */}
        <div className="flex min-w-0 items-center gap-1.5 rounded-xl border border-[#2a3040] bg-[#111827] px-2 py-1">
          <label htmlFor="origin-desktop" className="sr-only">
            Origin stop
          </label>
          <select
            id="origin-desktop"
            value={originId}
            onChange={(e) => onOriginChange(e.target.value)}
            className="max-w-[165px] cursor-pointer truncate rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-[#eef0ff] focus:bg-[#151b2b] focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#111827] text-[#eef0ff]">
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap origin and destination"
            title="Swap origin and destination"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#2a3040] bg-[#151b2b] text-[#a5abbf] transition-colors duration-150 hover:border-[#06b6d4] hover:text-[#acedff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>

          <label htmlFor="dest-desktop" className="sr-only">
            Destination stop
          </label>
          <select
            id="dest-desktop"
            value={destinationId}
            onChange={(e) => onDestinationChange(e.target.value)}
            className="max-w-[165px] cursor-pointer truncate rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-[#eef0ff] focus:bg-[#151b2b] focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#111827] text-[#eef0ff]">
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Mode filter segmented buttons */}
        <nav
          aria-label="Transit mode filter"
          className="flex shrink-0 items-center gap-1 rounded-xl border border-[#2a3040] bg-[#111827] p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(tab.id)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4] ${
                  active
                    ? 'bg-[#003640] text-[#acedff]'
                    : 'text-[#a5abbf] hover:bg-[#151b2b] hover:text-[#eef0ff]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenAlerts}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3040] bg-[#151b2b] px-3 py-2 text-xs font-medium text-[#a5abbf] transition-colors duration-150 hover:border-[#414658] hover:text-[#eef0ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4]"
          >
            <Bell className="h-3.5 w-3.5 text-[#10b981]" />
            <span className="tabular-nums">{hazardCount} Alerts</span>
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f59e0b]/45 bg-[#4b2800] px-3.5 py-2 text-xs font-semibold text-[#ffdcbf] transition-colors duration-150 hover:bg-[#f59e0b] hover:text-[#2d1600] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Report Hazard</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Compact Header */}
      <div className="flex flex-col gap-2 px-3 py-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandMark gradId="nav-s-grad-mobile" />
            <span className="font-display text-base tracking-tight text-[#eef0ff] whitespace-nowrap">
              Safar <span className="text-[#06b6d4]">Saathi</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label={`View ${hazardCount} alerts`}
              className="flex h-9 items-center gap-1 rounded-lg border border-[#2a3040] bg-[#151b2b] px-2.5 text-xs font-medium text-[#eef0ff]"
            >
              <Bell className="h-3.5 w-3.5 text-[#10b981]" />
              <span className="tabular-nums">{hazardCount}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              aria-label="Report hazard"
              className="flex h-9 items-center gap-1 rounded-lg border border-[#f59e0b]/45 bg-[#4b2800] px-2.5 text-xs font-semibold text-[#ffdcbf]"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Report</span>
            </button>
          </div>
        </div>

        {/* Mobile Origin/Destination Pill Swap */}
        <div className="flex items-center gap-1.5 rounded-xl border border-[#2a3040] bg-[#111827] px-2 py-1">
          <label htmlFor="origin-mobile" className="sr-only">
            Origin stop
          </label>
          <select
            id="origin-mobile"
            value={originId}
            onChange={(e) => onOriginChange(e.target.value)}
            className="min-w-0 flex-1 truncate bg-transparent py-1 text-xs font-medium text-[#eef0ff] focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#111827] text-[#eef0ff]">
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap origin and destination"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2a3040] bg-[#151b2b] text-[#acedff]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
          <label htmlFor="dest-mobile" className="sr-only">
            Destination stop
          </label>
          <select
            id="dest-mobile"
            value={destinationId}
            onChange={(e) => onDestinationChange(e.target.value)}
            className="min-w-0 flex-1 truncate bg-transparent py-1 text-xs font-medium text-[#eef0ff] focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#111827] text-[#eef0ff]">
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Scrollable mode chips */}
        <div
          aria-label="Mobile mode filter"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#06b6d4] bg-[#003640] text-[#acedff]'
                    : 'border-[#2a3040] bg-[#111827] text-[#a5abbf]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

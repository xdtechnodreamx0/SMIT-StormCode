'use client';

import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  CloudRain,
  Flame,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import type { ConditionMode, FilterMode, TransitStop } from '@/types/transit';

const FILTER_TABS: Array<{ id: FilterMode; label: string; shortLabel: string }> = [
  { id: 'All', label: 'All', shortLabel: 'All' },
  { id: 'BRT', label: 'BRT', shortLabel: 'BRT' },
  { id: 'PeoplesBus', label: 'Peoples Bus', shortLabel: 'Bus' },
  { id: 'Rickshaw', label: 'Rickshaw', shortLabel: 'Rickshaw' },
  { id: 'RideHail', label: 'Ride-Hail', shortLabel: 'Ride' },
];

const CONDITION_MODES: Array<{
  id: ConditionMode;
  label: string;
  title: string;
  icon: typeof Moon;
  activeClass: string;
}> = [
  {
    id: 'night',
    label: 'Night',
    title: 'Night Ops command mode',
    icon: Moon,
    activeClass: 'text-accent-text',
  },
  {
    id: 'day',
    label: 'Day',
    title: 'Crisp Daylight transit mode',
    icon: Sun,
    activeClass: 'text-accent-text',
  },
  {
    id: 'rain',
    label: 'Rain',
    title: 'Monsoon Rain alert mode (+35% road delay, surge active)',
    icon: CloudRain,
    activeClass: 'text-accent-text',
  },
  {
    id: 'rush',
    label: 'Rush',
    title: 'Evening Rush Hour mode (+28% delay, peak surge)',
    icon: Flame,
    activeClass: 'text-accent-text',
  },
];

interface TopNavProps {
  stops: TransitStop[];
  originId: string;
  destinationId: string;
  activeFilter: FilterMode;
  condition: ConditionMode;
  hazardCount: number;
  onOriginChange: (stopId: string) => void;
  onDestinationChange: (stopId: string) => void;
  onSwap: () => void;
  onFilterChange: (filter: FilterMode) => void;
  onConditionChange: (mode: ConditionMode) => void;
  onReplayIntro: () => void;
  onOpenSummary: () => void;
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
          <stop offset="0%" stopColor="var(--ss-accent)" />
          <stop offset="100%" stopColor="var(--ss-ok)" />
        </linearGradient>
      </defs>
      <rect
        width="36"
        height="36"
        rx="10"
        fill="var(--ss-elevated)"
        stroke="var(--ss-border)"
      />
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
  condition,
  hazardCount,
  onOriginChange,
  onDestinationChange,
  onSwap,
  onFilterChange,
  onConditionChange,
  onReplayIntro,
  onOpenSummary,
  onOpenReport,
  onOpenAlerts,
}: TopNavProps) {
  return (
    <header className="z-30 shrink-0 border-b border-border-main bg-panel/95 backdrop-blur-md transition-colors duration-200">
      {/* Desktop Top Bar (64px) */}
      <div className="hidden h-16 items-center justify-between gap-2.5 px-4 lg:flex xl:gap-3 xl:px-5">
        <div className="flex shrink-0 items-center gap-2">
          <BrandMark gradId="nav-s-grad-desktop" />
          <span className="font-display text-[17px] tracking-tight text-ink whitespace-nowrap">
            Safar <span className="text-accent">Saathi</span>
          </span>
        </div>

        {/* Origin -> Destination selector pill */}
        <div className="flex min-w-0 items-center gap-1 rounded-xl border border-border-main bg-card px-1.5 py-1">
          <label htmlFor="origin-desktop" className="sr-only">
            Origin stop
          </label>
          <select
            id="origin-desktop"
            value={originId}
            onChange={(e) => onOriginChange(e.target.value)}
            className="max-w-[96px] cursor-pointer truncate rounded-lg bg-transparent px-1 py-1 text-xs font-medium text-ink focus:bg-elevated focus:outline-none xl:max-w-[140px] 2xl:max-w-[164px]"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-card text-ink">
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap origin and destination"
            title="Swap origin and destination"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border-main bg-elevated text-ink-muted transition-colors duration-150 hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
            className="max-w-[96px] cursor-pointer truncate rounded-lg bg-transparent px-1 py-1 text-xs font-medium text-ink focus:bg-elevated focus:outline-none xl:max-w-[140px] 2xl:max-w-[164px]"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-card text-ink">
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Mode filter segmented buttons with animated pill */}
        <nav
          aria-label="Transit mode filter"
          className="flex shrink-0 items-center gap-0.5 rounded-xl border border-border-main bg-card p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(tab.id)}
                className={`relative whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:px-2.5 ${
                  active ? 'text-accent-text' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="filter-pill-desktop"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-accent-tint"
                  />
                )}
                <span className="relative z-10 hidden xl:inline">{tab.label}</span>
                <span className="relative z-10 xl:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Condition / Theme Mode Switcher */}
        <div
          role="group"
          aria-label="Weather and time condition mode"
          className="flex shrink-0 items-center gap-0.5 rounded-xl border border-border-main bg-card p-1"
        >
          {CONDITION_MODES.map((m) => {
            const Icon = m.icon;
            const active = condition === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                aria-label={`${m.label} mode`}
                title={m.title}
                onClick={() => onConditionChange(m.id)}
                className={`relative flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active ? m.activeClass : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="condition-pill-desktop"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg border border-accent/35 bg-accent-tint"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10 hidden xl:inline">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onReplayIntro}
            aria-label="Replay intro animation"
            title="Replay intro animation"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-main bg-elevated text-ink-muted transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenSummary}
            aria-label="Open trip summary"
            title="Open trip summary"
            className="flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-ok/40 bg-ok-tint/65 px-2.5 text-xs font-medium text-ok-text transition-colors hover:bg-ok hover:text-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ok"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Summary</span>
          </button>
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label={`View ${hazardCount} alerts`}
            className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-border-main bg-elevated px-2 py-1.5 text-xs font-medium text-ink-muted transition-colors duration-150 hover:border-border-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:gap-1.5 xl:px-2.5"
          >
            <Bell className="h-3.5 w-3.5 text-ok" />
            <span className="tabular-nums xl:hidden">{hazardCount}</span>
            <span className="hidden tabular-nums xl:inline">{hazardCount} Alerts</span>
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-warn/45 bg-warn-tint px-2.5 py-1.5 text-xs font-semibold text-warn-text transition-colors duration-150 hover:bg-warn hover:text-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warn xl:px-3"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="xl:hidden">Report</span>
            <span className="hidden xl:inline">Report Hazard</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Compact Header */}
      <div className="flex flex-col gap-2 px-3 py-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandMark gradId="nav-s-grad-mobile" />
            <span className="font-display text-base tracking-tight text-ink whitespace-nowrap">
              Safar <span className="text-accent">Saathi</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReplayIntro}
              aria-label="Replay intro animation"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-elevated text-ink-muted"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenSummary}
              aria-label="Open trip summary"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-ok/40 bg-ok-tint/65 text-ok-text"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label={`View ${hazardCount} alerts`}
              className="flex h-8 items-center gap-1 rounded-lg border border-border-main bg-elevated px-2.5 text-xs font-medium text-ink"
            >
              <Bell className="h-3.5 w-3.5 text-ok" />
              <span className="tabular-nums">{hazardCount}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              aria-label="Report hazard"
              className="flex h-8 items-center gap-1 rounded-lg border border-warn/45 bg-warn-tint px-2.5 text-xs font-semibold text-warn-text"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Report</span>
            </button>
          </div>
        </div>

        {/* Mobile Origin/Destination Pill Swap */}
        <div className="flex items-center gap-1.5 rounded-xl border border-border-main bg-card px-2 py-1">
          <label htmlFor="origin-mobile" className="sr-only">
            Origin stop
          </label>
          <select
            id="origin-mobile"
            value={originId}
            onChange={(e) => onOriginChange(e.target.value)}
            className="min-w-0 flex-1 truncate bg-transparent py-1 text-xs font-medium text-ink focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-card text-ink">
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap origin and destination"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-main bg-elevated text-accent-text"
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
            className="min-w-0 flex-1 truncate bg-transparent py-1 text-xs font-medium text-ink focus:outline-none"
          >
            {stops.map((s) => (
              <option key={s.id} value={s.id} className="bg-card text-ink">
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Scrollable condition + mode strip */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CONDITION_MODES.map((m) => {
            const Icon = m.icon;
            const active = condition === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                aria-label={`${m.label} mode`}
                onClick={() => onConditionChange(m.id)}
                className={`relative flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent-tint text-accent-text'
                    : 'border-border-main bg-card text-ink-muted'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{m.label}</span>
              </button>
            );
          })}
          <span className="h-4 w-px shrink-0 bg-border-main" aria-hidden="true" />
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent-tint text-accent-text'
                    : 'border-border-main bg-card text-ink-muted'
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

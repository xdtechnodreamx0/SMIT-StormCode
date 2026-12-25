'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  Compass,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { isMapsQuotaError, triggerMapsQuotaBanner } from '@/lib/maps-utils';
import type { MapPlaceDetails } from '@/types/transit';
import { PLACE_DETAIL_FIELDS, mapGooglePlaceToDetails } from './place-helpers';
import { useAutocompleteSuggestions } from './useAutocompleteSuggestions';

const QUICK_PLACES = [
  { label: 'Dolmen Mall Clifton', query: 'Dolmen Mall Clifton Karachi' },
  { label: 'Naya Nazimabad IT Park', query: 'Naya Nazimabad Karachi' },
  { label: 'Eiffel Tower, Paris', query: 'Eiffel Tower Paris' },
  { label: 'Tokyo Station', query: 'Tokyo Station Japan' },
];

interface GlobalSearchBarProps {
  biasCenterKey: string;
  onSelectPlace: (place: MapPlaceDetails) => void;
  placeholder?: string;
}

export function GlobalSearchBar({
  biasCenterKey,
  onSelectPlace,
  placeholder = 'Search any place on Earth...',
}: GlobalSearchBarProps) {
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(query, biasCenterKey);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSelectPrediction = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const pred = suggestion.placePrediction;
      if (!pred) return;
      setFetchingDetails(true);
      setDetailError(null);
      try {
        const place = pred.toPlace();
        await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
        const mapped = mapGooglePlaceToDetails(place);
        if (mapped) {
          setQuery(mapped.name);
          setFocused(false);
          onSelectPlace(mapped);
          resetSession();
        } else {
          setDetailError('No coordinates available for that result.');
        }
      } catch (err) {
        if (isMapsQuotaError(err)) triggerMapsQuotaBanner();
        setDetailError('Could not load place details. Please try another result.');
      } finally {
        setFetchingDetails(false);
      }
    },
    [onSelectPlace, resetSession]
  );

  const handleTextSearchSubmit = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || !placesLib) return;
      setFetchingDetails(true);
      setDetailError(null);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: trimmed,
          fields: PLACE_DETAIL_FIELDS,
          maxResultCount: 1,
        });
        const first = places?.[0];
        if (first) {
          const mapped = mapGooglePlaceToDetails(first);
          if (mapped) {
            setQuery(mapped.name);
            setFocused(false);
            onSelectPlace(mapped);
            resetSession();
            return;
          }
        }
        setDetailError(`No place found for "${trimmed}".`);
      } catch (err) {
        if (isMapsQuotaError(err)) triggerMapsQuotaBanner();
        setDetailError('Search failed. Please check connection or try again.');
      } finally {
        setFetchingDetails(false);
      }
    },
    [placesLib, onSelectPlace, resetSession]
  );

  const showDropdown = focused;

  return (
    <div ref={containerRef} className="relative w-full max-w-[460px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (suggestions[0]?.placePrediction) {
            void handleSelectPrediction(suggestions[0]);
          } else {
            void handleTextSearchSubmit(query);
          }
        }}
        className={`flex items-center gap-2 rounded-2xl border bg-panel/95 px-3.5 py-2 shadow-xl backdrop-blur-md transition-all duration-200 ${
          focused
            ? 'border-accent ring-2 ring-accent/25'
            : 'border-border-main hover:border-border-strong'
        }`}
      >
        {isLoading || fetchingDetails ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
        ) : (
          <Search className="h-4 w-4 shrink-0 text-accent" />
        )}
        <label htmlFor="global-place-search" className="sr-only">
          Search any place on Earth
        </label>
        <input
          id="global-place-search"
          type="text"
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setDetailError(null);
            setFocused(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-xs font-medium text-ink placeholder:text-ink-muted/75 focus:outline-none sm:text-[13px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDetailError(null);
              resetSession();
            }}
            aria-label="Clear search"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-full z-[650] mt-2 overflow-hidden rounded-2xl border border-border-main bg-card/98 shadow-2xl backdrop-blur-md"
          >
            {(error || detailError) && (
              <div className="flex items-center justify-between gap-2 border-b border-border-main bg-bad-tint/40 px-3.5 py-2 text-xs text-bad-text">
                <span className="truncate">
                  {detailError || 'Search suggestions unavailable right now.'}
                </span>
                {error && (
                  <button
                    type="button"
                    onClick={retry}
                    className="shrink-0 font-semibold underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {query.trim() === '' ? (
              <div className="p-2.5">
                <p className="flex items-center gap-1.5 px-2 pb-1.5 text-[11px] font-medium text-ink-muted">
                  <Sparkles className="h-3 w-3 text-accent" />
                  <span>Explore anywhere on Earth</span>
                </p>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {QUICK_PLACES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setQuery(item.query);
                        void handleTextSearchSubmit(item.query);
                      }}
                      className="flex items-center gap-2 rounded-xl border border-border-main/60 bg-panel px-2.5 py-2 text-left text-xs text-ink transition-colors hover:border-accent hover:bg-accent-tint/50"
                    >
                      <Compass className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : suggestions.length > 0 ? (
              <ul role="listbox" aria-label="Search suggestions" className="max-h-72 divide-y divide-border-main/50 overflow-y-auto">
                {suggestions.map((s) => {
                  const pred = s.placePrediction;
                  if (!pred) return null;
                  const main = pred.mainText?.text || pred.text.text;
                  const secondary = pred.secondaryText?.text || '';
                  return (
                    <li key={pred.placeId || pred.text.text}>
                      <button
                        type="button"
                        onClick={() => void handleSelectPrediction(s)}
                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-accent-tint/55"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-elevated text-accent">
                          <MapPin className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-ink">
                            {main}
                          </span>
                          {secondary && (
                            <span className="block truncate text-[11px] text-ink-muted">
                              {secondary}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : !isLoading && !fetchingDetails ? (
              <div className="px-4 py-4 text-center text-xs text-ink-muted">
                Press <strong className="text-ink">Enter</strong> to search &ldquo;{query}&rdquo; worldwide
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

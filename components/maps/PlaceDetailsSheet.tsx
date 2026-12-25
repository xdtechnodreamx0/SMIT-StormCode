'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Bus,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  Globe,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Star,
  TrainFront,
  X,
} from 'lucide-react';
import type { MapPlaceDetails, NearbyStationItem } from '@/types/transit';

interface PlaceDetailsSheetProps {
  place: MapPlaceDetails | null;
  nearbyStations: NearbyStationItem[];
  loadingStations: boolean;
  isSaved: boolean;
  onClose: () => void;
  onSetOrigin: (place: MapPlaceDetails) => void;
  onAddStop: (place: MapPlaceDetails) => void;
  onSetDestination: (place: MapPlaceDetails) => void;
  onToggleSave: (place: MapPlaceDetails) => void;
  onSelectStation: (station: NearbyStationItem) => void;
}

export function PlaceDetailsSheet({
  place,
  nearbyStations,
  loadingStations,
  isSaved,
  onClose,
  onSetOrigin,
  onAddStop,
  onSetDestination,
  onToggleSave,
  onSelectStation,
}: PlaceDetailsSheetProps) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showHours, setShowHours] = useState(false);

  const safeIdx = place && place.photos.length > 0 ? photoIdx % place.photos.length : 0;
  const activePhoto = place?.photos[safeIdx];

  return (
    <AnimatePresence>
      {place && (
        <motion.aside
          key={place.id}
          aria-label={`Details for ${place.name}`}
          initial={{ opacity: 0, x: 28, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 28, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
          className="safar-card-3d fixed inset-x-3 bottom-16 z-[640] flex max-h-[72vh] flex-col overflow-hidden rounded-2xl border border-border-main bg-card/98 backdrop-blur-md lg:absolute lg:inset-auto lg:top-16 lg:right-3 lg:bottom-auto lg:max-h-[calc(100%-84px)] lg:w-[368px]"
        >
          {/* Close button over hero */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close place details"
            className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="overflow-y-auto">
            {/* Hero Photo Carousel */}
            {activePhoto ? (
              <div className="relative h-48 w-full overflow-hidden bg-elevated">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activePhoto.url}
                    src={activePhoto.url}
                    alt={`${place.name} photo ${safeIdx + 1}`}
                    initial={{ opacity: 0.4, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.28 }}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </AnimatePresence>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />

                {place.photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoIdx(
                          (prev) => (prev - 1 + place.photos.length) % place.photos.length
                        )
                      }
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/80"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((prev) => (prev + 1) % place.photos.length)}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/80"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute right-3 bottom-2 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
                      {safeIdx + 1} / {place.photos.length}
                    </div>
                  </>
                )}

                {activePhoto.attributions && activePhoto.attributions.length > 0 && (
                  <p className="absolute bottom-2 left-3 max-w-[65%] truncate text-[10px] text-white/85">
                    Photo: {activePhoto.attributions[0]}
                  </p>
                )}
              </div>
            ) : (
              <div className="relative flex h-28 items-end bg-gradient-to-br from-accent-tint via-panel to-ok-tint/50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-accent-text">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {place.source === 'karachi_stop'
                      ? 'Verified Karachi Transit Stop'
                      : place.source === 'dropped_pin'
                        ? 'Dropped Map Location'
                        : 'Google Maps Place'}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-4 p-4">
              {/* Header: Name, Type, Rating, Open Status */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-lg leading-snug text-ink">
                    {place.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onToggleSave(place)}
                    aria-label={isSaved ? 'Remove saved place' : 'Save place'}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isSaved
                        ? 'border-ok bg-ok-tint text-ok-text'
                        : 'border-border-main bg-elevated text-ink-muted hover:border-accent hover:text-accent-text'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  {typeof place.rating === 'number' && (
                    <span className="flex items-center gap-1 font-semibold text-ink">
                      <Star className="h-3.5 w-3.5 text-warn" fill="currentColor" />
                      <span className="tabular-nums">{place.rating.toFixed(1)}</span>
                      {place.userRatingCount !== undefined && (
                        <span className="font-normal text-ink-muted tabular-nums">
                          ({place.userRatingCount.toLocaleString()})
                        </span>
                      )}
                    </span>
                  )}
                  {place.primaryTypeLabel && (
                    <span className="text-ink-muted">· {place.primaryTypeLabel}</span>
                  )}
                  {place.priceLevel && (
                    <span className="font-mono text-ink-muted">· {place.priceLevel}</span>
                  )}
                  {place.isOpen !== null && place.isOpen !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        place.isOpen
                          ? 'bg-ok-tint text-ok-text'
                          : 'bg-bad-tint text-bad-text'
                      }`}
                    >
                      {place.isOpen ? 'Open now' : 'Closed'}
                    </span>
                  )}
                </div>

                {place.address && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-muted">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>{place.address}</span>
                  </p>
                )}

                {place.editorialSummary && (
                  <p className="mt-2 rounded-xl border border-border-main/70 bg-panel px-3 py-2 text-xs leading-relaxed text-ink/90">
                    {place.editorialSummary}
                  </p>
                )}
              </div>

              {/* Action Buttons (Set Start / + Add Stop / Directions Here) */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onSetOrigin(place)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border-main bg-elevated px-2 py-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-accent hover:bg-accent-tint hover:text-accent-text"
                >
                  <Flag className="h-4 w-4 text-accent" />
                  <span>Set Start</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddStop(place)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border-main bg-elevated px-2 py-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-warn hover:bg-warn-tint hover:text-warn-text"
                >
                  <Plus className="h-4 w-4 text-warn" />
                  <span>Add Stop</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetDestination(place)}
                  className="safar-btn-primary-3d flex flex-col items-center justify-center gap-1 rounded-xl bg-accent px-2 py-2.5 text-[11px] font-semibold text-accent-ink transition-opacity hover:opacity-90"
                >
                  <Navigation className="h-4 w-4" />
                  <span>Directions</span>
                </button>
              </div>

              {/* Contact / Hours / Links */}
              {(place.nationalPhoneNumber ||
                place.websiteUri ||
                place.googleMapsUri ||
                (place.weekdayDescriptions && place.weekdayDescriptions.length > 0)) && (
                <div className="space-y-2 rounded-xl border border-border-main bg-panel p-3 text-xs">
                  {place.weekdayDescriptions && place.weekdayDescriptions.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowHours((h) => !h)}
                        className="flex w-full items-center justify-between text-left text-ink hover:text-accent-text"
                      >
                        <span className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-ink-muted" />
                          <span>Opening Hours</span>
                        </span>
                        <span className="text-[11px] text-accent-text">
                          {showHours ? 'Hide' : 'Show'}
                        </span>
                      </button>
                      {showHours && (
                        <ul className="mt-2 space-y-1 border-t border-border-main pt-2 text-[11px] text-ink-muted">
                          {place.weekdayDescriptions.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {place.nationalPhoneNumber && (
                    <p className="flex items-center gap-2 text-ink-muted">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono text-ink">{place.nationalPhoneNumber}</span>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    {place.websiteUri && (
                      <a
                        href={place.websiteUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 font-medium text-accent-text hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Website</span>
                      </a>
                    )}
                    {place.googleMapsUri && (
                      <a
                        href={place.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 font-medium text-accent-text hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open in Google Maps</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Recommended Nearby Transit Stations */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <TrainFront className="h-3.5 w-3.5 text-ok" />
                  <span>Recommended Nearby Stations</span>
                </h3>
                {loadingStations ? (
                  <div className="rounded-xl border border-border-main bg-panel p-3 text-center text-[11px] text-ink-muted">
                    Finding nearest transit stations...
                  </div>
                ) : nearbyStations.length === 0 ? (
                  <p className="rounded-xl border border-border-main bg-panel p-3 text-[11px] text-ink-muted">
                    No nearby transit stations found within 3.5 km.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {nearbyStations.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectStation(st)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-main bg-panel px-3 py-2 text-left text-xs transition-colors hover:border-ok hover:bg-ok-tint/35"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ok-tint text-ok-text">
                            {st.source === 'karachi_network' ? (
                              <TrainFront className="h-3.5 w-3.5" />
                            ) : (
                              <Bus className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{st.name}</p>
                            <p className="truncate text-[10px] text-ink-muted">
                              {st.source === 'karachi_network' ? 'Karachi Corridor' : 'Google Transit'} · Walk ~{st.walkMins}m
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-ok-text">
                          {st.distanceKm < 1
                            ? `${Math.round(st.distanceKm * 1000)} m`
                            : `${st.distanceKm.toFixed(1)} km`}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Real Google Places Reviews */}
              {place.reviews.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center justify-between text-xs font-semibold text-ink">
                    <span>Reviews</span>
                    <span className="text-[10px] font-normal text-ink-muted">
                      Source: Google Maps
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {place.reviews.map((rev, idx) => (
                      <div
                        key={`${rev.authorName}-${idx}`}
                        className="rounded-xl border border-border-main bg-panel p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            {rev.authorPhotoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={rev.authorPhotoUrl}
                                alt={rev.authorName}
                                referrerPolicy="no-referrer"
                                className="h-6 w-6 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-tint text-[10px] font-semibold text-accent-text">
                                {rev.authorName.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <span className="truncate font-semibold text-ink">
                              {rev.authorName}
                            </span>
                          </div>
                          <span className="flex shrink-0 items-center gap-0.5 font-mono text-[11px] text-warn">
                            <Star className="h-3 w-3" fill="currentColor" />
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                        {rev.relativeTime && (
                          <p className="mt-1 text-[10px] text-ink-muted">{rev.relativeTime}</p>
                        )}
                        {rev.text && (
                          <p className="mt-1.5 line-clamp-4 leading-relaxed text-ink/90">
                            {rev.text}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

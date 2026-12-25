'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Crosshair,
  MapPin,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressHazardImage, type CompressedImage } from '@/lib/image-compress';
import type {
  AiSource,
  AnalyzePhotoResponse,
  HazardCategory,
  HazardReport,
  HazardSeverity,
} from '@/types/transit';

const CATEGORIES: HazardCategory[] = ['Traffic', 'Crowd', 'Waterlogging', 'Roadblock'];
const SEVERITIES: HazardSeverity[] = ['Low', 'Medium', 'High'];

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  location: { lat: number; lng: number; label: string };
  onStartReposition: () => void;
  onSubmitHazard: (report: HazardReport) => void;
}

export function ReportModal({
  open,
  onClose,
  location,
  onStartReposition,
  onSubmitHazard,
}: ReportModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [compressed, setCompressed] = useState<CompressedImage | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [category, setCategory] = useState<HazardCategory>('Traffic');
  const [severity, setSeverity] = useState<HazardSeverity>('Medium');
  const [aiSummary, setAiSummary] = useState('');
  const [aiSource, setAiSource] = useState<AiSource | undefined>(undefined);
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const analyzeReport = async (img?: CompressedImage | null, noteText?: string) => {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze_photo',
          imageBase64: img?.apiBase64,
          mimeType: img?.mimeType,
          note: (noteText ?? note).trim(),
          locationLabel: location.label,
        }),
      });
      if (!res.ok) {
        if (res.status === 413) {
          throw new Error('Image is still too large after compression (max 2 MB).');
        }
        throw new Error('Auto-tagging unavailable. You can still pick tags manually.');
      }
      const data = (await res.json()) as AnalyzePhotoResponse;
      setCategory(data.category);
      setSeverity(data.severity);
      setAiSummary(data.aiSummary);
      setAiSource(data.source);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not analyze photo.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    setErrorMsg(null);
    setFileName(file.name);
    try {
      const result = await compressHazardImage(file);
      setCompressed(result);
      await analyzeReport(result, note);
    } catch {
      setErrorMsg('Failed to process image file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const report: HazardReport = {
      id: `hz-user-${Date.now()}`,
      category,
      severity,
      note: note.trim() || `${category} reported near ${location.label}.`,
      aiSummary:
        aiSummary.trim() ||
        `${category} (${severity}) reported near ${location.label}.`,
      lat: location.lat,
      lng: location.lng,
      locationLabel: location.label,
      timestamp: new Date().toISOString(),
      photoThumbDataUrl: compressed?.thumbDataUrl,
      aiSource,
      isSeeded: false,
      confirmations: 1,
    };

    onSubmitHazard(report);
    setCompressed(null);
    setFileName('');
    setAiSummary('');
    setAiSource(undefined);
    setNote('');
    setErrorMsg(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ backgroundColor: 'var(--ss-backdrop)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="safar-card-3d max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-border-main bg-card"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border-main px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-warn/40 bg-warn-tint">
                  <Camera className="h-4 w-4 text-warn" />
                </span>
                <div>
                  <h2 id="report-modal-title" className="font-display text-lg text-ink">
                    Report Hazard or Crowd Delay
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Add a note or optional photo for automatic Gemini tagging
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close report modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Selected Pin Location */}
              <div className="safar-well-3d flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-main bg-panel px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2 text-ink">
                  <MapPin className="h-4 w-4 shrink-0 text-bad" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{location.label}</p>
                    <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                      {location.lat.toFixed(4)}° N, {location.lng.toFixed(4)}° E
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStartReposition}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-accent/45 bg-accent-tint px-3 py-1.5 text-xs font-medium text-accent-text transition-colors hover:bg-accent hover:text-accent-ink"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>Reposition Pin</span>
                </button>
              </div>

              {/* Photo Dropzone / Compressed Preview */}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />

              {!compressed ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    void handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
                    dragOver
                      ? 'border-accent bg-accent-tint/50'
                      : 'border-border-strong bg-panel hover:border-accent/70'
                  }`}
                >
                  <Upload className="mb-2 h-5 w-5 text-accent" />
                  <span className="text-xs font-medium text-ink">
                    Upload or drop road/bus photo (optional)
                  </span>
                  <span className="mt-1 text-[11px] text-ink-muted">
                    Compressed client-side to ≤1024px JPEG (&lt;500 KB) before upload
                  </span>
                </button>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border-main bg-panel">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={compressed.thumbDataUrl}
                    alt="Compressed hazard upload preview"
                    className="h-36 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="truncate font-mono text-ink-muted tabular-nums">
                      {fileName || 'photo.jpg'} · {compressed.approxKb} KB
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="text-xs font-medium text-accent-text hover:underline"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCompressed(null);
                          setFileName('');
                        }}
                        aria-label="Remove uploaded photo"
                        className="text-bad-text hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Auto-Tag Card (Editable by commuter) */}
              <div className="safar-well-3d rounded-xl border border-accent/30 bg-panel p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    <span>{analyzing ? 'Analyzing report...' : 'Issue Classification'}</span>
                  </span>
                  {aiSource === 'cached_preview' && (
                    <span className="rounded-full border border-warn/40 bg-warn-tint px-2 py-0.5 text-[11px] font-medium text-warn-text">
                      Cached preview
                    </span>
                  )}
                  {aiSource === 'gemini_live' && (
                    <span className="rounded-full bg-ok-tint px-2 py-0.5 text-[11px] font-medium text-ok-text">
                      Auto-tagged
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2.5">
                  <div>
                    <p className="mb-1.5 text-[11px] text-ink-muted">Issue Type</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          aria-pressed={category === cat}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            category === cat
                              ? 'border-accent bg-accent-tint text-accent-text'
                              : 'border-border-main bg-elevated text-ink-muted hover:text-ink'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] text-ink-muted">Severity</p>
                    <div className="flex gap-1.5">
                      {SEVERITIES.map((sev) => {
                        const active = severity === sev;
                        const activeStyle =
                          sev === 'High'
                            ? 'border-bad bg-bad-tint text-bad-text'
                            : sev === 'Medium'
                              ? 'border-warn bg-warn-tint text-warn-text'
                              : 'border-ok bg-ok-tint text-ok-text';
                        return (
                          <button
                            key={sev}
                            type="button"
                            onClick={() => setSeverity(sev)}
                            aria-pressed={active}
                            className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                              active
                                ? activeStyle
                                : 'border-border-main bg-elevated text-ink-muted hover:text-ink'
                            }`}
                          >
                            {sev}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {aiSummary && (
                    <p className="rounded-lg border border-border-main bg-card px-3 py-2 text-xs text-ink">
                      {aiSummary}
                    </p>
                  )}
                </div>
              </div>

              {/* Commuter Note */}
              <div>
                <label htmlFor="hazard-note" className="mb-1.5 block text-xs font-medium text-ink-muted">
                  Commuter Note (Optional)
                </label>
                <textarea
                  id="hazard-note"
                  rows={2}
                  maxLength={400}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Standing water near bridge pillar, avoid rickshaw lane..."
                  className="w-full rounded-lg border border-border-main bg-panel px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-ink-muted">
                    Saves locally &amp; drops a live pin immediately
                  </p>
                  <button
                    type="button"
                    disabled={analyzing || (!note.trim() && !compressed)}
                    onClick={() => void analyzeReport(compressed, note)}
                    className="text-xs font-medium text-accent-text hover:underline disabled:opacity-45"
                  >
                    Auto-classify note
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-bad-text" role="alert">
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-border-main px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-border-main bg-elevated px-4 py-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={analyzing}
                className="safar-btn-primary-3d rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Submit Hazard Report
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

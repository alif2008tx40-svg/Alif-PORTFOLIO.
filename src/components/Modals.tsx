import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Contrast,
  ExternalLink,
  Mail,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  SERVICES,
  getCategoryMeta,
  isSafeHttpUrl,
  type PortfolioConfig,
  type ProjectRecord,
} from '../data/portfolioData';

function useModalLock(
  isOpen: boolean,
  onClose: () => void,
  onPrev?: () => void,
  onNext?: () => void
) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && onPrev) onPrev();
      if (event.key === 'ArrowRight' && onNext) onNext();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, onPrev, onNext]);
}

/* -------------------------------------------------------------------------- */
/*                    Animated B&W -> Color Project Lightbox                  */
/* -------------------------------------------------------------------------- */

interface ArtworkLightboxProps {
  artwork: ProjectRecord | null;
  totalCount: number;
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onInquire: (title: string) => void;
}

export function ArtworkLightbox({
  artwork,
  totalCount,
  currentIndex,
  onClose,
  onPrev,
  onNext,
  onInquire,
}: ArtworkLightboxProps) {
  const [isMonochrome, setIsMonochrome] = useState(false);

  useModalLock(Boolean(artwork), onClose, onPrev, onNext);

  useEffect(() => {
    if (artwork) {
      setIsMonochrome(false);
    }
  }, [artwork?.id]);

  const catLabel = artwork ? getCategoryMeta(artwork.category).label : '';

  return (
    <AnimatePresence>
      {artwork && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B0B0B]/88 p-4 backdrop-blur-sm sm:p-6"
          onClick={onClose}
        >
          <motion.div
            key="lightbox-shell"
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-[20px] border border-white/12 bg-[#0F0F0F] text-white"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-7 sm:py-4">
              <div className="flex min-w-0 items-center gap-3 text-[11px] font-medium uppercase tracking-[0.09em] text-white/60">
                <span className="shrink-0 tabular-nums text-white">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
                </span>
                <span aria-hidden="true">/</span>
                <span className="truncate">{catLabel}</span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMonochrome((prev) => !prev)}
                  aria-pressed={isMonochrome}
                  className={`dark-focus inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] transition-colors duration-200 ${
                    isMonochrome
                      ? 'border-white bg-white text-[#0B0B0B]'
                      : 'border-white/25 bg-transparent text-white hover:border-white hover:bg-white/10'
                  }`}
                >
                  <Contrast className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  {isMonochrome ? 'COLOR' : 'B&W'}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close project viewer"
                  className="dark-focus inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B]"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Artwork Stage with Dramatic B&W -> Color Reveal Animation */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#080808] p-4 sm:p-7">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous project"
                className="dark-focus absolute left-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0B0B0B]/70 text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B] sm:left-5 sm:h-11 sm:w-11"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
              </button>

              <AnimatePresence mode="wait">
                <motion.button
                  key={artwork.id}
                  type="button"
                  onClick={() => setIsMonochrome((prev) => !prev)}
                  aria-label="Click artwork to toggle black-and-white and full-color animation"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="dark-focus relative flex max-h-[60vh] items-center justify-center overflow-hidden rounded-[8px] focus-visible:outline-offset-4"
                >
                  <motion.img
                    src={artwork.image}
                    alt={artwork.imageAlt}
                    referrerPolicy="no-referrer"
                    initial={{ filter: 'grayscale(100%) contrast(1.12)' }}
                    animate={{
                      filter: isMonochrome
                        ? 'grayscale(100%) contrast(1.12)'
                        : 'grayscale(0%) contrast(1)',
                    }}
                    transition={{
                      duration: 0.85,
                      delay: isMonochrome ? 0 : 0.12,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="max-h-[60vh] w-auto max-w-full rounded-[6px] object-contain"
                  />
                </motion.button>
              </AnimatePresence>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next project"
                className="dark-focus absolute right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0B0B0B]/70 text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B] sm:right-5 sm:h-11 sm:w-11"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {/* Bottom Caption Strip with Drive Link & Original Preview */}
            <div className="flex flex-col justify-between gap-4 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-end sm:px-7 sm:py-5">
              <div className="min-w-0 max-w-2xl">
                <h2
                  id="lightbox-title"
                  className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.015em] text-white sm:text-xl"
                >
                  {artwork.title}
                </h2>
                <p className="mt-1 text-xs leading-[1.6] text-white/70 sm:text-[13px]">
                  {artwork.description}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <a
                  href={artwork.image}
                  download={`${artwork.id}.jpg`}
                  className="dark-focus inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white/10 sm:text-[11px]"
                >
                  Open Original
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                </a>

                {artwork.externalUrl && isSafeHttpUrl(artwork.externalUrl) && (
                  <a
                    href={artwork.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="dark-focus inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B] sm:text-[11px]"
                  >
                    Project Link
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onInquire(artwork.title)}
                  className="dark-focus inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0B0B0B] transition-opacity hover:opacity-90 sm:text-[11px]"
                >
                  Inquire
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Contact Modal                               */
/* -------------------------------------------------------------------------- */

interface ContactModalProps {
  isOpen: boolean;
  designerName: string;
  email: string;
  initialSubject?: string;
  onClose: () => void;
}

export function ContactModal({
  isOpen,
  designerName,
  email,
  initialSubject = '',
  onClose,
}: ContactModalProps) {
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [service, setService] = useState(SERVICES[0].title);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useModalLock(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setSubmitted(false);
      if (initialSubject) {
        const matched = SERVICES.find((s) => s.title === initialSubject);
        if (matched) {
          setService(matched.title);
          setMessage('');
        } else {
          setMessage(`Hi ${designerName}, I would like to discuss a project similar to "${initialSubject}".`);
        }
      }
    }
  }, [isOpen, initialSubject, designerName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !senderEmail.trim() || !message.trim()) {
      setError('Please fill in your name, email address, and project message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const mailtoHref = `mailto:${email}?subject=${encodeURIComponent(
    `Project Inquiry for ${designerName} — ${service}`
  )}&body=${encodeURIComponent(
    `Hi ${designerName},\n\nName: ${name || '-'}\nEmail: ${senderEmail || '-'}\n\n${message || 'I would love to collaborate on a new graphic design project.'}`
  )}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="contact-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B0B0B]/70 p-4 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.div
            key="contact-dialog"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-lg rounded-[20px] bg-white p-6 text-[#101010] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EAEAEA] pb-5">
              <div>
                <h2
                  id="contact-modal-title"
                  className="font-[var(--font-display)] text-2xl font-semibold uppercase tracking-[-0.025em]"
                >
                  Work With {designerName}
                </h2>
                <p className="mt-1 text-xs uppercase tracking-[0.06em] text-[#777777]">
                  Direct inquiries · {email}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact form"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] text-[#101010] transition-colors hover:border-[#101010] hover:bg-[#101010] hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {submitted ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#0B0B0B] text-white">
                  <Check className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <h3 className="font-[var(--font-display)] text-xl font-semibold uppercase tracking-[-0.02em]">
                  Inquiry Ready
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-[#555555]">
                  Thank you, {name}. Click below to send your brief directly to{' '}
                  <span className="font-medium text-[#101010]">{email}</span>.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Via Email
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full border border-[#D5D5D5] px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#101010] transition-colors hover:border-[#101010]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] placeholder:text-[#9A9A9A] focus:border-[#101010]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="mt-1.5 w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] placeholder:text-[#9A9A9A] focus:border-[#101010]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-service"
                    className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                  >
                    Service Focus
                  </label>
                  <select
                    id="contact-service"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] focus:border-[#101010]"
                  >
                    {SERVICES.map((item) => (
                      <option key={item.id} value={item.title}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                  >
                    Project Brief
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your goals, timeline, and scope..."
                    className="mt-1.5 w-full resize-none rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] placeholder:text-[#9A9A9A] focus:border-[#101010]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#101010]">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-[#555555] underline underline-offset-4 hover:text-[#101010]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Email directly
                  </a>
                  <button
                    type="submit"
                    className="rounded-full bg-[#0B0B0B] px-7 py-3 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                  >
                    Send Inquiry
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Customize Profile                             */
/* -------------------------------------------------------------------------- */

interface CustomizeModalProps {
  isOpen: boolean;
  config: PortfolioConfig;
  onSave: (next: PortfolioConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

export function CustomizeModal({
  isOpen,
  config,
  onSave,
  onReset,
  onClose,
}: CustomizeModalProps) {
  const [draft, setDraft] = useState<PortfolioConfig>(config);

  useModalLock(isOpen, onClose);

  useEffect(() => {
    if (isOpen) setDraft(config);
  }, [isOpen, config]);

  const handleStatChange = (index: number, field: 'value' | 'label', value: string) => {
    setDraft((prev) => ({
      ...prev,
      stats: prev.stats.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="customize-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#0B0B0B]/55 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.aside
            key="customize-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="customize-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-white text-[#101010]"
          >
            <div className="flex items-center justify-between border-b border-[#EAEAEA] px-6 py-5">
              <div>
                <h2
                  id="customize-modal-title"
                  className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em]"
                >
                  Edit Profile &amp; Links
                </h2>
                <p className="text-[11px] text-[#777777]">
                  Saved locally in your browser
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close editor"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5] text-[#101010] transition-colors hover:border-[#101010] hover:bg-[#101010] hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="flex-1 space-y-5 overflow-y-auto px-6 py-6"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cfg-name" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                    Name
                  </label>
                  <input
                    id="cfg-name"
                    type="text"
                    value={draft.designerName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, designerName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-brand" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                    Wordmark
                  </label>
                  <input
                    id="cfg-brand"
                    type="text"
                    value={draft.brandName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cfg-email" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                  Contact Email
                </label>
                <input
                  id="cfg-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="cfg-fb" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                  Facebook Profile URL
                </label>
                <input
                  id="cfg-fb"
                  type="url"
                  value={draft.facebookUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, facebookUrl: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="cfg-ig" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                  Instagram Profile URL
                </label>
                <input
                  id="cfg-ig"
                  type="url"
                  value={draft.instagramUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                />
              </div>

              <div className="space-y-3 border-t border-[#EAEAEA] pt-5">
                <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                  About Statistics
                </p>
                {draft.stats.map((stat, idx) => (
                  <div key={stat.id} className="grid grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      aria-label={`Statistic ${idx + 1} value`}
                      value={stat.value}
                      onChange={(e) => handleStatChange(idx, 'value', e.target.value)}
                      className="rounded-xl border border-[#D5D5D5] px-3 py-2 text-sm font-medium tabular-nums"
                    />
                    <input
                      type="text"
                      aria-label={`Statistic ${idx + 1} label`}
                      value={stat.label}
                      onChange={(e) => handleStatChange(idx, 'label', e.target.value)}
                      className="col-span-2 rounded-xl border border-[#D5D5D5] px-3 py-2 text-xs uppercase"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-[#EAEAEA] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-[#777777] hover:text-[#101010]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Defaults
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0B0B0B] px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

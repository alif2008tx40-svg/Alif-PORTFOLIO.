import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, LayoutDashboard, Lock, Mail } from 'lucide-react';
import { GradientHeading } from './GradientHeading';
import { SocialGlyph } from './Icons';

interface ContactFooterProps {
  designerName: string;
  brandName: string;
  creditName: string;
  email: string;
  facebookUrl: string;
  instagramUrl: string;
  isAdminAuthenticated: boolean;
  onOpenContact: () => void;
  onOpenAdmin: () => void;
}

function getHandleFromUrl(url: string, fallback: string, prefix = ''): string {
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split('/').filter(Boolean)[0];
    return segment ? `${prefix}${segment}` : fallback;
  } catch {
    return fallback;
  }
}

export function ContactFooter({
  designerName,
  brandName,
  creditName,
  email,
  facebookUrl,
  instagramUrl,
  isAdminAuthenticated,
  onOpenContact,
  onOpenAdmin,
}: ContactFooterProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const facebookHandle = getHandleFromUrl(facebookUrl, 'task141soldier');
  const instagramHandle = getHandleFromUrl(instagramUrl, '@airforce_fighterx', '@');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <footer
      id="contact"
      aria-label="Contact and footer"
      className="bg-[#0B0B0B] text-white"
    >
      <div className="mx-auto max-w-[1280px] px-5 pt-14 pb-10 sm:px-8 sm:pt-20 sm:pb-12 lg:px-12 lg:pt-24">
        {/* Top Row: Designer Title + Manage Projects */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-white/12 pb-8 sm:flex-row sm:items-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
            {designerName} <span aria-hidden="true">·</span> Graphic Designer <span aria-hidden="true">·</span> Direct Contact Channels
          </p>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="dark-focus inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/25 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white/75 transition-colors hover:border-white hover:text-white"
          >
            {isAdminAuthenticated ? (
              <>
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                Admin Dashboard
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Owner Login
              </>
            )}
          </button>
        </div>

        {/* Dedicated Facebook, Instagram & Email Channel Cards with Circular Icon Rings */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Facebook Channel */}
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Visit ${designerName}'s Facebook profile`}
            className="dark-focus group flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.03] px-5 py-5 transition-colors duration-200 hover:border-white/50 hover:bg-white/[0.08]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#0B0B0B] text-white ring-1 ring-white/10 transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-[#0B0B0B]">
                <SocialGlyph id="facebook" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/55">
                  Facebook
                </p>
                <p className="mt-0.5 truncate text-sm font-medium text-white">
                  {facebookHandle}
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" strokeWidth={1.6} aria-hidden="true" />
          </a>

          {/* Instagram Channel */}
          <a
            href={instagramUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Visit ${designerName}'s Instagram profile`}
            className="dark-focus group flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.03] px-5 py-5 transition-colors duration-200 hover:border-white/50 hover:bg-white/[0.08]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#0B0B0B] text-white ring-1 ring-white/10 transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-[#0B0B0B]">
                <SocialGlyph id="instagram" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/55">
                  Instagram
                </p>
                <p className="mt-0.5 truncate text-sm font-medium text-white">
                  {instagramHandle}
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" strokeWidth={1.6} aria-hidden="true" />
          </a>

          {/* Email Channel with Circular Ring + Direct Mailto & Copy */}
          <div className="group flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.03] px-5 py-5 transition-colors duration-200 hover:border-white/50 hover:bg-white/[0.08]">
            <a
              href={`mailto:${email}`}
              aria-label={`Send email to ${email}`}
              className="dark-focus flex min-w-0 flex-1 items-center gap-4"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/40 bg-[#0B0B0B] text-white ring-2 ring-white/15 transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-[#0B0B0B]">
                <Mail className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/55">
                  Email
                </p>
                <p className="mt-0.5 truncate text-sm font-medium text-white">
                  {email}
                </p>
              </div>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copy email address"
              title="Copy email address"
              className="dark-focus inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B]"
            >
              {copiedEmail ? (
                <Check className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Monumental Display Headline */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14 sm:mt-20 lg:mt-24"
        >
          <a
            href={`mailto:${email}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenContact();
            }}
            className="dark-focus group mx-auto block max-w-[1160px] transition-opacity duration-300 hover:opacity-90 focus-visible:outline-offset-8"
          >
            <GradientHeading
              lines={["LET'S TALK"]}
              viewBox="0 0 1160 184"
              fontSize={168}
              fontWeight={500}
              letterSpacing="-0.025em"
              baselineY={148}
              variant="footer"
            />
          </a>
        </motion.div>

        {/* Horizontal Pill Action Row */}
        <div className="mt-12 grid grid-cols-2 gap-3 sm:mt-14 sm:grid-cols-4 sm:gap-4">
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="dark-focus inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-xs font-medium uppercase tracking-[0.07em] text-[#0B0B0B] transition-colors duration-200 hover:bg-[#E5E5E5] sm:h-14 sm:text-sm"
          >
            <SocialGlyph id="facebook" />
            FACEBOOK
          </a>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="dark-focus inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-xs font-medium uppercase tracking-[0.07em] text-[#0B0B0B] transition-colors duration-200 hover:bg-[#E5E5E5] sm:h-14 sm:text-sm"
          >
            <SocialGlyph id="instagram" />
            INSTAGRAM
          </a>
          <a
            href={`mailto:${email}`}
            className="dark-focus inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-xs font-medium uppercase tracking-[0.07em] text-[#0B0B0B] transition-colors duration-200 hover:bg-[#E5E5E5] sm:h-14 sm:text-sm"
          >
            <Mail className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            EMAIL ME
          </a>
          <button
            type="button"
            onClick={onOpenContact}
            className="dark-focus inline-flex h-12 items-center justify-center whitespace-nowrap rounded-full border border-white/60 bg-transparent px-5 text-xs font-medium uppercase tracking-[0.07em] text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-[#0B0B0B] sm:h-14 sm:text-sm"
          >
            START A PROJECT
          </button>
        </div>

        {/* Bottom Legal & Brand Credit Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/12 pt-7 text-[10px] font-medium uppercase tracking-[0.09em] text-white/60 sm:mt-16 sm:flex-row sm:text-[11px]">
          <p>
            © 2026 <span className="text-white">{brandName.replace(/\.$/, '')}</span>. ALL RIGHTS RESERVED.
          </p>
          <p>
            DESIGNED BY <span className="text-white">{creditName}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

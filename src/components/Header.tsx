import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, LayoutDashboard, Lock, Menu, Share2, X } from 'lucide-react';
import { HEADER_SOCIALS } from '../data/portfolioData';
import { SocialGlyph } from './Icons';

export type NavSectionId = 'home' | 'about' | 'featured' | 'projects' | 'services';

interface NavLink {
  id: NavSectionId;
  label: string;
  href: string;
}

const NAV_LINKS: NavLink[] = [
  { id: 'home', label: 'HOME', href: '#home' },
  { id: 'about', label: 'ABOUT', href: '#about' },
  { id: 'projects', label: 'PORTFOLIO', href: '#projects' },
  { id: 'services', label: 'SERVICES', href: '#services' },
];

interface HeaderProps {
  brandName: string;
  facebookUrl: string;
  instagramUrl: string;
  email: string;
  activeSection: NavSectionId;
  isAdminAuthenticated: boolean;
  onNavigate: (id: NavSectionId) => void;
  onOpenContact: () => void;
  onOpenAdmin: () => void;
  onSharePortfolio: () => void;
  copiedShare: boolean;
}

export function Header({
  brandName,
  facebookUrl,
  instagramUrl,
  email,
  activeSection,
  isAdminAuthenticated,
  onNavigate,
  onOpenContact,
  onOpenAdmin,
  onSharePortfolio,
  copiedShare,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const socials = HEADER_SOCIALS.map((social) => {
    if (social.id === 'facebook') return { ...social, href: facebookUrl };
    if (social.id === 'instagram') return { ...social, href: instagramUrl };
    return social;
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLinkClick = (id: NavSectionId) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
          scrolled
            ? 'border-b border-[#E5E5E5] bg-white/92 backdrop-blur-md'
            : 'border-b border-[#EAEAEA] bg-white/95'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8 lg:h-[78px] lg:gap-8 lg:px-12">
          {/* Left: Minimal Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="whitespace-nowrap shrink-0 font-[var(--font-display)] text-lg font-extrabold tracking-[-0.04em] text-[#101010] sm:text-xl"
          >
            {brandName}
          </a>

          {/* Center: Signature Pill Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center md:flex"
          >
            <div className="flex items-center">
              {NAV_LINKS.map((link) => {
                const isActive =
                  activeSection === link.id ||
                  (link.id === 'projects' && activeSection === 'featured');
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(link.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`whitespace-nowrap shrink-0 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.07em] transition-colors duration-200 lg:px-5 ${
                      isActive
                        ? 'border-[#101010] bg-[#101010] text-white'
                        : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010] hover:bg-[#F5F5F5]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Right: Social Icons + Quick Share + Menu */}
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-1 lg:flex">
              {socials.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors duration-200 hover:border-[#101010] hover:bg-[#101010] hover:text-white"
                >
                  <SocialGlyph id={social.id} />
                </a>
              ))}
              <a
                href={`mailto:${email}`}
                aria-label={`Email ${email}`}
                title={email}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors duration-200 hover:border-[#101010] hover:bg-[#101010] hover:text-white"
              >
                <span className="sr-only">{email}</span>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </a>
            </div>

            <button
              type="button"
              onClick={onSharePortfolio}
              aria-label="Copy shareable portfolio link"
              title="Copy portfolio link"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors duration-200 hover:border-[#101010] hover:bg-[#101010] hover:text-white sm:inline-flex"
            >
              {copiedShare ? (
                <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
              ) : (
                <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors duration-200 hover:border-[#101010] hover:bg-[#101010] hover:text-white sm:h-9 sm:w-9"
            >
              {menuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Animated Slide-Over Menu Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="menu-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#0B0B0B]/45 backdrop-blur-[2px]"
            onClick={() => setMenuOpen(false)}
          >
            <motion.aside
              key="menu-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation menu"
              className="flex h-full w-full max-w-md flex-col justify-between bg-[#0B0B0B] px-7 py-8 text-white sm:px-10"
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-6">
                <span className="font-[var(--font-display)] text-lg font-extrabold tracking-[-0.04em]">
                  {brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="dark-focus inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-[#0B0B0B]"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>

              <nav aria-label="Full navigation" className="my-auto flex flex-col py-6">
                {NAV_LINKS.map((link, index) => {
                  const isActive = activeSection === link.id;
                  return (
                    <motion.a
                      key={link.id}
                      href={link.href}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 + index * 0.04,
                        duration: 0.3,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        handleLinkClick(link.id);
                      }}
                      className={`dark-focus group flex items-baseline justify-between border-b border-white/12 py-4 font-[var(--font-display)] text-3xl font-medium uppercase tracking-[-0.02em] transition-colors ${
                        isActive ? 'text-white' : 'text-white/60 hover:text-white'
                      }`}
                    >
                      <span>{link.label}</span>
                      <span className="text-xs font-normal tracking-[0.12em] text-white/40 group-hover:text-white/80 tabular-nums">
                        0{index + 1}
                      </span>
                    </motion.a>
                  );
                })}
              </nav>

              <div className="space-y-4 border-t border-white/15 pt-6">
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenContact();
                    }}
                    className="dark-focus whitespace-nowrap rounded-full bg-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0B0B0B] transition-opacity hover:opacity-90"
                  >
                    CONTACT ME
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="dark-focus inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/35 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white/10"
                  >
                    {isAdminAuthenticated ? (
                      <>
                        <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                        ADMIN DASHBOARD
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        OWNER LOGIN
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onSharePortfolio}
                    className="dark-focus inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white/80 transition-colors hover:border-white hover:text-white"
                  >
                    {copiedShare ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        LINK COPIED
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        COPY SHARE LINK
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {socials.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className="dark-focus inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B]"
                    >
                      <SocialGlyph id={social.id} />
                    </a>
                  ))}
                  <a
                    href={`mailto:${email}`}
                    aria-label={`Email ${email}`}
                    className="dark-focus inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white hover:text-[#0B0B0B]"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </a>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

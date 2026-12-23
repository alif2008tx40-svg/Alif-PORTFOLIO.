import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Share2 } from 'lucide-react';
import { HERO_SKILLS } from '../data/portfolioData';
import { GradientHeading } from './GradientHeading';
import { CircleArrowButton } from './Icons';

interface HeroSectionProps {
  designerName: string;
  profession: string;
  establishedYear: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroIntro: string;
  heroImage: string;
  heroImageAlt: string;
  onExplore: () => void;
  onContact: () => void;
  onShare: () => void;
  copiedShare: boolean;
  onSelectDiscipline: (skill: string) => void;
  onSelectArtwork: () => void;
}

export function HeroSection({
  designerName,
  profession,
  establishedYear,
  heroHeadlineLine1,
  heroHeadlineLine2,
  heroIntro,
  heroImage,
  heroImageAlt,
  onExplore,
  onContact,
  onShare,
  copiedShare,
  onSelectDiscipline,
  onSelectArtwork,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      aria-label="Hero"
      className="relative overflow-hidden bg-white pt-8 pb-12 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        {/* Identity Line */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-[#555555] sm:mb-4 sm:text-xs"
        >
          {designerName} <span aria-hidden="true">·</span> {profession}
        </motion.p>

        {/* Monumental Requested Headline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mx-auto max-w-[1200px]"
        >
          <GradientHeading
            as="h1"
            lines={[heroHeadlineLine1, heroHeadlineLine2]}
            viewBox="0 0 1320 228"
            fontSize={92}
            fontWeight={600}
            letterSpacing="-0.03em"
            lineHeight={1.06}
            baselineY={88}
            variant="hero"
          />
        </motion.div>

        {/* Balanced 3-Column Editorial Composition */}
        <div className="relative z-20 mt-7 grid grid-cols-1 items-start gap-8 sm:mt-9 md:mt-11 md:grid-cols-12 md:gap-6 lg:mt-12">
          {/* Left Column: Year Stamp + CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="order-2 flex flex-col items-start gap-6 pt-1 md:order-1 md:col-span-3 md:pt-6 lg:pt-10"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#101010] sm:text-xs">
              {profession} · EST.{' '}
              <span className="tabular-nums">{establishedYear}</span>
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onContact}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0B0B0B] px-6 py-3 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
              >
                CONTACT ME
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D5D5D5] bg-white px-4 py-3 text-[10px] font-medium uppercase tracking-[0.08em] text-[#101010] transition-colors hover:border-[#101010]"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                    COPIED
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    SHARE
                  </>
                )}
              </button>
            </div>

            <CircleArrowButton
              direction="down-right"
              size="lg"
              ariaLabel="Explore Alif's portfolio"
              onClick={onExplore}
            />
          </motion.div>

          {/* Center Column: Hero Artwork with smooth B&W -> Color reveal */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="order-1 mx-auto w-full max-w-[380px] md:order-2 md:col-span-6 md:max-w-[440px] lg:max-w-[480px]"
          >
            <button
              type="button"
              onClick={onSelectArtwork}
              aria-label="Open featured hero artwork with B&W to color animation"
              className="group relative block aspect-[4/5] w-full overflow-hidden rounded-[6px] border border-[#E5E5E5] bg-[#F5F5F5] focus-visible:outline-offset-4"
            >
              <motion.img
                src={heroImage}
                alt={heroImageAlt}
                referrerPolicy="no-referrer"
                initial={{ filter: 'grayscale(100%) contrast(1.08)', scale: 1.03 }}
                animate={{ filter: 'grayscale(0%) contrast(1)', scale: 1 }}
                transition={{ duration: 1.2, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
              />
            </button>
          </motion.div>

          {/* Right Column: Intro Paragraph + Disciplines List */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="order-3 flex flex-col justify-between gap-8 md:col-span-3 md:h-full md:items-end md:pt-6 md:pb-4 md:text-right lg:pt-10"
          >
            <p className="max-w-[280px] text-[12px] font-medium leading-[1.65] text-[#101010] md:max-w-[240px]">
              {heroIntro}
            </p>

            <ul
              aria-label="Core design disciplines"
              className="flex flex-wrap gap-x-5 gap-y-2 md:flex-col md:items-end md:gap-2.5"
            >
              {HERO_SKILLS.map((skill) => (
                <li key={skill}>
                  <button
                    type="button"
                    onClick={() => onSelectDiscipline(skill)}
                    className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.07em] text-[#101010] transition-opacity duration-200 hover:opacity-55 sm:text-xs"
                  >
                    {skill}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

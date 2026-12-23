import { motion } from 'framer-motion';
import type { StatItem } from '../data/portfolioData';
import { GradientHeading } from './GradientHeading';
import { CircleArrowButton } from './Icons';

interface StatisticsProps {
  stats: StatItem[];
}

export function Statistics({ stats }: StatisticsProps) {
  return (
    <div className="mt-12 grid grid-cols-1 border border-[#D5D5D5] bg-white sm:grid-cols-3 md:mt-14">
      {stats.map((stat, idx) => (
        <motion.div
          key={stat.id}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{
            duration: 0.55,
            delay: idx * 0.08,
            ease: [0.16, 1, 0.3, 1],
          }}
          className={`flex flex-col items-start justify-center px-7 py-9 text-left sm:px-8 sm:py-11 lg:px-12 lg:py-14 ${
            idx > 0 ? 'border-t border-[#D5D5D5] sm:border-t-0 sm:border-l' : ''
          }`}
        >
          <span className="font-[var(--font-display)] text-4xl font-medium tracking-[-0.03em] text-[#101010] tabular-nums sm:text-[46px] lg:text-[56px]">
            {stat.value}
          </span>
          <span className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#555555] sm:text-xs">
            {stat.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

interface AboutSectionProps {
  aboutIntro: string;
  stats: StatItem[];
  onScrollToProjects: () => void;
}

export function AboutSection({
  aboutIntro,
  stats,
  onScrollToProjects,
}: AboutSectionProps) {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="bg-white py-16 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center md:gap-12">
          {/* Oversized Lightweight Heading + Overlapping Circular Arrow */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-end"
          >
            <div className="w-[230px] sm:w-[320px] md:w-[380px] lg:w-[440px]">
              <GradientHeading
                id="about-heading"
                lines={['ABOUT']}
                viewBox="0 0 430 112"
                fontSize={110}
                fontWeight={300}
                letterSpacing="-0.02em"
                align="left"
                baselineY={92}
                variant="about"
              />
            </div>
            <CircleArrowButton
              direction="up-right"
              size="md"
              ariaLabel="Jump to featured projects"
              onClick={onScrollToProjects}
              className="relative z-10 -ml-7 mb-1 ring-4 ring-white sm:-ml-10 sm:mb-2 md:-ml-12"
            />
          </motion.div>

          {/* Right Editorial Introduction */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[440px] text-[11px] font-medium uppercase leading-[1.7] tracking-[0.04em] text-[#101010] sm:text-xs"
          >
            {aboutIntro}
          </motion.p>
        </div>

        {/* Three Equal-Width Read-Only Statistic Cards */}
        <Statistics stats={stats} />
      </div>
    </section>
  );
}

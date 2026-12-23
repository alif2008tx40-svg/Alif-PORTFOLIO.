import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { getCategoryMeta, type ProjectRecord } from '../data/portfolioData';
import { GradientHeading } from './GradientHeading';
import { CircleArrowButton } from './Icons';

interface FeaturedSectionProps {
  projects: ProjectRecord[];
  onSelectProject: (project: ProjectRecord) => void;
  onViewAll: () => void;
}

export function FeaturedSection({
  projects,
  onSelectProject,
  onViewAll,
}: FeaturedSectionProps) {
  if (projects.length === 0) return null;

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="border-t border-[#EAEAEA] bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="w-full max-w-[540px]">
            <GradientHeading
              id="featured-heading"
              lines={['FEATURED']}
              viewBox="0 0 600 106"
              fontSize={100}
              fontWeight={500}
              letterSpacing="-0.025em"
              align="left"
              baselineY={88}
              variant="about"
            />
            <p className="mt-2 text-xs uppercase tracking-[0.07em] text-[#666666]">
              Curated highlights selected from the Admin Dashboard.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.08em] text-[#777777] sm:inline">
              BROWSE ALL CATEGORIES
            </span>
            <CircleArrowButton
              direction="down-right"
              size="md"
              ariaLabel="Jump to full categorized portfolio"
              onClick={onViewAll}
            />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {projects.slice(0, 4).map((project, index) => {
            const catMeta = getCategoryMeta(project.category);
            return (
              <motion.article
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  aria-label={`View featured project ${project.title}`}
                  className="flex h-full w-full flex-col text-left focus-visible:outline-offset-4"
                >
                  <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[6px] border border-[#E5E5E5] bg-[#F5F5F5]">
                    <img
                      src={project.image}
                      alt={project.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain grayscale contrast-[1.06] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] group-hover:grayscale-0 group-hover:contrast-100 group-focus-visible:grayscale-0"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-[#0B0B0B]/75 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    >
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} />
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-baseline justify-between gap-2">
                    <h3 className="truncate font-[var(--font-display)] text-sm font-semibold uppercase tracking-[0.02em] text-[#101010]">
                      {project.title}
                    </h3>
                    <span className="shrink-0 text-[10px] font-medium tabular-nums text-[#777777]">
                      {project.year}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-[#777777]">
                    {catMeta.label}
                  </p>
                </button>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

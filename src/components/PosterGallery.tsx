import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Contrast } from 'lucide-react';
import type {
  CategoryMeta,
  PortfolioCategoryId,
  ProjectRecord,
} from '../data/portfolioData';
import { GradientHeading } from './GradientHeading';

interface GalleryTileProps {
  project: ProjectRecord;
  index: number;
  forceColor: boolean;
  onSelect: (project: ProjectRecord) => void;
}

function GalleryTile({ project, index, forceColor, onSelect }: GalleryTileProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.48,
        delay: Math.min((index % 4) * 0.05, 0.16),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group"
    >
      <button
        type="button"
        onClick={() => onSelect(project)}
        aria-label={`Open ${project.title} with animated color reveal`}
        className="flex h-full w-full flex-col text-left focus-visible:outline-offset-4"
      >
        <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[6px] border border-[#E5E5E5] bg-[#F5F5F5]">
          {!imgFailed ? (
            <img
              src={project.image}
              alt={project.imageAlt}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`h-full w-full object-contain transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] ${
                forceColor
                  ? 'grayscale-0 contrast-100'
                  : 'grayscale contrast-[1.08] group-hover:grayscale-0 group-hover:contrast-100 group-focus-visible:grayscale-0'
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs uppercase tracking-[0.08em] text-[#777777]">
              {project.title}
            </div>
          )}

          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-[#0B0B0B]/75 text-white opacity-0 backdrop-blur-[2px] transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.6} />
          </span>
        </div>

        <div className="mt-3.5 flex items-baseline justify-between gap-2">
          <h4 className="truncate font-[var(--font-display)] text-xs font-semibold uppercase tracking-[0.025em] text-[#101010] sm:text-sm">
            {project.title}
          </h4>
          <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.09em] text-[#777777] tabular-nums">
            {project.number}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-[11px] leading-[1.5] text-[#666666]">
          {project.description}
        </p>
      </button>
    </motion.article>
  );
}

interface PosterGalleryProps {
  categories: CategoryMeta[];
  projects: ProjectRecord[];
  activeCategory: PortfolioCategoryId;
  onCategoryChange: (id: PortfolioCategoryId) => void;
  onSelectProject: (project: ProjectRecord) => void;
}

export function PosterGallery({
  categories,
  projects,
  activeCategory,
  onCategoryChange,
  onSelectProject,
}: PosterGalleryProps) {
  const [showAllInColor, setShowAllInColor] = useState(false);

  // Exclude hero artwork inside "All Categories" view only if desired, or keep clean category completeness
  const visibleCategories =
    activeCategory === 'ALL'
      ? categories.filter((cat) => projects.some((p) => p.category === cat.id))
      : categories.filter((cat) => cat.id === activeCategory);

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="border-t border-[#EAEAEA] bg-white py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        {/* Oversized Editorial Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-[1160px] text-center"
        >
          <GradientHeading
            id="projects-heading"
            lines={['PORTFOLIO']}
            viewBox="0 0 980 118"
            fontSize={108}
            fontWeight={500}
            letterSpacing="-0.025em"
            baselineY={94}
            variant="section"
          />
          <p className="mx-auto mt-4 max-w-[600px] text-[11px] font-medium uppercase leading-[1.65] tracking-[0.06em] text-[#555555] sm:text-xs">
            Explore projects organized into 8 clear design categories. Hover or
            click any artwork to watch the black-and-white to color animation.
          </p>
        </motion.div>

        {/* Category Navigation Filter Tabs + Global B&W / Color Toggle */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-y border-[#EAEAEA] py-5 sm:mt-12 lg:flex-row lg:items-center">
          <div
            role="tablist"
            aria-label="Filter portfolio by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'ALL'}
              onClick={() => onCategoryChange('ALL')}
              className={`whitespace-nowrap shrink-0 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.07em] transition-colors duration-200 sm:text-[11px] ${
                activeCategory === 'ALL'
                  ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                  : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010] hover:bg-[#F5F5F5]'
              }`}
            >
              All <span className="ml-1 opacity-70 tabular-nums">{projects.length}</span>
            </button>

            {categories.map((category) => {
              const count = projects.filter((item) => item.category === category.id).length;
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(category.id)}
                  className={`whitespace-nowrap shrink-0 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.07em] transition-colors duration-200 sm:text-[11px] ${
                    isActive
                      ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                      : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010] hover:bg-[#F5F5F5]'
                  }`}
                >
                  {category.shortLabel}{' '}
                  <span className="ml-1 opacity-70 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAllInColor((prev) => !prev)}
            aria-pressed={showAllInColor}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2 text-[10px] font-medium uppercase tracking-[0.08em] transition-colors duration-200 sm:text-[11px] ${
              showAllInColor
                ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010]'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            {showAllInColor ? 'SHOW IN B&W' : 'REVEAL ALL COLOR'}
          </button>
        </div>

        {/* Separate Category Sections */}
        <div className="mt-12 space-y-16 sm:mt-16 sm:space-y-24">
          <AnimatePresence mode="popLayout">
            {visibleCategories.map((category) => {
              const items = projects.filter((item) => item.category === category.id);
              return (
                <motion.section
                  key={category.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  aria-labelledby={`cat-heading-${category.id}`}
                  className="scroll-mt-24"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#D5D5D5] pb-5 sm:flex-row sm:items-end">
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#777777] tabular-nums">
                          {category.number}
                        </span>
                        <h3
                          id={`cat-heading-${category.id}`}
                          className="font-[var(--font-display)] text-2xl font-semibold uppercase tracking-[-0.02em] text-[#101010] sm:text-3xl"
                        >
                          {category.label}
                        </h3>
                      </div>
                      <p className="mt-1.5 max-w-[560px] text-xs leading-[1.6] text-[#555555] sm:text-[13px]">
                        {category.description}
                      </p>
                    </div>

                    <span className="shrink-0 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.1em] text-[#777777] tabular-nums">
                      {items.length} {items.length === 1 ? 'PROJECT' : 'PROJECTS'}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="mt-8 text-sm text-[#777777]">
                      No projects in this category yet. Use Manage Projects to add one.
                    </p>
                  ) : (
                    <div className="mt-7 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                      {items.map((project, index) => (
                        <GalleryTile
                          key={project.id}
                          project={project}
                          index={index}
                          forceColor={showAllInColor}
                          onSelect={onSelectProject}
                        />
                      ))}
                    </div>
                  )}
                </motion.section>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

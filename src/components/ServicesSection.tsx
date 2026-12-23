import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ServiceItemData } from '../data/portfolioData';
import { GradientHeading } from './GradientHeading';

interface ServiceItemProps {
  service: ServiceItemData;
  isActive: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onInquire: (serviceTitle: string) => void;
}

export function ServiceItem({
  service,
  isActive,
  isExpanded,
  onToggle,
  onInquire,
}: ServiceItemProps) {
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={`service-panel-${service.id}`}
        className="group flex w-full items-stretch text-left focus-visible:outline-offset-4"
      >
        {/* Left Numeral Circle */}
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border font-[var(--font-display)] text-lg font-normal tabular-nums transition-colors duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-16 sm:w-16 sm:text-xl md:h-[76px] md:w-[76px] md:text-2xl ${
            isActive
              ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
              : 'border-[#D5D5D5] bg-white text-[#101010] group-hover:border-[#0B0B0B] group-hover:bg-[#0B0B0B] group-hover:text-white'
          }`}
        >
          {service.number}
        </span>

        {/* Center Pill Bar */}
        <span
          className={`flex min-w-0 flex-1 items-center justify-center rounded-full border px-4 text-center font-[var(--font-display)] text-sm font-normal uppercase tracking-[0.04em] transition-colors duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-8 sm:text-lg md:text-[22px] ${
            isActive
              ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
              : 'border-[#D5D5D5] bg-white text-[#101010] group-hover:border-[#0B0B0B] group-hover:bg-[#0B0B0B] group-hover:text-white'
          }`}
        >
          <span className="truncate">{service.title}</span>
        </span>

        {/* Right Arrow Circle */}
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border transition-colors duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-16 sm:w-16 md:h-[76px] md:w-[76px] ${
            isActive
              ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
              : 'border-[#D5D5D5] bg-white text-[#101010] group-hover:border-[#0B0B0B] group-hover:bg-[#0B0B0B] group-hover:text-white'
          }`}
        >
          {isActive || isExpanded ? (
            <ArrowRight
              className={`h-5 w-5 transition-transform duration-200 md:h-6 md:w-6 ${
                isExpanded ? 'rotate-90' : 'group-hover:translate-x-0.5'
              }`}
              strokeWidth={1.35}
              aria-hidden="true"
            />
          ) : (
            <ArrowDown
              className="h-5 w-5 transition-transform duration-200 group-hover:translate-y-0.5 md:h-6 md:w-6"
              strokeWidth={1.35}
              aria-hidden="true"
            />
          )}
        </span>
      </button>

      {/* Expandable Service Details */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            id={`service-panel-${service.id}`}
            key="details"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mx-auto my-2 grid max-w-[920px] grid-cols-1 gap-6 rounded-[28px] border border-[#D5D5D5] bg-[#F5F5F5] px-6 py-6 sm:px-9 sm:py-8 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-7">
                <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#777777]">
                  Overview
                </p>
                <p className="mt-2 text-sm leading-[1.65] text-[#101010]">
                  {service.summary}
                </p>
                <p className="mt-4 text-[11px] uppercase tracking-[0.07em] text-[#555555]">
                  Ideal for: <span className="text-[#101010]">{service.idealFor}</span>
                </p>
              </div>

              <div className="flex flex-col justify-between gap-5 border-t border-[#D5D5D5] pt-5 md:col-span-5 md:border-t-0 md:border-l md:pt-0 md:pl-8">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#777777]">
                      Deliverables
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#101010] tabular-nums">
                      {service.timeline}
                    </span>
                  </div>
                  <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-xs text-[#101010]">
                    {service.deliverables.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-[#101010]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onInquire(service.title)}
                  className="inline-flex w-fit items-center gap-2 rounded-full bg-[#0B0B0B] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                >
                  Start a Project
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ServicesSectionProps {
  services: ServiceItemData[];
  activeServiceId: string;
  expandedServiceId: string | null;
  onSelectService: (id: string) => void;
  onInquireService: (serviceTitle: string) => void;
}

export function ServicesSection({
  services,
  activeServiceId,
  expandedServiceId,
  onSelectService,
  onInquireService,
}: ServicesSectionProps) {
  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="bg-white py-16 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8 lg:px-12">
        {/* Centered Headline + Description */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <GradientHeading
            id="services-heading"
            lines={['THE SERVICES WE', 'PROVIDE']}
            viewBox="0 0 920 198"
            fontSize={82}
            fontWeight={500}
            letterSpacing="-0.02em"
            lineHeight={1.08}
            baselineY={80}
            variant="section"
          />
          <p className="mx-auto mt-5 max-w-[540px] text-[11px] font-medium uppercase leading-[1.65] tracking-[0.05em] text-[#555555] sm:text-xs">
            Creating visually appealing and functional digital experiences
            tailored to client needs and business goals.
          </p>
        </motion.div>

        {/* Five Pill-Shaped Horizontal Service Rows */}
        <div className="mt-12 space-y-2 sm:mt-16 sm:space-y-1.5">
          {services.map((service) => (
            <ServiceItem
              key={service.id}
              service={service}
              isActive={activeServiceId === service.id}
              isExpanded={expandedServiceId === service.id}
              onToggle={() => onSelectService(service.id)}
              onInquire={onInquireService}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { SocialLinkItem } from '../data/portfolioData';

export function SocialGlyph({ id }: { id: SocialLinkItem['id'] }) {
  switch (id) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
          <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V10H7.6v3h2.7v8h3.2Z" />
        </svg>
      );
    case 'dribbble':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M5.2 9.4c4.3-.1 8.5-.9 11.7-3.4" />
          <path d="M18.9 13.7c-4.5-.8-8.2.5-11.2 5.4" />
          <path d="M9.1 3.5c3.4 4.1 5.6 8.8 6.8 17" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'behance':
      return (
        <span className="font-[var(--font-display)] text-[10px] font-bold leading-none tracking-[-0.04em]" aria-hidden="true">
          Bē
        </span>
      );
    case 'linkedin':
      return (
        <span className="font-[var(--font-display)] text-[10px] font-bold leading-none tracking-[-0.02em]" aria-hidden="true">
          in
        </span>
      );
    case 'figma':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M9 3h3v6H9a3 3 0 0 1 0-6Z" />
          <path d="M12 3h3a3 3 0 0 1 0 6h-3V3Z" />
          <path d="M12 9h3a3 3 0 0 1 0 6h-3V9Z" />
          <path d="M9 9h3v6H9a3 3 0 0 1 0-6Z" />
          <path d="M9 15h3v3a3 3 0 1 1-3-3Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
  }
}

type ArrowDirection = 'up-right' | 'down-right' | 'down' | 'right';

interface CircleArrowButtonProps {
  direction?: ArrowDirection;
  onClick?: () => void;
  ariaLabel: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'outlined' | 'inverted';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CircleArrowButtonProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-12 w-12 md:h-14 md:w-14',
  lg: 'h-14 w-14 md:h-[68px] md:w-[68px]',
};

export function CircleArrowButton({
  direction = 'up-right',
  onClick,
  ariaLabel,
  size = 'md',
  variant = 'outlined',
  className = '',
}: CircleArrowButtonProps) {
  const Icon =
    direction === 'down-right'
      ? ArrowDownRight
      : direction === 'down'
      ? ArrowDown
      : direction === 'right'
      ? ArrowRight
      : ArrowUpRight;

  const hoverTransform =
    direction === 'down-right'
      ? 'group-hover:translate-x-0.5 group-hover:translate-y-0.5'
      : direction === 'down'
      ? 'group-hover:translate-y-0.5'
      : direction === 'right'
      ? 'group-hover:translate-x-0.5'
      : 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5';

  const variantClasses =
    variant === 'inverted'
      ? 'border-white bg-[#0B0B0B] text-white hover:bg-white hover:text-[#0B0B0B]'
      : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010] hover:bg-[#101010] hover:text-white';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`group inline-flex shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${SIZE_CLASSES[size]} ${variantClasses} ${className}`}
    >
      <Icon
        className={`h-5 w-5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${hoverTransform}`}
        strokeWidth={1.4}
        aria-hidden="true"
      />
    </button>
  );
}

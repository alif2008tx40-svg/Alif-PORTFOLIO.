import { useId } from 'react';

interface GradientHeadingProps {
  lines: string[];
  as?: 'h1' | 'h2';
  id?: string;
  viewBox: string;
  fontSize: number;
  fontWeight?: number;
  letterSpacing?: string;
  align?: 'center' | 'left';
  lineHeight?: number;
  baselineY?: number;
  variant?: 'hero' | 'section' | 'about' | 'footer';
  className?: string;
}

const GRADIENT_STOPS: Record<
  NonNullable<GradientHeadingProps['variant']>,
  Array<{ offset: string; color: string }>
> = {
  hero: [
    { offset: '0%', color: '#8C8C8C' },
    { offset: '18%', color: '#1A1A1A' },
    { offset: '50%', color: '#101010' },
    { offset: '82%', color: '#222222' },
    { offset: '100%', color: '#8E8E8E' },
  ],
  section: [
    { offset: '0%', color: '#9A9A9A' },
    { offset: '22%', color: '#101010' },
    { offset: '78%', color: '#101010' },
    { offset: '100%', color: '#9A9A9A' },
  ],
  about: [
    { offset: '0%', color: '#9A9A9A' },
    { offset: '42%', color: '#101010' },
    { offset: '100%', color: '#8A8A8A' },
  ],
  footer: [
    { offset: '0%', color: '#6E6E6E' },
    { offset: '22%', color: '#EFEFEF' },
    { offset: '50%', color: '#FFFFFF' },
    { offset: '78%', color: '#ECECEC' },
    { offset: '100%', color: '#707070' },
  ],
};

/**
 * Renders crisp horizontal grayscale gradient display typography via SVG <text>
 * rather than CSS background-clip: text, preventing solid-box compositing bugs
 * across browsers while keeping semantic accessible headings for screen readers.
 */
export function GradientHeading({
  lines,
  as = 'h2',
  id,
  viewBox,
  fontSize,
  fontWeight = 500,
  letterSpacing = '-0.025em',
  align = 'center',
  lineHeight = 0.94,
  baselineY,
  variant = 'section',
  className = '',
}: GradientHeadingProps) {
  const uid = useId().replace(/:/g, '');
  const gradientId = `grad-heading-${uid}`;
  const [, , vbWidth] = viewBox.split(' ').map(Number);
  const anchor = align === 'left' ? 'start' : 'middle';
  const x = align === 'left' ? 0 : vbWidth / 2;
  const firstY = baselineY ?? Math.round(fontSize * 0.88);
  const stops = GRADIENT_STOPS[variant];
  const Tag = as;

  return (
    <Tag id={id} className={`block select-none ${className}`}>
      <span className="sr-only">{lines.join(' ')}</span>
      <svg
        viewBox={viewBox}
        preserveAspectRatio={align === 'left' ? 'xMinYMid meet' : 'xMidYMid meet'}
        aria-hidden="true"
        className="block h-auto w-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            {stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
        {lines.map((line, index) => (
          <text
            key={line}
            x={x}
            y={Math.round(firstY + index * fontSize * lineHeight)}
            textAnchor={anchor}
            fill={`url(#${gradientId})`}
            style={{
              fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
              fontSize: `${fontSize}px`,
              fontWeight,
              letterSpacing,
              textTransform: 'uppercase',
            }}
          >
            {line}
          </text>
        ))}
      </svg>
    </Tag>
  );
}

export type PortfolioCategoryId =
  | 'ALL'
  | 'GRAPHIC_DESIGN'
  | 'FOOD_RESTAURANT'
  | 'SPORTS_DESIGN'
  | 'RACING_MOTORSPORT'
  | 'FASHION_APPAREL'
  | 'SOCIAL_MEDIA'
  | 'BRANDING_LOGO'
  | 'OTHER_CREATIVE';

export type SpecificCategoryId = Exclude<PortfolioCategoryId, 'ALL'>;

export interface CategoryMeta {
  id: SpecificCategoryId;
  number: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

export interface ProjectRecord {
  id: string;
  number: string;
  title: string;
  category: SpecificCategoryId;
  description: string;
  year: string;
  image: string;
  imageAlt: string;
  externalUrl?: string;
  featured: boolean;
  isHero?: boolean;
  status?: 'published' | 'draft';
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/api/uploads/')) {
    return !trimmed.includes('..');
  }
  return isSafeHttpUrl(trimmed);
}

export interface ServiceItemData {
  id: string;
  number: string;
  title: string;
  summary: string;
  deliverables: string[];
  timeline: string;
  idealFor: string;
}

export interface SocialLinkItem {
  id: 'facebook' | 'instagram' | 'dribbble' | 'behance' | 'linkedin' | 'figma' | 'community';
  label: string;
  href: string;
}

export interface PortfolioConfig {
  brandName: string;
  designerName: string;
  profession: string;
  establishedYear: string;
  email: string;
  facebookUrl: string;
  instagramUrl: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroIntro: string;
  aboutIntro: string;
  creditName: string;
  stats: StatItem[];
}

export const DEFAULT_PORTFOLIO_CONFIG: PortfolioConfig = {
  brandName: 'ALIF.',
  designerName: 'Alif',
  profession: 'Graphic Designer',
  establishedYear: '2023',
  email: 'alif2008tx40@gmail.com',
  facebookUrl: 'https://www.facebook.com/task141soldier',
  instagramUrl: 'https://www.instagram.com/airforce_fighterx/',
  heroHeadlineLine1: 'CREATIVE DESIGNS.',
  heroHeadlineLine2: 'POWERFUL IMPRESSIONS.',
  heroIntro:
    'I am Alif, a graphic designer crafting bold posters, brand visuals, and high-impact digital artwork that command attention.',
  aboutIntro:
    'I combine sharp typography, photo manipulation, and balanced visual composition to transform brand ideas into memorable artwork. Every project is built to communicate clearly and stand out across print and digital platforms.',
  creditName: 'ALIF (MD ALIF HOSSAN)',
  stats: [
    { id: 'projects', value: '50+', label: 'SUCCESSFUL PROJECTS' },
    { id: 'clients', value: '30+', label: 'HAPPY CLIENTS' },
    { id: 'experience', value: '03+', label: 'YEARS EXPERIENCE' },
  ],
};

export const HERO_SKILLS: string[] = [
  'GRAPHIC DESIGN',
  'SPORTS & MOTORSPORT',
  'FOOD & COMMERCIAL ADS',
  'FASHION & SOCIAL MEDIA',
  'BRANDING & LOGO DESIGN',
];

export const PORTFOLIO_CATEGORIES: CategoryMeta[] = [
  {
    id: 'GRAPHIC_DESIGN',
    number: '01',
    label: 'Graphic Design',
    shortLabel: 'Graphic',
    description: 'Editorial layouts, grid-based design cards, and bold typographic artwork.',
  },
  {
    id: 'FOOD_RESTAURANT',
    number: '02',
    label: 'Food & Restaurant Design',
    shortLabel: 'Food & Dining',
    description: 'Restaurant menus, promotional food flyers, and vibrant beverage campaigns.',
  },
  {
    id: 'SPORTS_DESIGN',
    number: '03',
    label: 'Sports Design',
    shortLabel: 'Sports',
    description: 'Athletes, game-day posters, and championship tribute compositions.',
  },
  {
    id: 'RACING_MOTORSPORT',
    number: '04',
    label: 'Racing & Motorsport',
    shortLabel: 'Motorsport',
    description: 'Formula 1 drivers, team liveries, race cars, and track visuals.',
  },
  {
    id: 'FASHION_APPAREL',
    number: '05',
    label: 'Fashion & Apparel Design',
    shortLabel: 'Fashion',
    description: 'Styling portraits, apparel editorials, and event fashion posters.',
  },
  {
    id: 'SOCIAL_MEDIA',
    number: '06',
    label: 'Social Media Design',
    shortLabel: 'Social Media',
    description: 'Scroll-stopping Instagram promos, live banners, and awareness posts.',
  },
  {
    id: 'BRANDING_LOGO',
    number: '07',
    label: 'Branding & Logo Design',
    shortLabel: 'Branding',
    description: 'Product campaign identities, wearable ad series, and cohesive visual systems.',
  },
  {
    id: 'OTHER_CREATIVE',
    number: '08',
    label: 'Other Creative Projects',
    shortLabel: 'Creative',
    description: 'Cinema posters, double exposures, character art, and photo manipulations.',
  },
];

export function getCategoryMeta(id: SpecificCategoryId): CategoryMeta {
  return (
    PORTFOLIO_CATEGORIES.find((category) => category.id === id) ??
    PORTFOLIO_CATEGORIES[PORTFOLIO_CATEGORIES.length - 1]
  );
}

/**
 * All 21 unique user-uploaded artworks, individually analyzed and mapped
 * to their single most relevant category with zero duplicates.
 */
export const DEFAULT_PROJECTS: ProjectRecord[] = [
  // 01. Graphic Design (3)
  {
    id: 'leader-rapid-runner-ui',
    number: '01',
    title: 'LEADER. — Rapid Runner Pro UI',
    category: 'GRAPHIC_DESIGN',
    description:
      'High-contrast cycling product landing page concept pairing split-column photography, bold display typography, and warm amber callouts.',
    year: '2026',
    image: '/assets/aistudio/ui_681c7325.jpg',
    imageAlt: 'LEADER Rapid Runner Pro cycling web UI design by Alif',
    featured: true,
    status: 'published',
  },
  {
    id: 'jr-designer-card',
    number: '02',
    title: 'Mark Williams — Jr. Designer',
    category: 'GRAPHIC_DESIGN',
    description:
      'Swiss-grid creative agency profile layout combining outline display typography, geometric accents, and clean contact hierarchy.',
    year: '2026',
    image: '/assets/aistudio/Jr._Designer_904af673.jpg',
    imageAlt: 'Mark Williams Jr. Designer Swiss grid poster design',
    featured: false,
    status: 'published',
  },
  {
    id: 'start-learning-design',
    number: '03',
    title: 'Start Learning Design',
    category: 'GRAPHIC_DESIGN',
    description:
      'Duotone editorial poster built to promote graphic design education through contrasting serif, script, and bold sans typography.',
    year: '2026',
    image: '/assets/aistudio/model_abe75b19.jpg',
    imageAlt: 'Start Learning Today editorial graphic design poster',
    featured: false,
    status: 'published',
  },

  // 02. Food & Restaurant Design (2)
  {
    id: 'rustic-lounge-menu',
    number: '03',
    title: 'Rustic Lounge — Menu Promo',
    category: 'FOOD_RESTAURANT',
    description:
      'High-energy restaurant campaign showcasing grilled platters, combo meals, drinks, and clear pricing callouts for social engagement.',
    year: '2026',
    image: '/assets/aistudio/prooo_2_bb09f647.jpg',
    imageAlt: 'Rustic Lounge restaurant menu dishes and drinks promotional poster',
    featured: true,
  },
  {
    id: 'mango-energy-drink',
    number: '04',
    title: 'Mango Energy Drink',
    category: 'FOOD_RESTAURANT',
    description:
      'Commercial beverage advertisement featuring crisp condensation highlights, floating mango leaves, and layered translucent type.',
    year: '2026',
    image: '/assets/aistudio/Mango_2_5d630182.jpg',
    imageAlt: 'Mango energy drink commercial beverage poster with fresh leaves',
    featured: true,
  },

  // 03. Sports Design (2)
  {
    id: 'lebron-james-mvp',
    number: '05',
    title: 'LeBron James — Finals MVP',
    category: 'SPORTS_DESIGN',
    description:
      'Western Conference Finals basketball tribute pairing a stark monochrome close-up with gold Lakers action imagery and clean type.',
    year: '2026',
    image: '/assets/aistudio/LEBRON_JAMES_MVp_728c9e3a.jpg',
    imageAlt: 'LeBron James Lakers Western Conference Finals MVP basketball poster',
    featured: false,
  },
  {
    id: 'lebron-james-gameday',
    number: '06',
    title: 'LeBron James — Game Day',
    category: 'SPORTS_DESIGN',
    description:
      'Gritty crimson-and-black torn-paper game-day poster designed to hype match-ups with strong typographic contrast.',
    year: '2026',
    image: '/assets/aistudio/Lebron_James_befcfd19.jpg',
    imageAlt: 'LeBron James Lakers red and black game day basketball poster',
    featured: false,
  },

  // 04. Racing & Motorsport (3)
  {
    id: 'charles-leclerc-ferrari',
    number: '07',
    title: 'Charles Leclerc — Ferrari',
    category: 'RACING_MOTORSPORT',
    description:
      'Formula 1 editorial poster framing Charles Leclerc in a crisp crimson vertical band over weathered stone with signature script.',
    year: '2026',
    image: '/assets/aistudio/Charles_Leclerc_6197f6b4.jpg',
    imageAlt: 'Charles Leclerc Scuderia Ferrari Formula 1 driver poster',
    featured: true,
  },
  {
    id: 'lando-norris-mclaren',
    number: '08',
    title: 'Lando Norris — McLaren #4',
    category: 'RACING_MOTORSPORT',
    description:
      'Dynamic multi-layer Formula 1 composite uniting driver celebration, McLaren race car, warm rim lighting, and crisp numbering.',
    year: '2026',
    image: '/assets/aistudio/Lando_d3f66269.jpg',
    imageAlt: 'Lando Norris McLaren Formula 1 driver and race car poster',
    featured: true,
  },
  {
    id: 'leclerc-crimson-study',
    number: '09',
    title: 'Leclerc — Crimson Study',
    category: 'RACING_MOTORSPORT',
    description:
      'Minimal red grain-textured Formula 1 profile poster contrasted with a clean frosted glass title panel and calligraphic signature.',
    year: '2026',
    image: '/assets/aistudio/Leclerc_bf62cb55.jpg',
    imageAlt: 'Charles Leclerc red grain textured Formula 1 editorial poster',
    featured: false,
  },

  // 05. Fashion & Apparel Design (2)
  {
    id: 'your-emotion-drag',
    number: '10',
    title: 'Your Emotion — DRAG',
    category: 'FASHION_APPAREL',
    description:
      'Warm editorial fashion composition pairing textured saffron drapery with vertical image-clipped display lettering.',
    year: '2026',
    image: '/assets/aistudio/faction_925e2e38.jpg',
    imageAlt: 'Editorial fashion portrait poster with orange fabric and DRAG typography',
    featured: false,
  },
  {
    id: 'dark-events-fashion',
    number: '11',
    title: 'Dark Events 2026',
    category: 'FASHION_APPAREL',
    description:
      'Minimal monochrome fashion portrait set against a bold amber focal circle for modern apparel and event promotion.',
    year: '2026',
    image: '/assets/aistudio/unsplash2_61f2c9c5.jpg',
    imageAlt: 'Dark Events 2026 monochrome fashion styling poster',
    featured: false,
  },

  // 06. Social Media Design (2)
  {
    id: 'health-is-wealth',
    number: '12',
    title: 'Health Is Wealth',
    category: 'SOCIAL_MEDIA',
    description:
      'Healthcare awareness social post layering a frosted callout card over strong editorial typography and clean clinical imagery.',
    year: '2026',
    image: '/assets/aistudio/Social_media_poster_DR_9aac515f.jpg',
    imageAlt: 'Health Is Wealth medical doctor social media poster',
    featured: false,
  },
  {
    id: 'build-your-career',
    number: '13',
    title: 'Build Your Career — Live',
    category: 'SOCIAL_MEDIA',
    description:
      'Vibrant green Instagram Live promotional poster using an eye-framing icon motif and vertical kinetic typography.',
    year: '2026',
    image: '/assets/aistudio/Lost_my_mind._069f70ce.jpg',
    imageAlt: 'Build Your Career live on Instagram green social poster',
    featured: false,
  },

  // 07. Branding & Logo Design (2)
  {
    id: 'smartwatch-espresso',
    number: '14',
    title: 'Smartwatch — Espresso Edition',
    category: 'BRANDING_LOGO',
    description:
      'Curved geometric product identity visual showcasing smartwatch features, warm espresso branding palette, and offer callout.',
    year: '2026',
    image: '/assets/aistudio/Wach_b0be2169.jpg',
    imageAlt: 'Smartwatch espresso brown commercial brand advertisement',
    featured: false,
  },
  {
    id: 'smartwatch-rose',
    number: '15',
    title: 'Smartwatch — Rose Edition',
    category: 'BRANDING_LOGO',
    description:
      'Cohesive dusty-rose colorway extension demonstrating consistent brand systems across seasonal wearable promotions.',
    year: '2026',
    image: '/assets/aistudio/Wach3_5c97dcb9.jpg',
    imageAlt: 'Smartwatch rose mauve commercial brand advertisement',
    featured: false,
  },

  // 08. Other Creative Projects (5 — Captain Price serves as Hero artwork)
  {
    id: 'captain-price-hero',
    number: '16',
    title: 'Captain Price — Legacy',
    category: 'OTHER_CREATIVE',
    description:
      'Split-tone tactical character poster pairing textured concrete, chartreuse contrast blocks, and gritty stencil typography.',
    year: '2026',
    image: '/assets/aistudio/CAPTAIN_PRICE_2_80982002.jpg',
    imageAlt: 'Captain Price split-tone poster design by Alif',
    featured: false,
    isHero: true,
  },
  {
    id: 'the-last-mission',
    number: '17',
    title: 'The Last Mission',
    category: 'OTHER_CREATIVE',
    description:
      'Double-exposure theatrical film poster blending a tactical helmet silhouette with a golden urban sunrise.',
    year: '2026',
    image: '/assets/aistudio/The_last_mission_movie_poster_3f505645.jpg',
    imageAlt: 'The Last Mission double-exposure tactical movie poster',
    featured: false,
  },
  {
    id: 'beyond-the-silence',
    number: '18',
    title: 'Beyond The Silence',
    category: 'OTHER_CREATIVE',
    description:
      'Atmospheric movie poster fusing monochrome portraiture, city rain reflection, and dramatic crimson mist.',
    year: '2026',
    image: '/assets/aistudio/movie_fef397a4.jpg',
    imageAlt: 'Beyond The Silence double-exposure theatrical movie poster',
    featured: false,
  },
  {
    id: 'tom-holland-editorial',
    number: '19',
    title: 'Tom Holland — Editorial',
    category: 'OTHER_CREATIVE',
    description:
      'Concrete-textured cinema portrait poster accented by a vibrant violet column and custom calligraphic signature.',
    year: '2026',
    image: '/assets/aistudio/tome_79a9dd3b.jpg',
    imageAlt: 'Tom Holland editorial character poster with violet stripe',
    featured: false,
  },
  {
    id: 'forever-family',
    number: '20',
    title: 'Forever Family',
    category: 'OTHER_CREATIVE',
    description:
      'Warm outdoor father-and-son photo manipulation layered with subtle depth lighting and textured editorial typography.',
    year: '2026',
    image: '/assets/aistudio/Family_af0a944a.jpg',
    imageAlt: 'Forever Family warm outdoor father and son portrait edit',
    featured: false,
  },
];

export const SERVICES: ServiceItemData[] = [
  {
    id: 'graphic-poster-design',
    number: '1',
    title: 'GRAPHIC & POSTER DESIGN',
    summary:
      'High-impact sports, motorsport, cinema, and editorial posters engineered with sharp visual hierarchy, rich textures, and unforgettable focal composition.',
    deliverables: ['Print-Ready Masters', 'Social Sizes', 'Custom Typography', 'Color Grading'],
    timeline: '2–5 Days',
    idealFor: 'Creators, athletes, teams, and event organizers',
  },
  {
    id: 'food-commercial-design',
    number: '2',
    title: 'FOOD & COMMERCIAL ADS',
    summary:
      'Mouthwatering restaurant menus, promotional flyers, and product campaigns that turn dishes, beverages, and wearables into crisp sales-ready creatives.',
    deliverables: ['Menu & Flyer Art', 'Product Retouching', 'Price Callouts', 'Multi-Variant Pack'],
    timeline: '2–6 Days',
    idealFor: 'Restaurants, cafés, beverages, and e-commerce brands',
  },
  {
    id: 'social-media-design',
    number: '3',
    title: 'SOCIAL MEDIA DESIGN',
    summary:
      'Scroll-stopping Instagram posts, Facebook banners, and live-event announcements designed for clear legibility and strong feed consistency.',
    deliverables: ['Campaign Post Sets', 'Story Formats', 'Consistent Templates', 'Source Files'],
    timeline: '1–2 Weeks',
    idealFor: 'Businesses, coaches, influencers, and agencies',
  },
  {
    id: 'photo-manipulation',
    number: '4',
    title: 'PHOTO MANIPULATION',
    summary:
      'Seamless double-exposure movie posters, dramatic athlete composites, and realistic retouching crafted in Photoshop with studio precision.',
    deliverables: ['Multi-Layer Composites', 'Lighting & Shadows', 'Double Exposures', 'High-Res PSD'],
    timeline: '3–7 Days',
    idealFor: 'Films, music covers, key visuals, and portraits',
  },
  {
    id: 'branding-logo-design',
    number: '5',
    title: 'BRANDING & LOGO DESIGN',
    summary:
      'Distinctive visual identities spanning logos, color systems, typography pairings, and campaign templates built for lasting recognition.',
    deliverables: ['Logo Concepts', 'Typography & Palette', 'Social Kit', 'Brand Guidelines'],
    timeline: '1–3 Weeks',
    idealFor: 'Startups, local brands, and personal portfolios',
  },
];

export const HEADER_SOCIALS: SocialLinkItem[] = [
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/task141soldier' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/airforce_fighterx/' },
  { id: 'behance', label: 'Behance', href: 'https://www.behance.net/' },
  { id: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com/' },
];

export const FOOTER_SOCIALS_TOP: SocialLinkItem[] = [
  { id: 'facebook', label: 'FACEBOOK', href: 'https://www.facebook.com/task141soldier' },
  { id: 'instagram', label: 'INSTAGRAM', href: 'https://www.instagram.com/airforce_fighterx/' },
  { id: 'behance', label: 'BEHANCE', href: 'https://www.behance.net/' },
];

export const FOOTER_SOCIALS_BOTTOM: SocialLinkItem[] = [
  { id: 'dribbble', label: 'DRIBBBLE', href: 'https://dribbble.com/' },
  { id: 'linkedin', label: 'LINKEDIN', href: 'https://www.linkedin.com/' },
  { id: 'community', label: 'CREATIVE COMMUNITY', href: 'https://www.figma.com/community' },
];

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  DEFAULT_PORTFOLIO_CONFIG,
  DEFAULT_PROJECTS,
  PORTFOLIO_CATEGORIES,
  SERVICES,
  type PortfolioCategoryId,
  type PortfolioConfig,
  type ProjectRecord,
} from './data/portfolioData';
import {
  fetchAdminPortfolio,
  fetchPublicPortfolio,
  logoutAdmin,
} from './lib/api';
import { Header, type NavSectionId } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { FeaturedSection } from './components/FeaturedSection';
import { PosterGallery } from './components/PosterGallery';
import { ServicesSection } from './components/ServicesSection';
import { ContactFooter } from './components/ContactFooter';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';
import {
  ArtworkLightbox,
  ContactModal,
} from './components/Modals';

export default function App() {
  const [config, setConfig] = useState<PortfolioConfig>(DEFAULT_PORTFOLIO_CONFIG);
  const [projects, setProjects] = useState<ProjectRecord[]>(DEFAULT_PROJECTS);
  const [adminProjects, setAdminProjects] = useState<ProjectRecord[]>(DEFAULT_PROJECTS);
  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const [activeCategory, setActiveCategory] = useState<PortfolioCategoryId>('ALL');
  const [selectedArtwork, setSelectedArtwork] = useState<ProjectRecord | null>(null);
  const [activeServiceId, setActiveServiceId] = useState<string>('social-media-design');
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactSubject, setContactSubject] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  // Private Admin auth state kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [ownerEmail, setOwnerEmail] = useState<string>(DEFAULT_PORTFOLIO_CONFIG.email);
  const [envOverride, setEnvOverride] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  // Load live published portfolio from the server
  useEffect(() => {
    let active = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!active) return;
        setConfig(data.config);
        setProjects(data.projects);
      })
      .catch(() => {
        // Fallback to bundled defaults if server is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Support opening Owner Login directly via #admin hash link
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin') {
        if (adminToken) setAdminOpen(true);
        else setLoginOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [adminToken]);

  const handleOpenAdminEntry = useCallback(async () => {
    if (!adminToken) {
      setLoginOpen(true);
      return;
    }
    try {
      const data = await fetchAdminPortfolio(adminToken);
      setAdminProjects(data.projects);
      setConfig(data.config);
      setAdminOpen(true);
    } catch {
      setAdminToken(null);
      setAdminOpen(false);
      setLoginOpen(true);
    }
  }, [adminToken]);

  const handleAuthenticated = useCallback(
    async (token: string, email: string, isEnvOverride: boolean) => {
      setAdminToken(token);
      setOwnerEmail(email);
      setEnvOverride(isEnvOverride);
      setLoginOpen(false);
      try {
        const data = await fetchAdminPortfolio(token);
        setAdminProjects(data.projects);
        setConfig(data.config);
        setProjects(data.projects.filter((p) => p.status !== 'draft'));
      } catch {
        setAdminProjects(projects);
      }
      setAdminOpen(true);
    },
    [projects]
  );

  const handleLogout = useCallback(async () => {
    const currentToken = adminToken;
    setAdminToken(null);
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (currentToken) {
      try {
        await logoutAdmin(currentToken);
      } catch {
        // Ignore network error on sign-out
      }
    }
  }, [adminToken]);

  const handleAuthExpired = useCallback(() => {
    setAdminToken(null);
    setAdminOpen(false);
    setLoginOpen(true);
  }, []);

  const handleSyncAll = useCallback((nextAllProjects: ProjectRecord[], nextConfig?: PortfolioConfig) => {
    setAdminProjects(nextAllProjects);
    const livePublished = nextAllProjects.filter((p) => p.status !== 'draft');
    setProjects(livePublished);
    if (nextConfig) setConfig(nextConfig);
    setSelectedArtwork((curr) =>
      curr ? livePublished.find((p) => p.id === curr.id) ?? null : null
    );
  }, []);

  const heroProject = useMemo(
    () => projects.find((project) => project.isHero) ?? projects[0],
    [projects]
  );

  const featuredProjects = useMemo(
    () => projects.filter((project) => project.featured),
    [projects]
  );

  // Active section scrollspy
  useEffect(() => {
    const ids: NavSectionId[] = ['home', 'about', 'featured', 'projects', 'services'];

    const onScrollTopGuard = () => {
      if (window.scrollY < 160) {
        setActiveSection('home');
      }
    };
    window.addEventListener('scroll', onScrollTopGuard, { passive: true });
    onScrollTopGuard();

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 160) {
          setActiveSection('home');
          return;
        }
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as NavSectionId);
        }
      },
      {
        rootMargin: '-26% 0px -45% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScrollTopGuard);
      observer.disconnect();
    };
  }, []);

  const scrollToSection = useCallback((id: NavSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSharePortfolio = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.replace(/#admin$/, ''));
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const handleSelectDiscipline = useCallback(
    (skill: string) => {
      if (skill.includes('SPORTS')) setActiveCategory('SPORTS_DESIGN');
      else if (skill.includes('FOOD')) setActiveCategory('FOOD_RESTAURANT');
      else if (skill.includes('FASHION')) setActiveCategory('FASHION_APPAREL');
      else if (skill.includes('BRANDING')) setActiveCategory('BRANDING_LOGO');
      else setActiveCategory('GRAPHIC_DESIGN');
      scrollToSection('projects');
    },
    [scrollToSection]
  );

  const handleSelectService = useCallback((id: string) => {
    setActiveServiceId(id);
    setExpandedServiceId((current) => (current === id ? null : id));
  }, []);

  const openContactWithSubject = useCallback((subject = '') => {
    setSelectedArtwork(null);
    setContactSubject(subject);
    setContactOpen(true);
  }, []);

  const handleNavigateArtwork = useCallback(
    (direction: -1 | 1) => {
      setSelectedArtwork((current) => {
        if (!current || projects.length === 0) return null;
        const idx = projects.findIndex((item) => item.id === current.id);
        const nextIdx = (idx + direction + projects.length) % projects.length;
        return projects[nextIdx];
      });
    },
    [projects]
  );

  const currentArtworkIndex = selectedArtwork
    ? Math.max(0, projects.findIndex((item) => item.id === selectedArtwork.id))
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-[#101010]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-[#0B0B0B] focus:px-5 focus:py-2.5 focus:text-xs focus:font-medium focus:uppercase focus:tracking-[0.08em] focus:text-white"
        >
          Skip to content
        </a>

        <Header
          brandName={config.brandName}
          facebookUrl={config.facebookUrl}
          instagramUrl={config.instagramUrl}
          email={config.email}
          activeSection={activeSection}
          isAdminAuthenticated={Boolean(adminToken)}
          onNavigate={scrollToSection}
          onOpenContact={() => openContactWithSubject()}
          onOpenAdmin={handleOpenAdminEntry}
          onSharePortfolio={handleSharePortfolio}
          copiedShare={copiedShare}
        />

        <main id="main-content">
          <HeroSection
            designerName={config.designerName}
            profession={config.profession}
            establishedYear={config.establishedYear}
            heroHeadlineLine1={config.heroHeadlineLine1}
            heroHeadlineLine2={config.heroHeadlineLine2}
            heroIntro={config.heroIntro}
            heroImage={heroProject?.image ?? '/assets/aistudio/CAPTAIN_PRICE_2_80982002.jpg'}
            heroImageAlt={heroProject?.imageAlt ?? 'Featured design by Alif'}
            onExplore={() => scrollToSection('projects')}
            onContact={() => openContactWithSubject()}
            onShare={handleSharePortfolio}
            copiedShare={copiedShare}
            onSelectDiscipline={handleSelectDiscipline}
            onSelectArtwork={() => {
              if (heroProject) setSelectedArtwork(heroProject);
            }}
          />

          <AboutSection
            aboutIntro={config.aboutIntro}
            stats={config.stats}
            onScrollToProjects={() => scrollToSection('projects')}
          />

          <FeaturedSection
            projects={featuredProjects}
            onSelectProject={setSelectedArtwork}
            onViewAll={() => {
              setActiveCategory('ALL');
              scrollToSection('projects');
            }}
          />

          <PosterGallery
            categories={PORTFOLIO_CATEGORIES}
            projects={projects}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onSelectProject={setSelectedArtwork}
          />

          <ServicesSection
            services={SERVICES}
            activeServiceId={activeServiceId}
            expandedServiceId={expandedServiceId}
            onSelectService={handleSelectService}
            onInquireService={(title) => openContactWithSubject(title)}
          />
        </main>

        <ContactFooter
          designerName={config.designerName}
          brandName={config.brandName}
          creditName={config.creditName}
          email={config.email}
          facebookUrl={config.facebookUrl}
          instagramUrl={config.instagramUrl}
          isAdminAuthenticated={Boolean(adminToken)}
          onOpenContact={() => openContactWithSubject()}
          onOpenAdmin={handleOpenAdminEntry}
        />

        <ArtworkLightbox
          artwork={selectedArtwork}
          totalCount={projects.length}
          currentIndex={currentArtworkIndex}
          onClose={() => setSelectedArtwork(null)}
          onPrev={() => handleNavigateArtwork(-1)}
          onNext={() => handleNavigateArtwork(1)}
          onInquire={(title) => openContactWithSubject(title)}
        />

        <AdminLoginModal
          isOpen={loginOpen}
          defaultEmail={config.email}
          onClose={() => setLoginOpen(false)}
          onAuthenticated={handleAuthenticated}
        />

        {adminToken && (
          <AdminDashboard
            isOpen={adminOpen}
            token={adminToken}
            ownerEmail={ownerEmail}
            envOverride={envOverride}
            config={config}
            projects={adminProjects}
            onClose={() => setAdminOpen(false)}
            onLogout={handleLogout}
            onSyncAll={handleSyncAll}
            onAuthExpired={handleAuthExpired}
          />
        )}

        <ContactModal
          isOpen={contactOpen}
          designerName={config.designerName}
          email={config.email}
          initialSubject={contactSubject}
          onClose={() => setContactOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

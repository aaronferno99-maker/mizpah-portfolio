import { useEffect, useRef, useState } from 'react';
import { Edit3, Menu, Moon, Sun, X } from 'lucide-react';
import { SECTION_PATHS } from '../site';
import MizpahLogo from './MizpahLogo';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'publications', label: 'Publications' },
  { id: 'projects', label: 'Projects' },
  { id: 'blog', label: 'Blog' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'articles', label: 'Find an article' },
  { id: 'contact', label: 'Contact' },
];

// The client login has no visible button: pressing the logo this many times in a row opens it
const SECRET_PRESSES = 5;
const SECRET_GAP_MS = 1000;

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getEffectiveScheme() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function Navbar({
  activeSection = 'home',
  onNavigateSection,
  onOpenLms,
  onOpenEditor,
  onOpenClientLogin,
}) {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const logoPressesRef = useRef({ count: 0, last: 0 });
  const [isWide, setIsWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = activeSection === 'home';
  const [scrollState, setScrollState] = useState('top');
  const [effectiveScheme, setEffectiveScheme] = useState(() =>
    typeof window !== 'undefined' ? getEffectiveScheme() : 'dark'
  );

  useEffect(() => {
    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
      import('@oddbird/popover-polyfill');
    }
  }, []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const applyScheme = (onHome) => {
      let stored = null;
      try {
        stored = localStorage.getItem('color-scheme');
      } catch {
        // Ignore storage access errors
      }
      if (meta) {
        // The home page is drawn for a dark header, whatever theme the other pages use
        meta.content = !onHome && stored === 'light' ? 'light' : 'dark';
      }
      setEffectiveScheme(getEffectiveScheme());
    };

    const syncScheme = () => applyScheme(isHome);
    syncScheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', syncScheme);
    window.addEventListener('storage', syncScheme);
    return () => {
      media.removeEventListener('change', syncScheme);
      window.removeEventListener('storage', syncScheme);
      applyScheme(false);
    };
  }, [isHome]);

  // On the home page the header leaves while reading down and returns on the way up
  useEffect(() => {
    if (!isHome) return undefined;
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (now < 80) setScrollState('top');
      else if (Math.abs(now - last) > 6) setScrollState(now > last ? 'hidden' : 'shown');
      last = now;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  const handleToggleTheme = () => {
    const current = getEffectiveScheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const meta = document.querySelector('meta[name="color-scheme"]');

    try {
      if (target === 'dark' && getSystemScheme() === 'dark') {
        localStorage.removeItem('color-scheme');
      } else {
        localStorage.setItem('color-scheme', target);
      }
      if (meta) meta.content = target;
    } catch {
      if (meta) meta.content = target;
    }
    setEffectiveScheme(target);
  };

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastWidth = header.clientWidth;
    let currentWide = header.classList.contains('is-wide');
    let rafId = 0;

    const updateLayout = (forceMeasure = false) => {
      const width = header.clientWidth;
      if (!currentWide && !forceMeasure && width <= lastWidth) {
        lastWidth = width;
        return;
      }
      lastWidth = width;

      const wasOpen = !currentWide && menu.matches(':popover-open');
      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menu.removeAttribute('popover');

      const fits = inner.scrollWidth <= inner.clientWidth + 1;
      currentWide = fits;

      if (!fits) {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch {
            // Ignore if already open or unsupported
          }
        }
      }

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
      setIsWide(fits);
    };

    const handleToggle = (event) => {
      setMenuOpen(event.newState === 'open');
    };
    menu.addEventListener('toggle', handleToggle);

    const observer = new ResizeObserver((entries) => {
      const menuChanged = entries.some((entry) => entry.target === menu);
      updateLayout(menuChanged || currentWide);
    });

    observer.observe(header);
    observer.observe(menu);
    updateLayout(true);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      menu.removeEventListener('toggle', handleToggle);
    };
  }, []);

  const handleNavClick = (event, sectionId) => {
    if (event?.ctrlKey || event?.metaKey || event?.shiftKey) return;
    if (event) event.preventDefault();
    if (onNavigateSection) onNavigateSection(sectionId);
    const menu = menuRef.current;
    if (!isWide && menu && menu.matches(':popover-open') && typeof menu.hidePopover === 'function') {
      try {
        menu.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  };

  const handleLogoClick = (event) => {
    handleNavClick(event, 'home');
    const presses = logoPressesRef.current;
    const now = Date.now();
    presses.count = now - presses.last < SECRET_GAP_MS ? presses.count + 1 : 1;
    presses.last = now;
    if (presses.count >= SECRET_PRESSES) {
      presses.count = 0;
      onOpenClientLogin?.();
    }
  };

  return (
    <header ref={headerRef} className="site-header is-wide"
      data-home={isHome ? (menuOpen ? 'shown' : scrollState) : undefined}
    >
      <div className="header-pill">
        <div ref={innerRef} className="header-inner">
          <a
            href={SECTION_PATHS.home}
            onClick={handleLogoClick}
            className="inline-flex items-center gap-2 text-base font-extrabold tracking-tight no-underline sm:text-lg"
            style={{ color: 'var(--text-primary)' }}
          >
            <MizpahLogo size={32} />
            <span className="hidden sm:inline">Mizpah R</span>
            <span className="visually-hidden sm:hidden">Mizpah R, home</span>
          </a>

          <nav className="site-nav" aria-label="Primary">
            <button
              className="menu-button"
              type="button"
              popoverTarget="site-menu"
              popoverTargetAction="toggle"
              aria-controls="site-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {menuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden xs:inline sm:inline">Menu</span>
            </button>

            <ul ref={menuRef} id="site-menu" className="site-menu">
              {NAV_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={SECTION_PATHS[item.id]}
                      onClick={(e) => handleNavClick(e, item.id)}
                      aria-current={isActive ? 'true' : 'false'}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              hidden={isHome}
              className="theme-toggle inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer sm:h-10 sm:w-10"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--accent-strong)',
              }}
              aria-label={
                effectiveScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
            >
              {effectiveScheme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {onOpenEditor && (
              <button
                type="button"
                onClick={onOpenEditor}
                aria-label="Edit content"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer sm:min-h-10 sm:px-3.5 sm:py-2"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Edit3 className="h-3.5 w-3.5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLms}
              className="inline-flex min-h-9 items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-bold no-underline transition-colors cursor-pointer sm:min-h-10 sm:px-3.5 sm:py-2 sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-strong)',
              }}
            >
              <span className="sm:hidden">LMS</span>
              <span className="hidden sm:inline">LMS Portal</span>
            </button>

            <a
              href={SECTION_PATHS.contact}
              onClick={(e) => handleNavClick(e, 'contact')}
              className="inline-flex min-h-9 items-center justify-center rounded-full px-3 py-1.5 text-xs font-bold text-white no-underline sm:min-h-10 sm:px-5 sm:py-2 sm:text-sm"
              style={{
                backgroundColor: 'var(--accent)',
              }}
            >
              Hire Me
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

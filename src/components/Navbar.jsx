import { useEffect, useRef, useState } from 'react';
import { Edit3, LogIn, Menu, Moon, Sun, X } from 'lucide-react';
import { SECTION_PATHS } from '../site';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'publications', label: 'Publications' },
  { id: 'projects', label: 'Projects' },
  { id: 'blog', label: 'Blog' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
];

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
  const [isWide, setIsWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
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
    const syncScheme = () => {
      let stored = null;
      try {
        stored = localStorage.getItem('color-scheme');
      } catch {
        // Ignore storage access errors
      }
      if (meta) {
        meta.content = stored === 'light' || stored === 'dark' ? stored : 'dark';
      }
      setEffectiveScheme(getEffectiveScheme());
    };

    syncScheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', syncScheme);
    window.addEventListener('storage', syncScheme);
    return () => {
      media.removeEventListener('change', syncScheme);
      window.removeEventListener('storage', syncScheme);
    };
  }, []);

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

  return (
    <header ref={headerRef} className="site-header is-wide">
      <div className="header-pill">
        <div ref={innerRef} className="header-inner">
          <a
            href={SECTION_PATHS.home}
            onClick={(e) => handleNavClick(e, 'home')}
            className="inline-flex items-center gap-2 text-base font-extrabold tracking-tight no-underline sm:text-lg"
            style={{ color: 'var(--text-primary)' }}
          >
            <img src="/logo.svg" alt="" width={30} height={30} className="h-[30px] w-[30px]" />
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer sm:h-10 sm:w-10"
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

            {onOpenClientLogin && (
              <button
                type="button"
                onClick={onOpenClientLogin}
                className="hidden min-h-10 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold cursor-pointer sm:inline-flex"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Client Login</span>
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
              className="inline-flex min-h-9 items-center justify-center rounded-full px-3 py-1.5 text-xs font-bold text-white no-underline shadow-lg transition-transform hover:scale-[1.03] sm:min-h-10 sm:px-5 sm:py-2 sm:text-sm"
              style={{
                backgroundColor: '#ff7a00',
                boxShadow: '0 6px 20px rgb(255 122 0 / 0.35)',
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

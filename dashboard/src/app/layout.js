'use client';

import './globals.css';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Menu, X, Moon, Sun, ChevronUp } from 'lucide-react';

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  //  Dark mode: initialise from localStorage 
  useEffect(() => {
    const saved = localStorage.getItem('bio-pulse-dark');
    if (saved === 'true') {
      document.documentElement.classList.add('dark');
      setDark(true);
    }
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('bio-pulse-dark', String(next));
  };

  //  Scroll-to-top: show after 400 px 
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const navigation = [
    { name: 'Analytics', href: '/' },
    { name: 'Browse Studies', href: '/studies' },
    { name: 'Research AI', href: '/research' },
  ];

  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="flex flex-col min-h-screen bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">

        {/*  Top Navigation  */}
        <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
          <nav className="mx-auto flex max-w-7xl items-center justify-between p-4 lg:px-8" aria-label="Global">
            <div className="flex lg:flex-1">
              <Link href="/" className="-m-1.5 p-1.5 flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <span className="text-lg font-bold tracking-tight text-foreground">Bio-Pulse</span>
              </Link>
            </div>

            {/* Desktop Nav Links */}
            <div className="hidden lg:flex lg:gap-x-8">
              {navigation.map((item) => {
                const isActive = item.href === '/'
                  ? pathname === '/'
                  : pathname?.startsWith(item.href) && item.href !== '#';

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "text-sm font-semibold leading-6 transition-colors px-3 py-1 rounded-full",
                      isActive
                        ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>

            {/* Desktop CTA — Dark mode toggle */}
            <div className="hidden lg:flex lg:flex-1 lg:justify-end lg:items-center lg:gap-3">
              <button
                id="dark-mode-toggle"
                onClick={toggleDark}
                aria-label="Toggle dark mode"
                className="h-9 w-9 flex items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Link
                href="/research"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Research AI
              </Link>
            </div>

            {/* Mobile hamburger */}
            <div className="flex lg:hidden gap-2">
              <button
                id="dark-mode-toggle-mobile"
                onClick={toggleDark}
                aria-label="Toggle dark mode"
                className="h-9 w-9 flex items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="-m-2.5 inline-flex items-center justify-center rounded-md p-2.5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="sr-only">Toggle menu</span>
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </nav>

          {/* Mobile menu panel */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-md">
              <div className="px-4 py-4 space-y-1">
                {navigation.map((item) => {
                  const isActive = item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href) && item.href !== '#';
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "block rounded-lg px-4 py-3 text-base font-semibold transition-colors",
                        isActive
                          ? "text-primary bg-primary/10"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      {item.name}
                    </Link>
                  );
                })}
                <div className="pt-4 mt-4 border-t border-border">
                  <Link
                    href="/research"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground text-center shadow-sm hover:bg-primary/90 transition"
                  >
                    Research AI
                  </Link>
                </div>
              </div>
            </div>
          )}
        </header>

        {/*  Main Content ─ */}
        <main className="flex-1 isolate pt-20 lg:pt-28 pb-16">
          {children}
        </main>

        {/*  Footer ─ */}
        <footer className="mt-auto border-t border-border bg-background sm:mt-16 lg:mt-24">
          <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              {/* Brand */}
              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-foreground">Bio-Pulse</p>
                <span className="text-border">·</span>
                <p className="text-sm leading-5 text-muted-foreground">© {new Date().getFullYear()} All rights reserved.</p>
              </div>
              {/* Tech stack pills */}
              <div className="flex flex-wrap gap-2">
                {['Next.js 16', 'SQLite', 'ChromaDB', 'Ollama', 'Recharts', 'Leaflet'].map((t) => (
                  <span key={t} className="text-xs font-medium px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </footer>

        {/*  Scroll-to-top FAB  */}
        <button
          id="scroll-to-top"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          style={{
            opacity: showScrollTop ? 1 : 0,
            pointerEvents: showScrollTop ? 'auto' : 'none',
            transform: showScrollTop ? 'translateY(0)' : 'translateY(12px)',
            transition: 'opacity 0.3s ease, transform 0.3s ease',
          }}
          className="fixed bottom-6 right-6 z-50 h-11 w-11 flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 active:scale-95 transition-transform"
        >
          <ChevronUp className="h-5 w-5" />
        </button>

      </body>
    </html>
  );
}

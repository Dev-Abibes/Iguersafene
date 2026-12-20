import React, { useState, useEffect, useRef } from 'react';
import { Page } from '../types';
import { PRIMARY_NAV_ITEMS, SECONDARY_NAV_ITEMS } from '../constants';
import GlobalSearchModal from './GlobalSearchModal';
import { useAuth } from '../services/auth';

interface NavbarProps {
  currentPage: Page;
  onNavigate: (page: Page, id?: string) => void;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, isMenuOpen, setIsMenuOpen }) => {
  const { user, isAuthenticated } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global keyboard shortcut: Ctrl+K or Cmd+K or "/" to trigger search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      } else if (e.key === '/' && !isInput) {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === 'Escape') {
        setIsMoreOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isSecondaryActive = SECONDARY_NAV_ITEMS.some(item => item.id === currentPage);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md z-40 border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-4 lg:gap-8">
            {/* Zone 1: Clean Brand Wordmark */}
            <div 
              className="flex items-center gap-3 cursor-pointer group shrink-0" 
              onClick={() => onNavigate('home')}
            >
              <div className="w-10 h-10 bg-village-red rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shadow-xs group-hover:scale-105 transition-transform">
                I
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-bold font-display tracking-tight text-stone-900 group-hover:text-village-red transition-colors block leading-tight">
                  Iguersafene
                </span>
                <span className="text-[10px] font-sans uppercase tracking-widest text-stone-500 block">
                  Village du Monde
                </span>
              </div>
            </div>

            {/* Zone 2: 4 Primary Nav Links + Dropdown (Clean & Uncrowded) */}
            <nav className="hidden lg:flex items-center gap-1.5">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-950 hover:bg-stone-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {/* "Village" Dropdown for secondary pages */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsMoreOpen(prev => !prev)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isSecondaryActive
                      ? 'bg-stone-900 text-white shadow-xs'
                      : isMoreOpen
                      ? 'bg-stone-100 text-stone-900'
                      : 'text-stone-700 hover:text-stone-950 hover:bg-stone-100'
                  }`}
                  aria-expanded={isMoreOpen}
                >
                  <span>Village</span>
                  <svg 
                    className={`w-3.5 h-3.5 transition-transform ${isMoreOpen ? 'rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Menu */}
                {isMoreOpen && (
                  <div className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-stone-400 font-sans">
                      Espaces & Mémoire
                    </div>
                    {SECONDARY_NAV_ITEMS.map(item => {
                      const isActive = currentPage === item.id;
                      const isAdmin = item.id === 'admin';
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            onNavigate(item.id);
                            setIsMoreOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center justify-between transition-colors ${
                            isAdmin ? 'border-t border-stone-100 mt-1 pt-2.5 text-stone-900 font-semibold' : ''
                          } ${
                            isActive
                              ? 'bg-stone-100 text-stone-900 font-semibold'
                              : 'text-stone-700 hover:bg-stone-50 hover:text-stone-900'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            {isAdmin && (
                              <svg className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            )}
                            <span className="truncate">
                              {isAdmin && isAuthenticated && user
                                ? `Espace Gestion (${user.role === 'admin' ? 'Admin' : 'User'})`
                                : item.label}
                            </span>
                          </span>
                          {(isActive || (isAdmin && isAuthenticated)) && (
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isAdmin && isAuthenticated ? 'bg-amber-500' : 'bg-village-green'}`}></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Zone 3: Global Search Bar & Actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Desktop Global Search Button / Trigger */}
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="hidden sm:flex items-center gap-2 px-3.5 py-2 text-xs text-stone-500 bg-stone-100 hover:bg-stone-200/70 hover:text-stone-900 rounded-xl transition-all border border-stone-200/80 shrink-0 w-36 md:w-48 justify-between group cursor-pointer"
                title="Rechercher des articles, pages ou lieux (Ctrl+K)"
              >
                <div className="flex items-center gap-2 truncate">
                  <svg 
                    className="w-4 h-4 text-stone-400 group-hover:text-stone-700 transition-colors shrink-0" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span className="truncate font-sans">Rechercher...</span>
                </div>
                <kbd className="font-mono text-[10px] bg-white border border-stone-200 px-1.5 py-0.5 rounded text-stone-500 group-hover:text-stone-800 shadow-2xs">
                  ⌘K
                </kbd>
              </button>

              {/* Mobile Search Icon Trigger Button */}
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="sm:hidden p-2.5 rounded-lg text-stone-700 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                aria-label="Rechercher"
                title="Rechercher"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* Primary Direct Action: Explorer la Carte */}
              <button
                onClick={() => onNavigate('map')}
                className="hidden md:inline-flex px-3.5 py-2 text-xs font-semibold text-white bg-village-green hover:bg-emerald-600 rounded-lg transition-colors shadow-xs whitespace-nowrap shrink-0 items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>Carte</span>
              </button>

              {/* Mobile Menu Toggle Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="lg:hidden p-2.5 rounded-lg text-stone-700 hover:text-stone-900 hover:bg-stone-100 focus:outline-hidden"
                aria-label="Menu"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {isMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer (Clean, structured & lightweight) */}
        {isMenuOpen && (
          <div className="lg:hidden bg-white border-t border-stone-200 shadow-xl px-4 pt-4 pb-6 animate-in slide-in-from-top-2 duration-200">
            {/* Quick Search Bar */}
            <div className="mb-4">
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsSearchOpen(true);
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs bg-stone-100 hover:bg-stone-200/80 rounded-xl text-stone-600 transition-colors border border-stone-200"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span>Rechercher dans le village...</span>
                </div>
                <span className="text-[11px] font-semibold text-stone-400">⌘K</span>
              </button>
            </div>

            {/* Primary Destinations */}
            <div className="space-y-1 mb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block px-2 mb-1">
                Sections Principales
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        setIsMenuOpen(false);
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Destinations */}
            <div className="space-y-1 pt-3 border-t border-stone-100 mb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block px-2 mb-1">
                Espaces & Mémoire
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {SECONDARY_NAV_ITEMS.map((item) => {
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        setIsMenuOpen(false);
                      }}
                      className={`text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                        isActive
                          ? 'bg-stone-100 text-stone-950 font-bold'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-village-green"></span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Global Search Modal / Command Palette */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onNavigate}
      />
    </>
  );
};

export default Navbar;

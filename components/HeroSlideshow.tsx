import React, { useState, useEffect, useCallback } from 'react';
import { Page } from '../types';

interface Slide {
  id: string;
  image: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  primaryCta: { label: string; page: Page };
  secondaryCta: { label: string; page: Page };
}

const SLIDES: Slide[] = [
  {
    id: 'panorama',
    image: '/src/assets/images/iguersafene_village_panorama_1794143439677.jpg',
    tag: 'Panorama & Géographie',
    title: "Iguersafene, Joyau Perché de Kabylie",
    subtitle: "Altitude 890m · Idjeur · Djurdjura",
    description: "Un village séculaire adossé aux crêtes majestueuses d'Akfadou, mariant harmonieusement toits de tuiles rouges, oliveraies ancestrales et horizons infinis.",
    primaryCta: { label: "Découvrir l'Histoire", page: 'about' },
    secondaryCta: { label: "Consulter les Actualités", page: 'news' }
  },
  {
    id: 'ecologie',
    image: '/src/assets/images/iguersafene_green_village_alley_1794143441661.jpg',
    tag: 'Modèle Écologique',
    title: "L'Excellence Écologique & Citoyenne",
    subtitle: "Village le Plus Propre de Tizi Ouzou (Prix Rabah Aïssat)",
    description: "Pionnier du tri sélectif rigoureux, du compostage et des ruelles fleuries, Iguersafene fait rimer préservation de la nature et fierté communautaire.",
    primaryCta: { label: "Règlements & Urbanisme", page: 'rules' },
    secondaryCta: { label: "Galerie Photos", page: 'gallery' }
  },
  {
    id: 'tajmaat',
    image: '/src/assets/images/iguersafene_tajmaat_assembly_1794143440127.jpg',
    tag: 'Démocratie Directe & Tiwizi',
    title: "Tajmaât : La Force du Collectif",
    subtitle: "Assemblée Démocratique Millénaire · Fraternité & Consensus",
    description: "Sous le grand chêne centenaire, les citoyens d'Iguersafene délibèrent ensemble de l'intérêt commun et mènent les grands travaux solidaires pour le bien de tous.",
    primaryCta: { label: "L'Organisation Sociale", page: 'about' },
    secondaryCta: { label: "Événements Communautaires", page: 'events' }
  },
  {
    id: 'akfadou',
    image: '/src/assets/images/iguersafene_akfadou_forest_1794143441555.jpg',
    tag: 'Nature & Mémoire',
    title: "La Forêt Légendaire d'Akfadou",
    subtitle: "Poumon Vert & Sanctuaire des 99 Martyrs",
    description: "Une nature sauvage préservée de chênes zéens et de sources d'eau pure, gardienne éternelle de la mémoire de nos 99 martyrs tombés pour la liberté.",
    primaryCta: { label: "Visiter le Musée", page: 'museum' },
    secondaryCta: { label: "Actualités du Village", page: 'news' }
  }
];

interface HeroSlideshowProps {
  onNavigate: (page: Page, id?: string) => void;
}

const HeroSlideshow: React.FC<HeroSlideshowProps> = ({ onNavigate }) => {
  const [current, setCurrent] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const nextSlide = useCallback(() => {
    setCurrent(prev => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent(prev => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(nextSlide, 7000);
    return () => clearInterval(interval);
  }, [isPlaying, nextSlide]);

  const slide = SLIDES[current];

  return (
    <section className="relative h-[85vh] min-h-[600px] max-h-[820px] w-full overflow-hidden bg-stone-950 text-white select-none">
      {/* Background Slides with Ken Burns continuous motion */}
      {SLIDES.map((s, idx) => {
        const isActive = idx === current;
        return (
          <div
            key={s.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={s.image}
              alt={s.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${isActive ? 'slide-motion' : ''}`}
            />
            {/* Measured Scrim for exceptional text legibility */}
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-stone-950/50 to-stone-950/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-stone-950/30" />
          </div>
        );
      })}

      {/* Slide Content Overlays */}
      <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-between pt-24 pb-12">
        {/* Top Status Bar: Slide Tag & Auto-play switch */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-village-green"></span>
            <span className="font-sans font-medium uppercase tracking-widest text-stone-200">
              {slide.tag}
            </span>
          </div>

          <button
            onClick={() => setIsPlaying(p => !p)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors text-stone-200 text-xs"
            title={isPlaying ? "Mettre le diaporama en pause" : "Lancer le diaporama automatique"}
          >
            {isPlaying ? (
              <>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                <span className="hidden sm:inline">Lecture</span>
              </>
            )}
          </button>
        </div>

        {/* Center / Hero Main Content */}
        <div className="max-w-3xl my-auto py-8">
          <span className="text-xs uppercase tracking-widest text-village-yellow font-sans font-semibold block mb-3">
            {slide.subtitle}
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-white tracking-tight leading-[1.1] mb-6 text-balance">
            {slide.title}
          </h1>
          <p className="text-base sm:text-lg text-stone-300 font-light leading-relaxed max-w-2xl mb-8">
            {slide.description}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => onNavigate(slide.primaryCta.page)}
              className="px-6 py-3.5 rounded-xl bg-village-green hover:bg-emerald-600 text-white text-sm font-semibold transition-all shadow-lg shadow-village-green/25 hover:translate-y-[-1px]"
            >
              {slide.primaryCta.label}
            </button>
            <button
              onClick={() => onNavigate(slide.secondaryCta.page)}
              className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 text-sm font-medium transition-colors"
            >
              {slide.secondaryCta.label}
            </button>
          </div>
        </div>

        {/* Bottom Navigation Ribbon: Arrows & Slide Indicators */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Slide Indicators with Progress Bar */}
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {SLIDES.map((s, idx) => {
              const isActive = idx === current;
              return (
                <button
                  key={s.id}
                  onClick={() => setCurrent(idx)}
                  className={`group relative text-left py-2 px-3 rounded-lg transition-all ${
                    isActive ? 'bg-white/15' : 'hover:bg-white/5 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono tabular-nums text-stone-300">
                      0{idx + 1}
                    </span>
                    <span className="hidden md:inline text-xs font-medium text-stone-200">
                      {s.tag.split('&')[0]}
                    </span>
                  </div>
                  {/* Progress Line */}
                  <div className="mt-1 h-0.5 w-16 sm:w-20 bg-white/20 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-village-yellow transition-all duration-300 ${
                        isActive ? 'w-full' : 'w-0'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              onClick={prevSlide}
              aria-label="Image précédente"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-md flex items-center justify-center text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={nextSlide}
              aria-label="Image suivante"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-md flex items-center justify-center text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSlideshow;

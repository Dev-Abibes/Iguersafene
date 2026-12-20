import React, { useState, useMemo, useRef } from 'react';
import { VillagePOI, POICategory, Page } from '../types';
import { VILLAGE_POIS, HISTORICAL_ARCHIVES } from '../constants';
import ArchiveViewerModal from './ArchiveViewerModal';

interface VillageMapProps {
  onNavigate?: (page: Page, id?: string) => void;
  className?: string;
  initialSelectedId?: string;
}

const CATEGORY_STYLES: Record<POICategory, { bg: string; text: string; border: string; pinBg: string; glow: string }> = {
  'Histoire & Mémoire': {
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    pinBg: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.4)'
  },
  'Démocratie & Société': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    pinBg: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.4)'
  },
  'Écologie & Eau': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    pinBg: '#10b981',
    glow: 'rgba(16, 185, 129, 0.4)'
  },
  'Patrimoine & Artisanat': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    pinBg: '#3b82f6',
    glow: 'rgba(59, 130, 246, 0.4)'
  },
  'Nature & Randonnée': {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    pinBg: '#0d9488',
    glow: 'rgba(13, 148, 136, 0.4)'
  }
};

const ALL_CATEGORIES: ('Tous' | POICategory)[] = [
  'Tous',
  'Histoire & Mémoire',
  'Démocratie & Société',
  'Écologie & Eau',
  'Patrimoine & Artisanat',
  'Nature & Randonnée'
];

const VillageMap: React.FC<VillageMapProps> = ({ onNavigate, className = '', initialSelectedId }) => {
  const [selectedPoi, setSelectedPoi] = useState<VillagePOI | null>(() => {
    if (initialSelectedId) {
      return VILLAGE_POIS.find(p => p.id === initialSelectedId) || VILLAGE_POIS[0];
    }
    return VILLAGE_POIS[0];
  });
  const [selectedCategory, setSelectedCategory] = useState<'Tous' | POICategory>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [mapMode, setMapMode] = useState<'plan' | 'satellite' | 'archive1893'>('plan');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [archiveZoom, setArchiveZoom] = useState(1);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const filteredPois = useMemo(() => {
    return VILLAGE_POIS.filter(poi => {
      const matchesCategory = selectedCategory === 'Tous' || poi.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery = !q || 
        poi.name.toLowerCase().includes(q) || 
        (poi.kabyleName && poi.kabyleName.toLowerCase().includes(q)) || 
        poi.shortDescription.toLowerCase().includes(q) ||
        poi.tags.some(t => t.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const handleSelectPoi = (poi: VillagePOI) => {
    setSelectedPoi(poi);
  };

  return (
    <div className={`w-full bg-stone-50 rounded-3xl border border-stone-200 overflow-hidden shadow-sm ${className}`}>
      {/* Top Header & Map Controls */}
      <div className="p-6 bg-white border-b border-stone-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-village-green"></span>
              <span className="text-xs uppercase tracking-widest font-semibold text-stone-500 font-sans">
                Exploration Topographique & Historique
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-stone-900 tracking-tight">
              Carte Interactive d'Iguersafene
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 font-light mt-1">
              Cliquez sur les points d'intérêt pour explorer les hauts lieux de mémoire, de démocratie et de vie écologique du village.
            </p>
          </div>

          {/* Mode Switcher: Plan Topographique vs Satellite vs Cadastre 1893 */}
          <div className="flex items-center gap-1.5 self-start md:self-auto bg-stone-100 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setMapMode('plan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mapMode === 'plan'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Plan Illustré
            </button>
            <button
              onClick={() => setMapMode('satellite')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mapMode === 'satellite'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Vue Satellite GPS
            </button>
            <button
              onClick={() => setMapMode('archive1893')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                mapMode === 'archive1893'
                  ? 'bg-amber-100 text-amber-900 shadow-xs border border-amber-200'
                  : 'text-amber-800 hover:text-amber-950 hover:bg-amber-50/60'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
              Cadastre 1893
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {ALL_CATEGORIES.map(cat => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un lieu, un mot-clé..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-100 border border-stone-200 rounded-lg text-stone-800 placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-village-green/20 focus:border-village-green"
            />
            <svg 
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content: Map Visualizer (Left/Center) + Information Sheet (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Map Stage (7 cols on Desktop) */}
        <div className="lg:col-span-7 xl:col-span-8 relative bg-stone-900 overflow-hidden flex items-center justify-center select-none" ref={mapContainerRef}>
          {mapMode === 'plan' ? (
            /* ============================================================ */
            /* MODE 1: PLAN ILLUSTRÉ & TOPOGRAPHIQUE VECTORIEL */
            /* ============================================================ */
            <div className="relative w-full h-[450px] sm:h-[540px] lg:h-full min-h-[480px] bg-stone-900 overflow-hidden">
              <svg
                viewBox="0 0 1000 680"
                className="w-full h-full object-cover transition-transform duration-300"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                <defs>
                  {/* Gradients for Mountains & Relief */}
                  <linearGradient id="akfadouForest" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#143b24" />
                    <stop offset="100%" stopColor="#0d2617" />
                  </linearGradient>

                  <linearGradient id="villageRidge" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#292524" />
                    <stop offset="50%" stopColor="#3c3836" />
                    <stop offset="100%" stopColor="#1c1917" />
                  </linearGradient>

                  <linearGradient id="valleyGreen" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1c2b1e" />
                    <stop offset="100%" stopColor="#121d14" />
                  </linearGradient>

                  <filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.5" />
                  </filter>
                </defs>

                {/* Base Background: Deep Valley & Terraces */}
                <rect width="1000" height="680" fill="url(#valleyGreen)" />

                {/* Topographic Contour Lines */}
                <g stroke="#ffffff" strokeOpacity="0.04" strokeWidth="1" fill="none">
                  <path d="M -50 150 Q 250 80, 500 140 T 1050 90" />
                  <path d="M -50 220 Q 300 160, 600 230 T 1050 180" />
                  <path d="M -50 310 Q 280 260, 520 330 T 1050 280" />
                  <path d="M -50 420 Q 350 360, 650 440 T 1050 390" />
                  <path d="M -50 530 Q 320 480, 580 550 T 1050 510" />
                  <path d="M -50 630 Q 400 580, 700 640 T 1050 620" />
                </g>

                {/* Akfadou Forest Zone (North-East) */}
                <path
                  d="M 620 0 L 1000 0 L 1000 380 Q 820 320, 680 180 Z"
                  fill="url(#akfadouForest)"
                />
                <text x="860" y="70" fill="#22c55e" fillOpacity="0.3" fontSize="18" fontFamily="serif" fontWeight="bold" letterSpacing="4">
                  FORÊT D'AKFADOU
                </text>
                <text x="880" y="95" fill="#a7f3d0" fillOpacity="0.25" fontSize="10" letterSpacing="2">
                  (ALT. 1 050M)
                </text>

                {/* Stylized Cedar and Oak Trees in Akfadou */}
                {[
                  { cx: 780, cy: 110 }, { cx: 830, cy: 140 }, { cx: 900, cy: 120 },
                  { cx: 740, cy: 160 }, { cx: 860, cy: 190 }, { cx: 930, cy: 170 },
                  { cx: 800, cy: 230 }, { cx: 880, cy: 260 }, { cx: 720, cy: 100 }
                ].map((tree, i) => (
                  <g key={`tree-${i}`} opacity="0.35">
                    <polygon points={`${tree.cx},${tree.cy - 16} ${tree.cx - 9},${tree.cy + 6} ${tree.cx + 9},${tree.cy + 6}`} fill="#10b981" />
                    <polygon points={`${tree.cx},${tree.cy - 22} ${tree.cx - 6},${tree.cy - 6} ${tree.cx + 6},${tree.cy - 6}`} fill="#34d399" />
                    <rect x={tree.cx - 1.5} y={tree.cy + 6} width="3" height="5" fill="#78350f" />
                  </g>
                ))}

                {/* Village Central Ridge (Iguersafene Mountain Spur) */}
                <path
                  d="M 120 450 Q 300 240, 520 220 Q 750 210, 840 380 Q 700 580, 480 610 Q 260 620, 120 450 Z"
                  fill="url(#villageRidge)"
                  stroke="#57534e"
                  strokeWidth="1.5"
                  strokeOpacity="0.3"
                />

                {/* River / Ighzer Stream along Valley */}
                <path
                  d="M 80 0 Q 150 180, 240 320 T 290 680"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="3.5"
                  strokeOpacity="0.45"
                  strokeDasharray="6 3"
                />
                <text x="140" y="240" fill="#38bdf8" fillOpacity="0.4" fontSize="10" letterSpacing="2" transform="rotate(50 140 240)">
                  IGHZER (RUISSEAU)
                </text>

                {/* Village Quarters Shading & Streets */}
                {/* Traditional Stone Streets */}
                <g stroke="#a8a29e" strokeWidth="2.5" strokeOpacity="0.3" strokeLinecap="round" fill="none">
                  {/* Main Spine */}
                  <path d="M 280 540 Q 380 460, 500 350 Q 560 300, 680 220" />
                  {/* Upper Path to Akfadou */}
                  <path d="M 680 220 Q 750 170, 820 120" strokeDasharray="4 4" />
                  {/* Branch to Spring (Tala) */}
                  <path d="M 440 400 Q 380 430, 340 460" />
                  {/* Branch to Mills (Ighzer) */}
                  <path d="M 410 370 Q 320 320, 260 260" />
                  {/* Branch to Stadium */}
                  <path d="M 540 420 Q 640 470, 740 520" />
                  {/* Branch to Ecology Center */}
                  <path d="M 330 490 Q 260 520, 220 545" />
                </g>

                {/* Stylized Traditional House Clusters (Stone & Terracotta) */}
                {[
                  { x: 460, y: 310, w: 28, h: 22, r: -5 },
                  { x: 500, y: 295, w: 32, h: 24, r: 8 },
                  { x: 540, y: 330, w: 26, h: 20, r: -12 },
                  { x: 420, y: 345, w: 30, h: 22, r: 15 },
                  { x: 470, y: 370, w: 34, h: 26, r: 0 },
                  { x: 520, y: 380, w: 28, h: 20, r: -8 },
                  { x: 380, y: 390, w: 26, h: 22, r: 10 },
                  { x: 570, y: 290, w: 30, h: 22, r: 5 },
                  { x: 610, y: 250, w: 28, h: 20, r: -15 },
                  { x: 350, y: 430, w: 32, h: 24, r: 6 },
                  { x: 430, y: 440, w: 30, h: 22, r: -4 }
                ].map((h, i) => (
                  <g key={`house-${i}`} transform={`rotate(${h.r} ${h.x} ${h.y})`} opacity="0.4">
                    <rect x={h.x} y={h.y} width={h.w} height={h.h} fill="#78716c" rx="2" />
                    {/* Red Terracotta Roof */}
                    <polygon points={`${h.x - 2},${h.y} ${h.x + h.w / 2},${h.y - 7} ${h.x + h.w + 2},${h.y}`} fill="#b91c1c" />
                  </g>
                ))}

                {/* Village Quarters Inscriptions */}
                <text x="490" y="275" fill="#f5f5f4" fillOpacity="0.4" fontSize="13" fontFamily="serif" fontWeight="bold" letterSpacing="3">
                  TADDART UFELLA
                </text>
                <text x="350" y="520" fill="#f5f5f4" fillOpacity="0.3" fontSize="12" fontFamily="serif" letterSpacing="2">
                  TADDART WADDA
                </text>
                <text x="630" y="440" fill="#f5f5f4" fillOpacity="0.25" fontSize="11" letterSpacing="2">
                  IGHIL N WURƔ
                </text>

                {/* Central Oak of Tajmaât Illustration */}
                <g transform="translate(500, 350)" opacity="0.8">
                  <circle cx="0" cy="0" r="28" fill="#15803d" fillOpacity="0.3" />
                  <circle cx="0" cy="0" r="18" fill="#16a34a" fillOpacity="0.5" />
                  <circle cx="0" cy="0" r="6" fill="#78350f" />
                </g>

                {/* Interactive POI Markers */}
                {filteredPois.map((poi, idx) => {
                  const isSelected = selectedPoi?.id === poi.id;
                  const catStyle = CATEGORY_STYLES[poi.category];
                  const posX = (poi.coordinates.x / 100) * 1000;
                  const posY = (poi.coordinates.y / 100) * 680;

                  return (
                    <g
                      key={poi.id}
                      transform={`translate(${posX}, ${posY})`}
                      className="cursor-pointer group"
                      onClick={() => handleSelectPoi(poi)}
                    >
                      {/* Pulsing Beacon Circle */}
                      <circle
                        cx="0"
                        cy="0"
                        r={isSelected ? 26 : 18}
                        fill={catStyle.pinBg}
                        fillOpacity={isSelected ? 0.35 : 0.2}
                        className={isSelected ? 'animate-ping' : 'group-hover:scale-125 transition-transform'}
                      />

                      {/* Outer Glow Ring */}
                      {isSelected && (
                        <circle
                          cx="0"
                          cy="0"
                          r="20"
                          fill="none"
                          stroke={catStyle.pinBg}
                          strokeWidth="2.5"
                          strokeDasharray="4 2"
                        />
                      )}

                      {/* Main Solid Pin Button */}
                      <circle
                        cx="0"
                        cy="0"
                        r={isSelected ? 16 : 13}
                        fill={catStyle.pinBg}
                        stroke="#ffffff"
                        strokeWidth={isSelected ? 3 : 2}
                        filter="url(#pinShadow)"
                        className="transition-transform duration-200 group-hover:scale-110"
                      />

                      {/* Pin Index / Number */}
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize={isSelected ? 12 : 10}
                        fontWeight="bold"
                        fontFamily="sans-serif"
                        className="pointer-events-none select-none"
                      >
                        {idx + 1}
                      </text>

                      {/* Tooltip / Label Ribbon on the Map */}
                      <g
                        transform={`translate(0, ${isSelected ? -28 : -22})`}
                        className={`transition-opacity duration-200 ${
                          isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'
                        }`}
                      >
                        <rect
                          x={-Math.max(50, poi.name.length * 4.2)}
                          y="-16"
                          width={Math.max(100, poi.name.length * 8.4)}
                          height="22"
                          rx="6"
                          fill="#1c1917"
                          fillOpacity="0.92"
                          stroke={isSelected ? catStyle.pinBg : '#57534e'}
                          strokeWidth={isSelected ? 1.5 : 0.8}
                          filter="url(#pinShadow)"
                        />
                        <text
                          x="0"
                          y="-1"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="sans-serif"
                          className="pointer-events-none select-none"
                        >
                          {poi.name}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Map Compass Rose / Orientation Indicator */}
                <g transform="translate(70, 70)" opacity="0.6">
                  <circle cx="0" cy="0" r="28" fill="#1c1917" fillOpacity="0.6" stroke="#44403c" strokeWidth="1" />
                  <path d="M 0 -22 L 6 -4 L 0 0 L -6 -4 Z" fill="#ef4444" />
                  <path d="M 0 22 L 6 4 L 0 0 L -6 4 Z" fill="#78716c" />
                  <path d="M 22 0 L 4 6 L 0 0 L 4 -6 Z" fill="#78716c" />
                  <path d="M -22 0 L -4 6 L 0 0 L -4 -6 Z" fill="#78716c" />
                  <text x="0" y="-12" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">N</text>
                </g>

                {/* Altitude & Scale Legend */}
                <g transform="translate(70, 620)" opacity="0.8">
                  <rect x="-10" y="-18" width="160" height="26" rx="6" fill="#1c1917" fillOpacity="0.75" stroke="#44403c" strokeWidth="1" />
                  <line x1="0" y1="-5" x2="60" y2="-5" stroke="#ffffff" strokeWidth="2" />
                  <text x="70" y="-1" fill="#e7e5e4" fontSize="10" fontFamily="sans-serif">
                    ~500 m · Alt. 890m
                  </text>
                </g>
              </svg>

              {/* Map Floating Zoom Controls */}
              <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 z-20">
                <button
                  onClick={() => setZoomLevel(z => Math.min(1.6, z + 0.2))}
                  aria-label="Zoom avant"
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-white flex items-center justify-center text-sm font-bold border border-stone-700 transition-colors"
                >
                  +
                </button>
                <button
                  onClick={() => setZoomLevel(z => Math.max(0.9, z - 0.2))}
                  aria-label="Zoom arrière"
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-white flex items-center justify-center text-sm font-bold border border-stone-700 transition-colors"
                >
                  −
                </button>
                <button
                  onClick={() => setZoomLevel(1)}
                  aria-label="Réinitialiser le zoom"
                  title="Vue d'ensemble"
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-stone-300 flex items-center justify-center text-xs font-mono border border-stone-700 transition-colors"
                >
                  1x
                </button>
              </div>

              {/* Mobile Quick Hint */}
              <div className="absolute top-4 left-4 z-20 pointer-events-none">
                <span className="px-2.5 py-1 rounded-md bg-stone-950/70 backdrop-blur-xs text-[10px] text-stone-300 font-sans border border-stone-800">
                  Plan topo · Cliquez sur un site pour le détail
                </span>
              </div>
            </div>
          ) : mapMode === 'satellite' ? (
            /* ============================================================ */
            /* MODE 2: VUE SATELLITE GPS & RELIEF (OpenStreetMap Embed) */
            /* ============================================================ */
            <div className="relative w-full h-[450px] sm:h-[540px] lg:h-full min-h-[480px] bg-stone-950 flex flex-col">
              <iframe
                title="Carte Satellite d'Iguersafene"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=4.5123%2C36.6980%2C4.5523%2C36.7250&amp;layer=mapnik&amp;marker=${selectedPoi ? selectedPoi.coordinates.lat : 36.7118}%2C${selectedPoi ? selectedPoi.coordinates.lng : 4.5323}`}
                className="w-full h-full border-0 grayscale-[25%] contrast-105"
                loading="lazy"
              ></iframe>

              {/* Floating Coordinates Bar */}
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-20 bg-stone-900/90 backdrop-blur-md px-4 py-2.5 rounded-xl border border-stone-700 text-white text-xs flex flex-wrap items-center gap-3 shadow-lg">
                <div className="flex items-center gap-1.5 text-village-green">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  <span className="font-mono font-semibold">Iguersafene (Idjeur)</span>
                </div>
                <span className="text-stone-400 font-mono">
                  {selectedPoi ? `${selectedPoi.coordinates.lat.toFixed(4)}° N, ${selectedPoi.coordinates.lng.toFixed(4)}° E` : "36.7118° N, 4.5323° E"}
                </span>
                <span className="text-village-yellow font-semibold">
                  Alt. {selectedPoi?.altitude || "890 m"}
                </span>
              </div>
            </div>
          ) : (
            /* ============================================================ */
            /* MODE 3: CADASTRE HISTORIQUE 1893 (Sénatus-Consulte) */
            /* ============================================================ */
            <div className="relative w-full h-[450px] sm:h-[540px] lg:h-full min-h-[480px] bg-stone-950 flex flex-col items-center justify-center overflow-hidden group">
              <div 
                className="w-full h-full flex items-center justify-center p-4 transition-transform duration-300 select-none cursor-pointer"
                style={{ transform: `scale(${archiveZoom})` }}
                onClick={() => setIsArchiveModalOpen(true)}
              >
                <img
                  src="/assets/aistudio/plan_ed8b795f.png"
                  alt="Plan Cadastral du Sénatus-Consulte 1893"
                  className="max-w-full max-h-full object-contain shadow-2xl rounded-sm"
                />
              </div>

              {/* Badges on map */}
              <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 pointer-events-none">
                <span className="px-3 py-1 rounded-lg bg-stone-900/90 backdrop-blur-md text-village-yellow font-bold text-xs border border-stone-700 shadow-md">
                  Sénatus-Consulte 1893 · Douar Idjeur
                </span>
                <span className="text-[11px] text-stone-300 bg-stone-950/80 px-2.5 py-0.5 rounded-md border border-stone-800">
                  Canton de Iguersafen délimité
                </span>
              </div>

              {/* Fullscreen Inspect CTA */}
              <button
                onClick={() => setIsArchiveModalOpen(true)}
                className="absolute top-4 right-4 z-20 px-3.5 py-2 rounded-xl bg-village-yellow hover:bg-amber-400 text-stone-950 font-bold text-xs shadow-lg transition-transform hover:scale-105 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                </svg>
                Plein Écran
              </button>

              {/* Zoom Controls */}
              <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 z-20">
                <button
                  onClick={() => setArchiveZoom(z => Math.min(2.5, z + 0.25))}
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-white flex items-center justify-center text-sm font-bold border border-stone-700 transition-colors"
                >
                  +
                </button>
                <button
                  onClick={() => setArchiveZoom(z => Math.max(1, z - 0.25))}
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-white flex items-center justify-center text-sm font-bold border border-stone-700 transition-colors"
                >
                  −
                </button>
                <button
                  onClick={() => setArchiveZoom(1)}
                  className="w-8 h-8 rounded-lg bg-stone-900/80 hover:bg-stone-800 text-stone-300 flex items-center justify-center text-xs font-mono border border-stone-700 transition-colors"
                >
                  1x
                </button>
              </div>

              {/* Bottom metadata strip */}
              <div className="absolute bottom-4 left-4 z-20 bg-stone-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-stone-700 text-white text-xs flex items-center gap-2 shadow-lg hidden sm:flex">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span className="text-stone-300 font-sans">Service de la Topographie (1893) · Tribu des Beni-Idjeur Djebel</span>
              </div>
            </div>
          )}
        </div>

        {/* Detailed Information Sheet / Drawer (Right Column: 5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white border-t lg:border-t-0 lg:border-l border-stone-200 flex flex-col justify-between p-6 sm:p-8 overflow-y-auto max-h-[700px]">
          {mapMode === 'archive1893' ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200">
                  Fonds Cadastral Historique
                </span>
                <span className="text-xs font-mono font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  Année 1893
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-display font-bold text-stone-900 leading-tight">
                  Plan du Sénatus-Consulte (1893)
                </h3>
                <p className="text-xs uppercase tracking-wider text-village-blue font-semibold mt-1 font-sans">
                  Tribu des Beni-Idjeur Djebel · Douar Idjeur
                </p>
              </div>

              <div 
                onClick={() => setIsArchiveModalOpen(true)}
                className="relative h-44 rounded-2xl overflow-hidden bg-stone-950 border border-stone-300 cursor-pointer group"
              >
                <img
                  src="/assets/aistudio/plan_ed8b795f.png"
                  alt="Archive 1893"
                  className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-stone-950/20 group-hover:bg-transparent transition-colors flex items-center justify-center">
                  <span className="px-3 py-1.5 rounded-lg bg-village-yellow text-stone-950 text-xs font-bold shadow-md opacity-90 group-hover:opacity-100">
                    Agrandir l'archive
                  </span>
                </div>
              </div>

              <p className="text-sm text-stone-700 leading-relaxed font-light">
                Ce relevé manuscrit officiel de 1893 constitue l'acte cartographique fondateur du Douar Idjeur. Il authentifie pour la première fois sous forme topographique le <strong>Canton d'Iguersafene</strong> et ses frontières avec les cantons voisins et la forêt d'Akfadou.
              </p>

              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-2">
                <div className="font-semibold text-amber-950 mb-1">Cantons relevés sur ce plan :</div>
                <div className="flex flex-wrap gap-1.5">
                  {['Canton d\'Iguersafene', 'Canton de Tala Kélan', 'Canton de Mahagga', 'Canton de Boumessaoud'].map((c, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white border border-amber-300 text-amber-900 rounded font-medium text-[11px]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 flex flex-col gap-2.5">
                <button
                  onClick={() => setIsArchiveModalOpen(true)}
                  className="w-full py-3 px-4 rounded-xl bg-village-yellow hover:bg-amber-400 text-stone-950 font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                  </svg>
                  Inspecter en Haute Résolution (Zoom 350%)
                </button>

                {onNavigate && (
                  <button
                    onClick={() => onNavigate('about')}
                    className="w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors"
                  >
                    Voir dans l'Histoire du Village
                  </button>
                )}
              </div>
            </div>
          ) : selectedPoi ? (
            <div className="space-y-6">
              {/* Header: Category & Altitude */}
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${CATEGORY_STYLES[selectedPoi.category].bg} ${CATEGORY_STYLES[selectedPoi.category].text}`}>
                  {selectedPoi.category}
                </span>
                {selectedPoi.altitude && (
                  <span className="text-xs font-mono font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                    {selectedPoi.altitude}
                  </span>
                )}
              </div>

              {/* Title & Kabyle Name */}
              <div>
                <h3 className="text-2xl font-display font-bold text-stone-900 leading-tight">
                  {selectedPoi.name}
                </h3>
                {selectedPoi.kabyleName && (
                  <p className="text-xs uppercase tracking-wider text-village-blue font-semibold mt-1 font-sans">
                    {selectedPoi.kabyleName}
                  </p>
                )}
              </div>

              {/* Photo */}
              <div className="relative h-44 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
                <img
                  src={selectedPoi.image}
                  alt={selectedPoi.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-stone-950/70 backdrop-blur-xs text-[10px] text-white font-mono">
                  {selectedPoi.periodOrDate}
                </div>
              </div>

              {/* Summary */}
              <p className="text-sm text-stone-700 leading-relaxed font-light">
                {selectedPoi.shortDescription}
              </p>

              {/* Historical Context Section */}
              <div className="pt-4 border-t border-stone-100">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-900 mb-1.5 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-village-red" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  Contexte Historique
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed font-light">
                  {selectedPoi.historicalContext}
                </p>
              </div>

              {/* Cultural Significance Section */}
              <div className="pt-3 border-t border-stone-100">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-900 mb-1.5 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-village-green" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/></svg>
                  Portée Culturelle & Coutumes
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed font-light">
                  {selectedPoi.culturalSignificance}
                </p>
              </div>

              {/* Anecdote or Quote Snippet */}
              {selectedPoi.anecdoteOrQuote && (
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs italic text-stone-700 font-serif">
                  {selectedPoi.anecdoteOrQuote}
                </div>
              )}

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-2">
                {selectedPoi.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="my-auto text-center py-12">
              <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"/></svg>
              </div>
              <h4 className="text-base font-semibold text-stone-800 mb-1">
                Sélectionnez un point d'intérêt
              </h4>
              <p className="text-xs text-stone-500 max-w-xs mx-auto">
                Cliquez sur n'importe quel marqueur sur la carte ou dans la liste pour afficher ses archives et anecdotes.
              </p>
            </div>
          )}

          {/* Action Footer of Drawer */}
          {selectedPoi && onNavigate && (
            <div className="pt-6 mt-6 border-t border-stone-200 flex items-center gap-3">
              {selectedPoi.id === 'memorial' ? (
                <button
                  onClick={() => onNavigate('museum')}
                  className="w-full py-2.5 px-4 rounded-xl bg-village-red hover:bg-red-700 text-white text-xs font-semibold text-center transition-colors"
                >
                  Explorer le Musée des Martyrs
                </button>
              ) : selectedPoi.id === 'tri-ecologique' ? (
                <button
                  onClick={() => onNavigate('rules')}
                  className="w-full py-2.5 px-4 rounded-xl bg-village-green hover:bg-emerald-700 text-white text-xs font-semibold text-center transition-colors"
                >
                  Consulter la Charte Écologique
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('about')}
                  className="w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold text-center transition-colors"
                >
                  Lire l'Histoire Complète du Village
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Horizontal Sites Carousel / Quick Selector */}
      <div className="p-6 bg-white border-t border-stone-200">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 font-sans">
            Tous les lieux répertoriés ({filteredPois.length} sites)
          </span>
          <span className="text-xs text-stone-400">
            Cliquez pour situer sur le plan
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {filteredPois.map((poi, idx) => {
            const isSelected = selectedPoi?.id === poi.id;
            const catStyle = CATEGORY_STYLES[poi.category];
            return (
              <button
                key={poi.id}
                onClick={() => handleSelectPoi(poi)}
                className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-stone-900 text-white border-stone-900 shadow-sm scale-102'
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-800 border-stone-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono font-bold opacity-60">0{idx + 1}</span>
                    <span 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: catStyle.pinBg }}
                    />
                  </div>
                  <h5 className="text-xs font-bold leading-snug line-clamp-2">
                    {poi.name}
                  </h5>
                </div>
                <span className={`text-[9px] mt-2 block truncate ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                  {poi.category.split('&')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Archive Viewer Modal for Cadastre 1893 */}
      <ArchiveViewerModal
        archive={HISTORICAL_ARCHIVES[0]}
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
      />
    </div>
  );
};

export default VillageMap;

import React, { useState, useRef, useEffect } from 'react';
import { HistoricalArchive } from '../types';

interface ArchiveViewerModalProps {
  archive: HistoricalArchive | null;
  isOpen: boolean;
  onClose: () => void;
}

const ArchiveViewerModal: React.FC<ArchiveViewerModalProps> = ({ archive, isOpen, onClose }) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [activeTab, setActiveTab] = useState<'map' | 'context'>('map');

  const containerRef = useRef<HTMLDivElement>(null);

  // Reset zoom & pan on open
  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setActiveTab('map');
    }
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const zoomIn = () => setZoom(z => Math.min(3.5, z + 0.35));
  const zoomOut = () => {
    setZoom(z => {
      const next = Math.max(1, z - 0.35);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  if (!isOpen || !archive) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-6xl h-[92vh] max-h-[900px] bg-white rounded-3xl shadow-2xl border border-stone-300 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 rounded bg-village-yellow text-stone-900 text-[10px] font-black uppercase tracking-wider shrink-0 font-sans">
              Archive {archive.year}
            </span>
            <div className="truncate">
              <h2 className="text-base sm:text-lg font-display font-bold text-white truncate">
                {archive.title}
              </h2>
              <p className="text-xs text-stone-400 font-sans truncate">
                {archive.frenchTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Tab switch for mobile */}
            <div className="sm:hidden flex bg-stone-800 rounded-lg p-0.5 text-xs">
              <button
                onClick={() => setActiveTab('map')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  activeTab === 'map' ? 'bg-stone-700 text-white' : 'text-stone-400'
                }`}
              >
                Plan
              </button>
              <button
                onClick={() => setActiveTab('context')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  activeTab === 'context' ? 'bg-stone-700 text-white' : 'text-stone-400'
                }`}
              >
                Notice
              </button>
            </div>

            <a
              href={archive.imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              download="plan_iguersafene_1893.png"
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors"
              title="Télécharger l'image en haute résolution"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </a>

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors"
              title="Fermer (Échap)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Body: Map Viewer & Historical Sidebar */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 bg-stone-950">
          {/* Main Visualizer (8 cols on Desktop) */}
          <div 
            className={`lg:col-span-8 relative bg-stone-950 overflow-hidden flex items-center justify-center ${
              activeTab === 'map' ? 'block' : 'hidden sm:block'
            }`}
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
          >
            <div 
              className="w-full h-full flex items-center justify-center p-4 transition-transform duration-75 select-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center'
              }}
            >
              <img
                src={archive.imageUrl}
                alt={archive.title}
                className="max-w-full max-h-full object-contain shadow-2xl rounded-sm pointer-events-none"
              />
            </div>

            {/* Floating Zoom Toolbar */}
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-stone-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-stone-700 text-white text-xs shadow-lg">
              <button
                onClick={zoomOut}
                disabled={zoom <= 1}
                className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-sm font-bold disabled:opacity-40 transition-colors"
                title="Dézoomer"
              >
                −
              </button>
              <span className="font-mono px-2 text-[11px] text-stone-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={zoomIn}
                disabled={zoom >= 3.5}
                className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-sm font-bold disabled:opacity-40 transition-colors"
                title="Zoomer"
              >
                +
              </button>
              <div className="w-px h-4 bg-stone-700 mx-1" />
              <button
                onClick={resetZoom}
                className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-[10px] font-sans font-medium transition-colors"
                title="Recentrer"
              >
                100%
              </button>
            </div>

            {/* Hint Badge */}
            {zoom > 1 && (
              <div className="absolute top-4 left-4 z-20 bg-stone-900/80 backdrop-blur-xs px-2.5 py-1 rounded-md text-[10px] text-stone-300 font-sans border border-stone-800">
                Glissez la souris pour explorer les détails du cadastre
              </div>
            )}
          </div>

          {/* Historical & Curatorial Sidebar (4 cols on Desktop) */}
          <div 
            className={`lg:col-span-4 bg-stone-50 border-t lg:border-t-0 lg:border-l border-stone-200 p-6 sm:p-7 overflow-y-auto ${
              activeTab === 'context' ? 'block' : 'hidden sm:block'
            }`}
          >
            <div className="space-y-6">
              {/* Notice Title */}
              <div>
                <span className="text-[10px] uppercase tracking-widest text-village-blue font-bold block mb-1 font-sans">
                  Notice Historique Officielle
                </span>
                <h3 className="text-xl font-display font-bold text-stone-900 leading-tight">
                  Le Sénatus-Consulte de 1893 & Le Douar Idjeur
                </h3>
                <p className="text-xs text-stone-500 font-sans mt-1">
                  Délimitation de la Tribu des Beni-Idjeur Djebel
                </p>
              </div>

              {/* Description */}
              <div className="text-xs sm:text-sm text-stone-700 font-light leading-relaxed space-y-3">
                <p>
                  Ce plan manuscrit d'époque constitue <strong>l'acte cartographique fondateur</strong> de la délimitation foncière moderne de notre région sous le régime du Sénatus-Consulte.
                </p>
                <p>
                  Il établit avec une minutie remarquable le périmètre communal du <strong>Douar Idjeur</strong>, intégrant le <strong>Canton d'Iguersafene</strong> (mentionné à l'encre rouge sous son orthographe historique <em>« Canton de Iguersafen »</em>), adossé aux crêtes d'Akfadou et entouré des cantons de Tala Kélan et Mahagga.
                </p>
              </div>

              {/* Cantons Box */}
              {archive.cantonsIncluded && (
                <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-2 font-sans">
                    Cantons Relevés sur le Plan
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {archive.cantonsIncluded.map((c, i) => (
                      <span 
                        key={i}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                          c.includes('Iguersafene') 
                            ? 'bg-village-red/10 text-village-red border border-village-red/20' 
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata Table */}
              <div className="space-y-2 pt-2 border-t border-stone-200 text-xs">
                {archive.details.map((d, idx) => (
                  <div key={idx} className="flex justify-between py-1.5 border-b border-stone-100 last:border-none">
                    <span className="text-stone-500 font-light">{d.label}</span>
                    <span className="font-medium text-stone-900 text-right max-w-[55%]">{d.value}</span>
                  </div>
                ))}
              </div>

              {/* Cultural Quote / Meaning */}
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 font-serif italic leading-relaxed">
                « Conserver ce plan dans les archives d'Iguersafene, c'est préserver la mémoire de chaque colline, ruisseau et sentier que nos aïeux ont défendu au fil des siècles. »
              </div>

              {/* Signatures */}
              {archive.keyFiguresOrSignatures && (
                <div className="text-[11px] text-stone-500 font-light border-t border-stone-200 pt-3">
                  <span className="font-semibold text-stone-700 block mb-0.5">Authentification :</span>
                  {archive.keyFiguresOrSignatures}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArchiveViewerModal;

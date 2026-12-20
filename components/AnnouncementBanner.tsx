import React, { useState } from 'react';
import { useVillageData } from '../services/dataStore';
import { Page } from '../types';
import FormattedContent from './FormattedContent';

interface AnnouncementBannerProps {
  onNavigate?: (page: Page) => void;
}

const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({ onNavigate }) => {
  const { announcements } = useVillageData();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter active announcements
  const activeAnnouncements = announcements.filter(
    a => a.isActive && !dismissedIds.includes(a.id)
  );

  if (activeAnnouncements.length === 0) return null;

  const current = activeAnnouncements[0];
  const isUrgent = current.priority === 'high' || current.category === 'Urgent';

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds(prev => [...prev, current.id]);
  };

  return (
    <div className={`w-full border-b transition-colors ${
      isUrgent 
        ? 'bg-amber-500/10 border-amber-500/30 text-amber-950' 
        : 'bg-stone-100 border-stone-200 text-stone-900'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <div 
            className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1"
            onClick={() => setExpandedId(expandedId === current.id ? null : current.id)}
          >
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
              isUrgent ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-white'
            }`}>
              {current.category}
            </span>

            <span className="font-semibold truncate">
              {current.title}
            </span>

            <span className="text-stone-500 hidden md:inline truncate font-light">
              — {current.content}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setExpandedId(expandedId === current.id ? null : current.id)}
              className="text-[11px] font-medium underline hover:text-stone-700 transition-colors hidden sm:inline"
            >
              {expandedId === current.id ? 'Réduire' : 'Détails'}
            </button>

            {onNavigate && (
              <button
                onClick={() => onNavigate('admin')}
                className="text-[10px] text-stone-500 hover:text-stone-900 px-1.5 py-0.5 rounded hover:bg-black/5 transition-colors hidden lg:inline"
                title="Gérer les informations dans l'Espace Admin"
              >
                Gérer
              </button>
            )}

            <button
              onClick={handleDismiss}
              className="p-1 rounded text-stone-400 hover:text-stone-700 hover:bg-black/5 transition-colors"
              title="Masquer cette annonce"
              aria-label="Fermer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Expanded Drawer Details */}
        {expandedId === current.id && (
          <div className="mt-2.5 pt-2.5 border-t border-black/10 text-xs text-stone-700 font-light leading-relaxed animate-in fade-in duration-150">
            <div className="mb-2">
              <FormattedContent content={current.content} />
            </div>
            <div className="flex items-center gap-3 text-[11px] text-stone-500 font-mono">
              <span>Publié le : {new Date(current.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              {current.author && <span>· Émetteur : {current.author}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnouncementBanner;

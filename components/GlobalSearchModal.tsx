import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Page } from '../types';
import { NAV_ITEMS, VILLAGE_POIS, HISTORICAL_ARCHIVES } from '../constants';
import { useVillageData } from '../services/dataStore';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: Page, id?: string) => void;
}

export type SearchFilterType = 'all' | 'articles' | 'pages' | 'places' | 'archives';

interface SearchResultItem {
  id: string;
  type: 'article' | 'page' | 'place' | 'archive';
  title: string;
  subtitle?: string;
  description: string;
  meta: string;
  badge: string;
  badgeColor: string;
  targetPage: Page;
  targetId?: string;
}

// Detailed keywords and descriptions for site pages
const PAGE_DETAILS: Record<Page, { description: string; keywords: string[] }> = {
  home: {
    description: "Portail officiel d'Iguersafene, diaporama cinématique, actualités à la une et découverte du village.",
    keywords: ["accueil", "presentation", "diaporama", "village", "piliers", "introduction"]
  },
  map: {
    description: "Carte interactive, plan topographique illustré et vue satellite des 8 hauts lieux culturels et historiques.",
    keywords: ["carte", "plan", "gps", "satellite", "topographie", "monuments", "geographie", "altitude", "sites"]
  },
  about: {
    description: "Histoire séculaire, Tajmaât, résistance de 1854 à 1962, présidents du village et associations.",
    keywords: ["histoire", "tajmaat", "origines", "koukou", "mokrani", "fatma n soumer", "presidents", "ithran", "tiwizi", "csi", "associations"]
  },
  museum: {
    description: "Mémorial et musée digital des 99 martyrs du bombardement tragique du 4 décembre 1957.",
    keywords: ["musee", "martyrs", "memorial", "guerre", "1957", "zone rouge", "akfadou", "liberation", "recueillement"]
  },
  news: {
    description: "Journal du village, communiqués officiels, vie communautaire, traditions et initiatives écologiques.",
    keywords: ["actualites", "journal", "articles", "vie du village", "communiques", "culture", "lweziaa"]
  },
  'news-detail': {
    description: "Lecture détaillée d'un article du journal du village.",
    keywords: ["article", "detail", "lecture"]
  },
  events: {
    description: "Agenda des festivités, Tiwizi, fête du village, Yennayer et tournois sportifs inter-quartiers.",
    keywords: ["evenements", "agenda", "fete", "tournoi", "yennayer", "calendrier", "reunion"]
  },
  gallery: {
    description: "Médiathèque photographique : paysages du Djurdjura, ruelles fleuries et patrimoine.",
    keywords: ["photos", "galerie", "images", "paysages", "mediatheque", "akfadou"]
  },
  video: {
    description: "Archives audiovisuelles et vidéos promotionnelles du village d'Iguersafene.",
    keywords: ["videos", "archives", "films", "reportages"]
  },
  rules: {
    description: "Règlement intérieur, charte de l'environnement, plan local d'urbanisme (PLU) et formulaires.",
    keywords: ["reglements", "charte", "urbanisme", "plu", "environnement", "dechets", "tri", "lois", "social"]
  },
  contact: {
    description: "Formulaire de contact avec le comité du village, secrétariat et services communautaires.",
    keywords: ["contact", "mairie", "comite", "formulaire", "message", "secretariat"]
  },
  admin: {
    description: "Espace administrateur : publication, modification et suppression des articles, photos et communiqués (CRUD).",
    keywords: ["admin", "administration", "publier", "gestion", "crud", "modifier", "supprimer", "nouveau", "photos", "articles"]
  }
};

// Helper for accent-insensitive search
const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
};

const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const { articles } = useVillageData();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilterType>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setFilter('all');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Build searchable index and perform matching
  const results = useMemo(() => {
    const q = normalizeText(query.trim());
    const items: SearchResultItem[] = [];

    // 1. Index Articles
    if (filter === 'all' || filter === 'articles') {
      articles.forEach(article => {
        const titleNorm = normalizeText(article.title);
        const summaryNorm = normalizeText(article.summary);
        const categoryNorm = normalizeText(article.category);
        const tagsNorm = article.tags.map(t => normalizeText(t)).join(' ');
        const contentNorm = normalizeText(article.content.slice(0, 300));

        const matches = !q || 
          titleNorm.includes(q) || 
          summaryNorm.includes(q) || 
          categoryNorm.includes(q) || 
          tagsNorm.includes(q) ||
          contentNorm.includes(q);

        if (matches) {
          items.push({
            id: `article-${article.id}`,
            type: 'article',
            title: article.title,
            subtitle: `Publié le ${new Date(article.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
            description: article.summary,
            meta: article.category,
            badge: 'Actualité',
            badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            targetPage: 'news-detail',
            targetId: article.id
          });
        }
      });
    }

    // 2. Index Pages
    if (filter === 'all' || filter === 'pages') {
      NAV_ITEMS.forEach(nav => {
        const pageKey = nav.id;
        const details = PAGE_DETAILS[pageKey] || { description: '', keywords: [] };
        const labelNorm = normalizeText(nav.label);
        const descNorm = normalizeText(details.description);
        const kwNorm = details.keywords.map(k => normalizeText(k)).join(' ');

        const matches = !q || 
          labelNorm.includes(q) || 
          descNorm.includes(q) || 
          kwNorm.includes(q);

        if (matches) {
          items.push({
            id: `page-${nav.id}`,
            type: 'page',
            title: nav.label,
            subtitle: "Rubrique du portail",
            description: details.description,
            meta: `Section ${nav.label}`,
            badge: 'Page',
            badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
            targetPage: nav.id
          });
        }
      });
    }

    // 3. Index Places & Heritage
    if (filter === 'all' || filter === 'places') {
      VILLAGE_POIS.forEach(poi => {
        const nameNorm = normalizeText(poi.name);
        const kabyleNorm = poi.kabyleName ? normalizeText(poi.kabyleName) : '';
        const descNorm = normalizeText(poi.shortDescription);
        const histNorm = normalizeText(poi.historicalContext.slice(0, 200));
        const tagsNorm = poi.tags.map(t => normalizeText(t)).join(' ');

        const matches = !q || 
          nameNorm.includes(q) || 
          kabyleNorm.includes(q) || 
          descNorm.includes(q) || 
          histNorm.includes(q) ||
          tagsNorm.includes(q);

        if (matches) {
          items.push({
            id: `place-${poi.id}`,
            type: 'place',
            title: poi.name,
            subtitle: poi.kabyleName || poi.category,
            description: poi.shortDescription,
            meta: poi.altitude ? `Alt. ${poi.altitude}` : poi.category,
            badge: 'Lieu',
            badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
            targetPage: 'map',
            targetId: poi.id
          });
        }
      });
    }

    // 4. Index Historical Archives
    if (filter === 'all' || filter === 'archives') {
      HISTORICAL_ARCHIVES.forEach(archive => {
        const titleNorm = normalizeText(archive.title);
        const frenchTitleNorm = normalizeText(archive.frenchTitle);
        const descNorm = normalizeText(archive.description);
        const histNorm = normalizeText(archive.historicalContext);
        const cantonsNorm = (archive.cantonsIncluded || []).map(c => normalizeText(c)).join(' ');

        const matches = !q || 
          titleNorm.includes(q) || 
          frenchTitleNorm.includes(q) || 
          descNorm.includes(q) || 
          histNorm.includes(q) ||
          cantonsNorm.includes(q) ||
          q.includes('1893') ||
          q.includes('senatus') ||
          q.includes('plan') ||
          q.includes('cadastre') ||
          q.includes('archive');

        if (matches) {
          items.push({
            id: `archive-${archive.id}`,
            type: 'archive',
            title: `${archive.title} (${archive.year})`,
            subtitle: archive.frenchTitle,
            description: archive.description,
            meta: `Fonds ${archive.year} · Douar Idjeur`,
            badge: 'Archive 1893',
            badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
            targetPage: 'about',
            targetId: archive.id
          });
        }
      });
    }

    return items;
  }, [query, filter, articles]);

  // Adjust selected index on query/filter changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, filter]);

  // Keyboard navigation inside results
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(idx => (idx + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(idx => (idx - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = results[selectedIndex];
      if (item) {
        handleSelectItem(item);
      }
    }
  };

  const handleSelectItem = (item: SearchResultItem) => {
    onNavigate(item.targetPage, item.targetId);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4 pb-8 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-stone-200 flex items-center gap-3 bg-white">
          <svg 
            className="w-5 h-5 text-stone-400 shrink-0" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un article, une page, un lieu..."
            className="w-full text-base sm:text-lg bg-transparent text-stone-900 placeholder-stone-400 focus:outline-hidden font-sans"
          />

          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors shrink-0"
              title="Effacer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          <button
            onClick={onClose}
            className="hidden sm:inline-flex px-2 py-1 text-[11px] font-mono text-stone-500 bg-stone-100 border border-stone-200 rounded-md shrink-0"
          >
            ÉCHAP
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2 overflow-x-auto text-xs">
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'all', label: 'Tout' },
              { id: 'articles', label: 'Articles d\'actualité' },
              { id: 'archives', label: 'Archives (1893)' },
              { id: 'pages', label: 'Pages' },
              { id: 'places', label: 'Lieux du village' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as SearchFilterType)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-stone-400 font-sans shrink-0 hidden sm:inline">
            {results.length} {results.length > 1 ? 'résultats' : 'résultat'}
          </span>
        </div>

        {/* Results List */}
        <div ref={listRef} className="overflow-y-auto p-3 space-y-1.5 flex-1 divide-y divide-stone-100">
          {results.length > 0 ? (
            results.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`p-3.5 rounded-xl cursor-pointer transition-colors flex items-start gap-3.5 ${
                    isSelected ? 'bg-stone-100 text-stone-900' : 'hover:bg-stone-50 text-stone-800'
                  }`}
                >
                  {/* Icon Indicator */}
                  <div className="w-9 h-9 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 mt-0.5 border border-stone-200">
                    {item.type === 'article' ? (
                      <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/></svg>
                    ) : item.type === 'archive' ? (
                      <svg className="w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>
                    ) : item.type === 'place' ? (
                      <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    ) : (
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                      {item.meta && (
                        <span className="text-xs text-stone-500 font-sans">
                          {item.meta}
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-stone-900 truncate">
                      {item.title}
                    </h4>

                    {item.subtitle && (
                      <p className="text-xs text-stone-500 font-sans mb-1">
                        {item.subtitle}
                      </p>
                    )}

                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed font-light">
                      {item.description}
                    </p>
                  </div>

                  {/* Action arrow */}
                  <div className="text-stone-400 group-hover:text-stone-700 self-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <p className="text-sm font-semibold text-stone-800 mb-1">
                Aucun résultat pour « {query} »
              </p>
              <p className="text-xs text-stone-500 max-w-sm mx-auto mb-4">
                Vérifiez l'orthographe ou essayez un terme plus général comme un nom de quartier ou un thème.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-stone-600">
                <span className="text-stone-400">Suggestions :</span>
                {['Tajmaât', 'Tiwizi', 'Martyrs', 'Tri écologique', 'Tapis', 'Akfadou', 'Règlement'].map(sug => (
                  <button
                    key={sug}
                    onClick={() => setQuery(sug)}
                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-md text-stone-700 font-medium transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500 font-sans">
          <div className="flex items-center gap-4">
            <span><kbd className="font-mono bg-stone-200 px-1 py-0.5 rounded text-[10px] text-stone-700">↑↓</kbd> Naviguer</span>
            <span><kbd className="font-mono bg-stone-200 px-1 py-0.5 rounded text-[10px] text-stone-700">Entrée</kbd> Ouvrir</span>
            <span><kbd className="font-mono bg-stone-200 px-1 py-0.5 rounded text-[10px] text-stone-700">Échap</kbd> Fermer</span>
          </div>
          <span>Iguersafene · Village du Monde</span>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;

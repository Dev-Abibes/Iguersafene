
import React, { useState, useMemo } from 'react';
import { useVillageData } from '../services/dataStore';

interface NewsProps {
  onSelectNews: (id: string) => void;
}

const ITEMS_PER_PAGE = 10;

const News: React.FC<NewsProps> = ({ onSelectNews }) => {
  const { articles } = useVillageData();
  const [currentPage, setCurrentPage] = useState(1);

  // Tri des articles par date décroissante (le plus récent en premier)
  const sortedNews = useMemo(() => {
    return [...articles].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [articles]);

  // Calcul de la pagination
  const totalPages = Math.ceil(sortedNews.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentNews = sortedNews.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="animate-in fade-in duration-500 py-12 px-4 max-w-7xl mx-auto">
      <div className="mb-16 text-center md:text-left border-b border-gray-100 pb-12">
        <h1 className="text-4xl md:text-6xl font-bold font-display mb-6 text-gray-900">Le Journal d'Iguersafene</h1>
        <p className="text-gray-500 max-w-2xl text-lg font-light leading-relaxed">
          Suivez la vie quotidienne, les projets et les grands moments de solidarité de notre village. 
          Les articles sont classés par ordre chronologique.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {currentNews.map((n) => (
          <article 
            key={n.id} 
            onClick={() => onSelectNews(n.id)}
            className="bg-white rounded-2xl overflow-hidden border border-stone-200 hover:border-stone-300 hover:shadow-md transition-all group flex flex-col cursor-pointer justify-between"
          >
            <div>
              <div className="h-56 relative overflow-hidden bg-stone-100">
                <img 
                  src={n.image} 
                  alt={n.title} 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500" 
                />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 font-sans">
                  <span>{new Date(n.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-stone-800">{n.category}</span>
                </div>
                <h2 className="text-xl font-bold mb-2 text-stone-900 group-hover:text-village-blue transition-colors line-clamp-2 leading-snug font-display">
                  {n.title}
                </h2>
                <p className="text-stone-600 text-xs sm:text-sm line-clamp-3 leading-relaxed font-light">
                  {n.summary}
                </p>
              </div>
            </div>
            <div className="px-6 pb-6 pt-2">
              <span className="text-village-blue text-xs font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Lire l'article</span>
                <span>→</span>
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-20 flex justify-center items-center space-x-2">
          <button 
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="w-12 h-12 rounded-2xl flex items-center justify-center border border-gray-200 text-gray-500 hover:bg-village-blue hover:text-white transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
          </button>
          
          <div className="flex space-x-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => goToPage(page)}
                className={`w-12 h-12 rounded-2xl text-sm font-black transition-all ${
                  currentPage === page 
                    ? 'bg-village-blue text-white shadow-xl shadow-village-blue/20 scale-110' 
                    : 'bg-white text-gray-400 hover:bg-gray-50 border border-gray-100'
                }`}
              >
                {page}
              </button>
            ))}
          </div>

          <button 
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="w-12 h-12 rounded-2xl flex items-center justify-center border border-gray-200 text-gray-500 hover:bg-village-blue hover:text-white transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
      )}

      <div className="mt-20 text-center">
        <p className="text-gray-400 text-xs font-black uppercase tracking-[0.3em]">Fin du journal — Page {currentPage} sur {totalPages}</p>
      </div>
    </div>
  );
};

export default News;

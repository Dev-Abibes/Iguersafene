import React, { useState } from 'react';
import { DOCUMENTS, HISTORICAL_ARCHIVES } from '../constants';
import ArchiveViewerModal from '../components/ArchiveViewerModal';
import { HistoricalArchive } from '../types';

const Rules: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [selectedArchive, setSelectedArchive] = useState<HistoricalArchive | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const categories = ['Tous', 'Archive', 'Règlement', 'Arrêté', 'Formulaire'];

  const filteredDocs = DOCUMENTS.filter(doc => {
    if (selectedCategory === 'Tous') return true;
    return doc.category === selectedCategory;
  });

  const handleOpenDoc = (docId: string) => {
    if (docId === 'd-plan-1893') {
      setSelectedArchive(HISTORICAL_ARCHIVES[0]);
      setIsModalOpen(true);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12">
        <span className="text-xs uppercase tracking-widest text-village-blue font-bold block mb-2 font-sans">
          Patrimoine & Cadre Légal
        </span>
        <h1 className="text-4xl font-bold font-display mb-3 text-stone-900">Archives & Documents Officiels</h1>
        <p className="text-stone-600 max-w-2xl text-sm leading-relaxed font-light">
          Consultez et téléchargez les archives historiques, les règlements intérieurs, les arrêtés municipaux et le plan cadastral de 1893.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        {/* Categories Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-stone-50 p-6 rounded-2xl border border-stone-200">
            <h3 className="font-bold mb-4 text-stone-900 text-sm uppercase tracking-wider font-sans">Catégories</h3>
            <ul className="space-y-1.5">
              {categories.map(c => (
                <li key={c}>
                  <button 
                    onClick={() => setSelectedCategory(c)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                      selectedCategory === c
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {c} {c === 'Archive' && '(1893)'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="bg-stone-900 p-6 rounded-2xl text-white">
            <span className="text-[10px] font-bold uppercase tracking-wider text-village-yellow block mb-1">
              Fonds d'Archive
            </span>
            <h3 className="font-bold text-base mb-2 font-display">Plan Foncier de 1893</h3>
            <p className="text-xs text-stone-300 mb-4 leading-relaxed font-light">
              Le cadastre du Sénatus-Consulte de la Tribu des Beni-Idjeur Djebel est désormais numérisé et consultable en haute résolution.
            </p>
            <button 
              onClick={() => {
                setSelectedArchive(HISTORICAL_ARCHIVES[0]);
                setIsModalOpen(true);
              }}
              className="w-full py-2.5 bg-village-yellow text-stone-950 rounded-xl font-bold text-xs hover:bg-amber-400 transition-colors"
            >
              Examiner le Plan 1893
            </button>
          </div>
        </div>

        {/* Documents List */}
        <div className="lg:col-span-3 space-y-4">
          {filteredDocs.map(doc => {
            const isPlan1893 = doc.id === 'd-plan-1893';
            return (
              <div 
                key={doc.id} 
                onClick={() => isPlan1893 && handleOpenDoc(doc.id)}
                className={`p-6 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                  isPlan1893 
                    ? 'bg-amber-50/40 border-amber-200 hover:border-amber-400 hover:shadow-md cursor-pointer' 
                    : 'bg-white border-stone-200 hover:border-village-green'
                }`}
              >
                <div className="flex items-start space-x-5">
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isPlan1893 
                      ? 'bg-amber-100 text-amber-800 group-hover:bg-amber-200' 
                      : 'bg-stone-100 text-village-blue group-hover:bg-village-green group-hover:text-white'
                  }`}>
                    {isPlan1893 ? (
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-stone-900 group-hover:text-stone-950 text-base">
                        {doc.title}
                      </h3>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${
                        isPlan1893 ? 'bg-amber-200 text-amber-900' : 'bg-stone-100 text-stone-600'
                      }`}>
                        {doc.type}
                      </span>
                      {doc.era && (
                        <span className="text-[10px] text-stone-500 font-mono">
                          {doc.era}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-stone-600 mb-2 leading-relaxed font-light">
                      {doc.description}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-stone-400 font-sans">
                      <span>Date : {new Date(doc.date).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      <span>·</span>
                      <span>Taille : {doc.size}</span>
                      {isPlan1893 && (
                        <>
                          <span>·</span>
                          <span className="text-amber-800 font-semibold">Canton d'Iguersafene relevé</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {isPlan1893 ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDoc(doc.id);
                      }}
                      className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-amber-600 transition-colors shadow-xs"
                    >
                      Examiner le plan
                    </button>
                  ) : (
                    <button className="p-3 bg-stone-100 text-stone-800 rounded-full hover:bg-village-green hover:text-white transition-all transform hover:scale-105">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Archive Viewer Modal */}
      <ArchiveViewerModal
        archive={selectedArchive}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default Rules;

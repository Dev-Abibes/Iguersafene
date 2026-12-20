import React from 'react';
import { Page } from '../types';
import VillageMap from '../components/VillageMap';

interface VillageMapPageProps {
  onNavigate: (page: Page, id?: string) => void;
}

const VillageMapPage: React.FC<VillageMapPageProps> = ({ onNavigate }) => {
  return (
    <div className="animate-in fade-in duration-500 py-10 bg-stone-100 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb / Top Banner */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 font-sans">
            <button 
              onClick={() => onNavigate('home')} 
              className="hover:text-stone-900 transition-colors"
            >
              Accueil
            </button>
            <span>/</span>
            <span className="text-stone-900 font-medium">Carte Interactive</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-stone-900 tracking-tight">
            Plan & Lieux de Mémoire d'Iguersafene
          </h1>
          <p className="text-stone-600 text-sm sm:text-base font-light max-w-3xl mt-2 leading-relaxed">
            Localisation et mémoire des 8 sites emblématiques du village. Naviguez entre le plan topographique traditionnel et la vue satellite pour explorer Tajmaât, les fontaines séculaires, le mémorial du 4 décembre 1957 et la forêt d'Akfadou.
          </p>
        </div>

        {/* The Interactive Map Component */}
        <VillageMap onNavigate={onNavigate} />

        {/* Guided Historical Paths & Walks Section */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-stone-200">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-village-red flex items-center justify-center font-bold mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <h3 className="text-base font-display font-bold text-stone-900 mb-1">
              Sentier de la Mémoire (1957)
            </h3>
            <p className="text-xs text-stone-600 font-light leading-relaxed">
              Circuit guidé reliant la place de Tajmaât au haut mémorial d'Agni n Yimeɣrasen, retraçant le courage des villageois lors du bombardement historique.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-village-green flex items-center justify-center font-bold mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/></svg>
            </div>
            <h3 className="text-base font-display font-bold text-stone-900 mb-1">
              Circuit Écologique & Sources
            </h3>
            <p className="text-xs text-stone-600 font-light leading-relaxed">
              Parcours des ruelles fleuries, découverte du tri sélectif à la source et halte à la grande fontaine ancestrale de Tala n Wadda.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-village-blue flex items-center justify-center font-bold mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
            </div>
            <h3 className="text-base font-display font-bold text-stone-900 mb-1">
              Randonnée vers l'Akfadou
            </h3>
            <p className="text-xs text-stone-600 font-light leading-relaxed">
              Sentier de crête montant vers la forêt primaire des cèdres et chênes zéens, ancien poste de commandement de la Wilaya III.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VillageMapPage;

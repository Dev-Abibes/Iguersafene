import React from 'react';
import { Page } from '../types';

interface FooterProps {
  onNavigate: (page: Page) => void;
}

const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-stone-950 text-white pt-16 pb-12 border-t border-stone-800">
      {/* Berber Tricolor Accent Line */}
      <div className="h-1 w-full flex">
        <div className="flex-1 bg-village-blue"></div>
        <div className="flex-1 bg-village-green"></div>
        <div className="flex-1 bg-village-yellow"></div>
        <div className="flex-1 bg-village-red"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-12">
          {/* Brand & Mission (Columns 1-5) */}
          <div className="md:col-span-5 space-y-4">
            <div 
              className="flex items-center space-x-3 cursor-pointer group w-fit" 
              onClick={() => onNavigate('home')}
            >
              <div className="w-10 h-10 bg-village-red text-white rounded-lg flex items-center justify-center font-display font-bold text-xl shadow-md group-hover:scale-105 transition-transform">
                I
              </div>
              <div>
                <span className="text-2xl font-display font-bold tracking-tight block text-white group-hover:text-village-yellow transition-colors">
                  Iguersafene
                </span>
                <span className="text-xs uppercase tracking-widest text-stone-400 block font-sans">
                  Village du Monde · Kabylie
                </span>
              </div>
            </div>

            <p className="text-stone-400 text-sm leading-relaxed max-w-md pt-2">
              Perché à 890 mètres d'altitude en Haute Kabylie, Iguersafene est une référence de démocratie participative (Tajmaât), de solidarité villageoise (Tiwizi) et d'engagement écologique primé.
            </p>

            <div className="pt-2 flex items-center gap-3 text-xs text-stone-400 font-sans">
              <span className="px-2.5 py-1 rounded bg-stone-900 border border-stone-800 text-village-green font-medium">Village Écologique</span>
              <span className="px-2.5 py-1 rounded bg-stone-900 border border-stone-800 text-village-yellow font-medium">Tajmaât Millénaire</span>
              <span className="px-2.5 py-1 rounded bg-stone-900 border border-stone-800 text-village-blue font-medium">Forêt d'Akfadou</span>
            </div>
          </div>

          {/* Navigation Links (Columns 6-8) */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-300 mb-4 font-sans">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-400">
              <li>
                <button 
                  onClick={() => onNavigate('home')} 
                  className="hover:text-white transition-colors"
                >
                  Accueil
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('map')} 
                  className="hover:text-white transition-colors"
                >
                  Carte Interactive
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('news')} 
                  className="hover:text-white transition-colors"
                >
                  Actualités
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('about')} 
                  className="hover:text-white transition-colors"
                >
                  À Propos & Histoire
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('museum')} 
                  className="hover:text-white transition-colors"
                >
                  Musée des Martyrs
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('events')} 
                  className="hover:text-white transition-colors"
                >
                  Événements
                </button>
              </li>
            </ul>
          </div>

          {/* Patrimoine & Découverte (Columns 9-12) */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-300 mb-4 font-sans">
              Patrimoine & Citoyenneté
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-400">
              <li>
                <button 
                  onClick={() => onNavigate('gallery')} 
                  className="hover:text-white transition-colors"
                >
                  Galerie Photos
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('video')} 
                  className="hover:text-white transition-colors"
                >
                  Archives Vidéos
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('rules')} 
                  className="hover:text-white transition-colors"
                >
                  Règlement Intérieur & Urbanisme
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('contact')} 
                  className="hover:text-white transition-colors"
                >
                  Formulaire & Mairie en ligne
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('admin')} 
                  className="hover:text-village-green transition-colors flex items-center gap-1.5 text-stone-300"
                >
                  <svg className="w-3.5 h-3.5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Espace Administration
                </button>
              </li>
            </ul>

            <div className="mt-6 p-4 rounded-xl bg-stone-900/80 border border-stone-800 text-xs text-stone-400">
              <span className="font-semibold text-stone-200 block mb-1">Devise du village :</span>
              « Afus deg fus, i lqis n tmurt » — Main dans la main pour le rayonnement de notre terre.
            </div>
          </div>
        </div>

        {/* Bottom Clean Bar */}
        <div className="pt-8 mt-8 border-t border-stone-800/80 flex flex-col sm:flex-row justify-between items-center text-xs text-stone-500 font-sans gap-4">
          <p>
            © {new Date().getFullYear()} Iguersafene · Village du Monde · Idjeur, Kabylie.
          </p>
          <div className="flex items-center gap-6">
            <button onClick={() => onNavigate('rules')} className="hover:text-stone-300 transition-colors">
              Règlements
            </button>
            <button onClick={() => onNavigate('about')} className="hover:text-stone-300 transition-colors">
              Histoire
            </button>
            <button onClick={() => onNavigate('contact')} className="hover:text-stone-300 transition-colors">
              Contact
            </button>
            <button onClick={() => onNavigate('admin')} className="hover:text-stone-300 transition-colors flex items-center gap-1 text-stone-400">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Admin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

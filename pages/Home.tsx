import React from 'react';
import { Page } from '../types';
import { useVillageData } from '../services/dataStore';
import HeroSlideshow from '../components/HeroSlideshow';

interface HomeProps {
  onNavigate: (page: Page, id?: string) => void;
}

const Home: React.FC<HomeProps> = ({ onNavigate }) => {
  const { articles } = useVillageData();
  // Select top 3 news for a clean, non-cluttered editorial display
  const featuredArticle = articles[0];
  const sideArticles = articles.slice(1, 3);

  return (
    <div className="animate-in fade-in duration-300">
      {/* 1. Diaporama en Mouvement (Présentation du village) */}
      <HeroSlideshow onNavigate={onNavigate} />

      {/* 2. Repères Clés en 4 Chiffres (Clarté & concision) */}
      <section className="bg-stone-50 border-b border-stone-200 py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="flex flex-col">
              <span className="text-2xl sm:text-3xl font-bold font-display text-village-green mb-1">
                N°1
              </span>
              <h3 className="text-sm font-semibold text-stone-900 mb-1">
                Village Écologique
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-light">
                Lauréat du prix Rabah Aïssat du village le plus propre de Tizi Ouzou.
              </p>
            </div>

            <div className="flex flex-col">
              <span className="text-2xl sm:text-3xl font-bold font-display text-village-yellow mb-1">
                890 m
              </span>
              <h3 className="text-sm font-semibold text-stone-900 mb-1">
                Altitude & Nature
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-light">
                Niché au pied du massif d'Akfadou, terre de sources pures et de chênes.
              </p>
            </div>

            <div className="flex flex-col">
              <span className="text-2xl sm:text-3xl font-bold font-display text-village-blue mb-1">
                Tajmaât
              </span>
              <h3 className="text-sm font-semibold text-stone-900 mb-1">
                Démocratie Directe
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-light">
                Assemblée séculaire où chaque citoyen prend part aux décisions.
              </p>
            </div>

            <div className="flex flex-col">
              <span className="text-2xl sm:text-3xl font-bold font-display text-village-red mb-1">
                99 Martyrs
              </span>
              <h3 className="text-sm font-semibold text-stone-900 mb-1">
                Mémoire Sacrée
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-light">
                Honneur éternel aux enfants du village tombés le 4 décembre 1957.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. L'Actualité du Village (3 articles phares, mise en page épurée) */}
      <section className="py-16 sm:py-20 bg-white" id="actualites">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10 pb-4 border-b border-stone-200">
            <div>
              <span className="text-xs uppercase tracking-widest text-village-blue font-semibold block mb-1 font-sans">
                Journal Communautaire
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-stone-900 tracking-tight">
                L'Actualité du Village
              </h2>
            </div>

            <button
              onClick={() => onNavigate('news')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-stone-900 hover:text-village-green transition-colors"
            >
              <span>Tout le journal</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Article Principal (7 cols) */}
            {featuredArticle && (
              <article 
                className="lg:col-span-7 group cursor-pointer bg-stone-50 rounded-2xl overflow-hidden border border-stone-200 hover:border-stone-300 transition-all flex flex-col justify-between"
                onClick={() => onNavigate('news-detail', featuredArticle.id)}
              >
                <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-stone-200">
                  <img
                    src={featuredArticle.image}
                    alt={featuredArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                  />
                </div>

                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Unboxed Metadata (Zero-pill) */}
                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 font-sans">
                      <span>{new Date(featuredArticle.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-stone-800">{featuredArticle.category}</span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-display font-bold text-stone-900 group-hover:text-village-blue transition-colors mb-3 leading-snug">
                      {featuredArticle.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-stone-600 line-clamp-3 leading-relaxed font-light mb-4">
                      {featuredArticle.summary}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-village-blue inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Lire l'article complet →
                  </span>
                </div>
              </article>
            )}

            {/* Deux Articles Secondaires (5 cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              {sideArticles.map(item => (
                <article
                  key={item.id}
                  onClick={() => onNavigate('news-detail', item.id)}
                  className="p-5 sm:p-6 bg-stone-50 rounded-2xl border border-stone-200 hover:border-stone-300 transition-all cursor-pointer group flex flex-col justify-between flex-1"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 font-sans">
                      <span>{new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-stone-800">{item.category}</span>
                    </div>

                    <h4 className="text-base sm:text-lg font-display font-bold text-stone-900 group-hover:text-village-blue transition-colors mb-2 leading-snug">
                      {item.title}
                    </h4>

                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed font-light mb-3">
                      {item.summary}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-village-blue inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Lire →
                  </span>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Carte du Village & Cadastre 1893 (Invitation claire et non encombrée) */}
      <section className="py-16 sm:py-20 bg-stone-900 text-white relative overflow-hidden" id="carte">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Context & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs uppercase tracking-widest text-village-yellow font-semibold block font-sans">
                Territoire & Histoire
              </span>

              <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white leading-tight">
                La Carte Interactive d'Iguersafene & Son Cadastre de 1893
              </h2>

              <p className="text-stone-300 text-sm sm:text-base font-light leading-relaxed">
                Explorez les 8 hauts lieux du village (Tajmaât, Mémorial des 99 Martyrs, la Grande Fontaine Tala, le centre de tri écologique, la forêt d'Akfadou) et comparez la géographie moderne avec le relevé manuscrit officiel de 1893 du <strong>Douar Idjeur</strong>.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => onNavigate('map')}
                  className="px-5 py-3 rounded-xl bg-village-green hover:bg-emerald-600 text-white font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  Explorer la Carte Interactive
                </button>

                <button
                  onClick={() => onNavigate('about')}
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm border border-white/20 transition-colors inline-flex items-center gap-2"
                >
                  <span>Voir le Plan de 1893</span>
                </button>
              </div>
            </div>

            {/* Visual Card / Teaser Preview */}
            <div className="lg:col-span-6">
              <div 
                onClick={() => onNavigate('map')}
                className="group relative rounded-2xl overflow-hidden border border-stone-700 bg-stone-950 cursor-pointer shadow-xl hover:border-village-yellow transition-all"
              >
                <img
                  src="/assets/aistudio/plan_ed8b795f.png"
                  alt="Plan Cadastral 1893 et Carte du Village"
                  className="w-full h-72 sm:h-88 object-contain bg-stone-950 p-2 group-hover:scale-102 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs bg-stone-900/90 backdrop-blur-md px-4 py-3 rounded-xl border border-stone-700">
                  <div>
                    <span className="font-semibold text-white block">8 Lieux Culturels & Cadastre 1893</span>
                    <span className="text-stone-400 text-[11px]">Cliquez pour ouvrir la carte interactive complète</span>
                  </div>
                  <span className="px-3 py-1 bg-village-green text-white rounded-lg font-semibold text-xs shrink-0 ml-3">
                    Ouvrir
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Tajmaât & Démocratie Participative (Essentiel) */}
      <section className="py-16 sm:py-20 bg-stone-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs uppercase tracking-widest text-village-green font-semibold block font-sans">
                Organisation Sociale
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-stone-900 tracking-tight">
                Tajmaât : L'Âme et la Voix du Village
              </h2>
              <p className="text-stone-600 text-sm sm:text-base font-light leading-relaxed">
                À Iguersafene, la Tajmaât est l'institution souveraine où se perpétue la démocratie directe kabyle. Dans le respect de la parole de chacun, les villageois y organisent les chantiers bénévoles (<em>Tiwizi</em>), la solidarité hivernale (<em>Lweziâa</em>) et la protection de l'environnement.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => onNavigate('about')}
                  className="text-xs sm:text-sm font-semibold text-village-green hover:text-emerald-700 inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Découvrir l'histoire complète du village</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-sm">
                <img
                  src="/src/assets/images/iguersafene_tajmaat_assembly_1794143440127.jpg"
                  alt="Tajmaât d'Iguersafene"
                  referrerPolicy="no-referrer"
                  className="w-full h-72 sm:h-80 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Accès Directs aux Espaces Dédiés (3 cartes simples) */}
      <section className="py-16 bg-white border-t border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div
              onClick={() => onNavigate('museum')}
              className="p-6 rounded-2xl bg-stone-50 border border-stone-200 hover:border-village-red/40 hover:bg-stone-100/60 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-semibold text-village-red uppercase tracking-wider block mb-2">
                  Mémoire
                </span>
                <h3 className="text-lg font-display font-bold text-stone-900 group-hover:text-village-red transition-colors mb-2">
                  Musée des 99 Martyrs
                </h3>
                <p className="text-xs text-stone-600 font-light leading-relaxed mb-4">
                  Recueillement et hommage aux 99 martyrs tombés lors du bombardement du 4 décembre 1957.
                </p>
              </div>
              <span className="text-xs font-semibold text-village-red">Consulter le mémorial →</span>
            </div>

            <div
              onClick={() => onNavigate('rules')}
              className="p-6 rounded-2xl bg-stone-50 border border-stone-200 hover:border-village-green/40 hover:bg-stone-100/60 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-semibold text-village-green uppercase tracking-wider block mb-2">
                  Archives & Lois
                </span>
                <h3 className="text-lg font-display font-bold text-stone-900 group-hover:text-village-green transition-colors mb-2">
                  Règlements & Plan 1893
                </h3>
                <p className="text-xs text-stone-600 font-light leading-relaxed mb-4">
                  Charte environnementale, règles d'urbanisme et plan cadastral historique du Sénatus-Consulte.
                </p>
              </div>
              <span className="text-xs font-semibold text-village-green">Voir les documents →</span>
            </div>

            <div
              onClick={() => onNavigate('gallery')}
              className="p-6 rounded-2xl bg-stone-50 border border-stone-200 hover:border-village-blue/40 hover:bg-stone-100/60 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-semibold text-village-blue uppercase tracking-wider block mb-2">
                  Patrimoine
                </span>
                <h3 className="text-lg font-display font-bold text-stone-900 group-hover:text-village-blue transition-colors mb-2">
                  Galerie Photos & Vidéos
                </h3>
                <p className="text-xs text-stone-600 font-light leading-relaxed mb-4">
                  Les ruelles fleuries, les paysages d'Akfadou et les festivités traditionnelles en images.
                </p>
              </div>
              <span className="text-xs font-semibold text-village-blue">Parcourir la galerie →</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

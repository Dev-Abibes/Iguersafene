import React, { useState, useRef } from 'react';
import FormattedContent from './FormattedContent';

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  label?: string;
  required?: boolean;
}

const VILLAGE_IMAGE_PRESETS = [
  {
    label: 'Panorama du village',
    url: '/src/assets/images/iguersafene_village_panorama_1794143439677.jpg',
    desc: 'Vue panoramique sur Iguersafene et les massifs de Haute Kabylie'
  },
  {
    label: 'Assemblée Tajmaât',
    url: '/src/assets/images/iguersafene_tajmaat_assembly_1794143440127.jpg',
    desc: 'Réunion démocratique de la Tajmaât d\'Iguersafene'
  },
  {
    label: 'Ruelles écologiques',
    url: '/src/assets/images/iguersafene_green_village_alley_1794143441661.jpg',
    desc: 'Ruelles pavées, embellissement floral et tri sélectif'
  },
  {
    label: 'Forêt d\'Akfadou',
    url: '/src/assets/images/iguersafene_akfadou_forest_1794143441555.jpg',
    desc: 'Sentiers préservés et chênes zéens de la forêt d\'Akfadou'
  },
  {
    label: 'Plan historique 1893',
    url: '/assets/aistudio/plan_ed8b795f.png',
    desc: 'Plan cadastral historique de 1893 - Douar Idjeur'
  }
];

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Rédigez votre texte ici...',
  rows = 8,
  label,
  required = false
}) => {
  const [activeTab, setActiveTab] = useState<'edit' | 'preview' | 'help'>('edit');
  
  // Link Modal State
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  // Image Modal State
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imageTab, setImageTab] = useState<'presets' | 'url' | 'upload'>('presets');
  const [imageCaption, setImageCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadError, setUploadError] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Focus textarea helper
  const focusEditor = () => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  /**
   * Surrounds selected text or inserts prefix/suffix
   */
  const wrapSelection = (prefix: string, suffix: string = prefix, defaultPlaceholder: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.slice(start, end);

    const replacement = selectedText 
      ? `${prefix}${selectedText}${suffix}` 
      : `${prefix}${defaultPlaceholder}${suffix}`;

    const newValue = value.slice(0, start) + replacement + value.slice(end);
    onChange(newValue);

    setTimeout(() => {
      textarea.focus();
      if (selectedText) {
        textarea.setSelectionRange(start + prefix.length, end + prefix.length);
      } else {
        const cursorPosition = start + prefix.length;
        const cursorEnd = cursorPosition + defaultPlaceholder.length;
        textarea.setSelectionRange(cursorPosition, cursorEnd);
      }
    }, 10);
  };

  /**
   * Inserts prefix at the beginning of each selected line (for headings, lists, quotes)
   */
  const insertLinePrefix = (prefix: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const beforeSelection = value.slice(0, start);
    const lineStart = beforeSelection.lastIndexOf('\n') + 1;

    const newValue = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    onChange(newValue);

    setTimeout(() => {
      textarea.focus();
      const newPos = start + prefix.length;
      textarea.setSelectionRange(newPos, end + prefix.length);
    }, 10);
  };

  /**
   * Keyboard shortcuts (Ctrl+B, Ctrl+I, Ctrl+K, Ctrl+M)
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        wrapSelection('**', '**', 'texte en gras');
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        wrapSelection('*', '*', 'texte en italique');
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        openLinkModal();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        openImageModal();
      }
    }
  };

  /**
   * Link Modal Handlers
   */
  const openLinkModal = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selected = value.slice(start, end);
      setLinkText(selected || '');
    } else {
      setLinkText('');
    }
    setLinkUrl('');
    setIsLinkModalOpen(true);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) return;

    let finalUrl = linkUrl.trim();
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://') && !finalUrl.startsWith('#') && !finalUrl.startsWith('/') && !finalUrl.startsWith('mailto:')) {
      finalUrl = 'https://' + finalUrl;
    }

    const displayText = linkText.trim() || finalUrl;
    const markdownLink = `[${displayText}](${finalUrl})`;

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = value.slice(0, start) + markdownLink + value.slice(end);
      onChange(newValue);
      setTimeout(() => {
        textarea.focus();
        const cursor = start + markdownLink.length;
        textarea.setSelectionRange(cursor, cursor);
      }, 10);
    } else {
      onChange(value + (value.endsWith(' ') || value === '' ? '' : ' ') + markdownLink);
    }

    setIsLinkModalOpen(false);
    setLinkText('');
    setLinkUrl('');
  };

  /**
   * Image Modal Handlers
   */
  const openImageModal = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selected = value.slice(start, end);
      setImageCaption(selected || '');
    } else {
      setImageCaption('');
    }
    setImageUrl(VILLAGE_IMAGE_PRESETS[0].url);
    setImageCaption(VILLAGE_IMAGE_PRESETS[0].desc);
    setImageTab('presets');
    setUploadError('');
    setIsImageModalOpen(true);
  };

  const handleInsertImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;

    const alt = imageCaption.trim() || 'Photo d\'illustration';
    const markdownImage = `\n\n![${alt}](${imageUrl.trim()})\n\n`;

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = value.slice(0, start) + markdownImage + value.slice(end);
      onChange(newValue);
      setTimeout(() => {
        textarea.focus();
        const cursor = start + markdownImage.length;
        textarea.setSelectionRange(cursor, cursor);
      }, 10);
    } else {
      onChange(value + (value.endsWith('\n') ? '' : '\n\n') + markdownImage);
    }

    setIsImageModalOpen(false);
    setImageUrl('');
    setImageCaption('');
    setUploadError('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP ou GIF).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setUploadError('Le fichier dépasse 8 Mo. Veuillez choisir une photo plus légère.');
      return;
    }

    setUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        if (!imageCaption) {
          const defaultCaption = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          setImageCaption(defaultCaption.charAt(0).toUpperCase() + defaultCaption.slice(1));
        }
      }
    };
    reader.onerror = () => {
      setUploadError('Erreur lors de la lecture du fichier.');
    };
    reader.readAsDataURL(file);
  };

  // Stats
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const charCount = value.length;

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-semibold text-stone-700">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          <span className="text-[11px] text-stone-400">
            {wordCount} {wordCount === 1 ? 'mot' : 'mots'} · {charCount} car.
          </span>
        </div>
      )}

      {/* Editor Card Container */}
      <div className="border border-stone-300 rounded-2xl bg-white overflow-hidden shadow-xs focus-within:border-stone-900 focus-within:ring-2 focus-within:ring-stone-900/10 transition-all">
        {/* Top Control Bar: Tabs + Toolbar */}
        <div className="bg-stone-50 border-b border-stone-200 p-2 flex flex-wrap items-center justify-between gap-2">
          {/* Action Tools */}
          <div className="flex items-center flex-wrap gap-1">
            {/* Bold */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                wrapSelection('**', '**', 'texte en gras');
              }}
              title="Gras (Ctrl+B) : **texte**"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <span className="font-serif text-sm font-black">B</span>
            </button>

            {/* Italic */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                wrapSelection('*', '*', 'texte en italique');
              }}
              title="Italique (Ctrl+I) : *texte*"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 italic text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <span className="font-serif text-sm font-semibold italic">I</span>
            </button>

            {/* Add Link */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                openLinkModal();
              }}
              title="Ajouter un lien hypertexte (Ctrl+K)"
              className="px-2 py-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center gap-1.5 font-medium transition-colors"
            >
              <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span>Lien</span>
            </button>

            {/* Add Image */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                openImageModal();
              }}
              title="Insérer une image avec légende (Ctrl+M)"
              className="px-2 py-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center gap-1.5 font-medium transition-colors bg-stone-100/60"
            >
              <svg className="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Image</span>
            </button>

            <span className="h-4 w-px bg-stone-300 mx-0.5"></span>

            {/* Heading 2 */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                insertLinePrefix('## ');
              }}
              title="Titre de section (## Titre)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs font-semibold flex items-center justify-center h-8 px-2 transition-colors"
            >
              <span>H2</span>
            </button>

            {/* Heading 3 */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                insertLinePrefix('### ');
              }}
              title="Sous-titre (### Sous-titre)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs font-semibold flex items-center justify-center h-8 px-2 transition-colors"
            >
              <span>H3</span>
            </button>

            <span className="h-4 w-px bg-stone-300 mx-0.5"></span>

            {/* Bullet List */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                insertLinePrefix('- ');
              }}
              title="Liste à puces (- Élément)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Numbered List */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                insertLinePrefix('1. ');
              }}
              title="Liste numérotée (1. Élément)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <span className="font-mono text-xs font-semibold">1.</span>
            </button>

            {/* Quote */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                insertLinePrefix('> ');
              }}
              title="Citation / Proverbe (> Texte)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </button>

            {/* Separator rule */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                wrapSelection('\n\n---\n\n', '', '');
              }}
              title="Séparateur horizontal (---)"
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-700 text-xs flex items-center justify-center w-8 h-8 transition-colors"
            >
              <span className="font-mono text-xs font-semibold">—</span>
            </button>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 bg-stone-200/80 p-0.5 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                focusEditor();
              }}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                activeTab === 'edit'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Édition
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 ${
                activeTab === 'preview'
                  ? 'bg-white text-emerald-800 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Aperçu</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('help')}
              className={`px-2 py-1 rounded-md transition-colors ${
                activeTab === 'help'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
              title="Guide des raccourcis et formatage"
            >
              ?
            </button>
          </div>
        </div>

        {/* Content Area according to active tab */}
        {activeTab === 'edit' && (
          <div className="relative">
            <textarea
              ref={textareaRef}
              rows={rows}
              required={required}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className="w-full p-3.5 text-sm font-sans text-stone-800 placeholder-stone-400 focus:outline-hidden leading-relaxed resize-y bg-transparent"
            />
            {/* Quick helper tip below */}
            <div className="px-3.5 py-1.5 bg-stone-50/70 border-t border-stone-100 flex flex-wrap items-center justify-between text-[11px] text-stone-500 gap-2">
              <span className="flex items-center gap-2">
                <span>Outils : <strong>Gras</strong>, <em>Italique</em>, <strong>Lien</strong>, et <strong>Image</strong>.</span>
              </span>
              <span className="font-mono text-[10px] text-stone-400">Ctrl+B · Ctrl+I · Ctrl+K · Ctrl+M</span>
            </div>
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="p-4 sm:p-6 min-h-[180px] max-h-[460px] overflow-y-auto bg-stone-50/40">
            {value.trim() ? (
              <div className="bg-white p-5 sm:p-7 rounded-2xl border border-stone-200/80 shadow-xs">
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 mb-4 block font-sans">
                  Rendu visuel sur le site :
                </span>
                <FormattedContent content={value} />
              </div>
            ) : (
              <div className="text-center py-10 text-stone-400 text-xs">
                Aucun contenu saisi. Rédigez du texte dans l'onglet « Édition » pour voir l'aperçu formaté ici.
              </div>
            )}
          </div>
        )}

        {activeTab === 'help' && (
          <div className="p-4 bg-stone-50 text-xs text-stone-600 space-y-3">
            <div className="font-semibold text-stone-800 border-b border-stone-200 pb-1">
              Guide rapide des mises en forme acceptées :
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 space-y-1">
                <span className="font-semibold text-stone-800 block text-[11px]">Images avec légende</span>
                <p className="font-mono text-[11px] text-blue-800">![Légende de la photo](https://...)</p>
                <p className="text-[10px] text-stone-500">Affiche une photo responsive avec cadre et légende centrée.</p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 space-y-1">
                <span className="font-semibold text-stone-800 block text-[11px]">Liens hypertextes</span>
                <p className="font-mono text-[11px] text-emerald-800">[Texte affiché](https://mon-lien.com)</p>
                <p className="text-[10px] text-stone-500">S'ouvre dans un nouvel onglet de façon sécurisée.</p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 space-y-1">
                <span className="font-semibold text-stone-800 block text-[11px]">Texte en gras & italique</span>
                <p className="font-mono text-[11px] text-emerald-800">**texte en gras**</p>
                <p className="font-mono text-[11px] text-emerald-800">*texte en italique*</p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 space-y-1">
                <span className="font-semibold text-stone-800 block text-[11px]">Titres, Listes & Citations</span>
                <p className="font-mono text-[11px] text-emerald-800">## Titre de section</p>
                <p className="font-mono text-[11px] text-emerald-800">- Élément de liste &nbsp;|&nbsp; &gt; Proverbe</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* MODAL / DIALOG D'INSERTION DE LIEN                       */}
      {/* ======================================================== */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-60 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
                <h3 className="text-sm font-bold text-stone-900 font-sans">
                  Insérer un lien hypertexte
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsLinkModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInsertLink} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Texte à afficher dans l'article
                </label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="ex: Consulter le règlement officiel"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Adresse URL de destination *
                </label>
                <input
                  type="text"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://exemple.org ou #rules"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono focus:outline-hidden focus:border-stone-900"
                  autoFocus
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-stone-400">Exemples rapides :</span>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('https://facebook.com')}
                    className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600"
                  >
                    Lien Web (https://)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('#rules')}
                    className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600"
                  >
                    Règlement interne (#rules)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('#contact')}
                    className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600"
                  >
                    Contact (#contact)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsLinkModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors shadow-xs"
                >
                  Insérer le Lien
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL / DIALOG D'INSERTION D'IMAGE                       */}
      {/* ======================================================== */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-60 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-sm font-bold text-stone-900 font-sans">
                  Insérer une image dans l'article
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Source Mode Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-xl mb-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setImageTab('presets')}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  imageTab === 'presets' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Médiathèque du Village
              </button>
              <button
                type="button"
                onClick={() => setImageTab('url')}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  imageTab === 'url' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Lien Web / URL
              </button>
              <button
                type="button"
                onClick={() => setImageTab('upload')}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  imageTab === 'upload' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Importer un Fichier
              </button>
            </div>

            <form onSubmit={handleInsertImage} className="space-y-4">
              {/* TAB 1: PRESETS */}
              {imageTab === 'presets' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-stone-700">
                    Choisir une photo du patrimoine villageois :
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 border border-stone-200 rounded-xl bg-stone-50">
                    {VILLAGE_IMAGE_PRESETS.map((preset, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setImageUrl(preset.url);
                          setImageCaption(preset.desc);
                        }}
                        className={`p-2 rounded-lg cursor-pointer border transition-all text-left flex items-start gap-2 ${
                          imageUrl === preset.url
                            ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/20'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-12 h-12 rounded object-cover shrink-0 bg-stone-100"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-stone-800 block truncate">{preset.label}</span>
                          <span className="text-[10px] text-stone-500 line-clamp-1">{preset.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: URL */}
              {imageTab === 'url' && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Adresse URL de l'image *
                  </label>
                  <input
                    type="text"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... ou /assets/aistudio/plan_ed8b795f.png"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono focus:outline-hidden focus:border-stone-900"
                    autoFocus
                  />
                  <p className="text-[10px] text-stone-400 mt-1">
                    Collez l'adresse d'une image en ligne (ex: Unsplash, Wikimedia, Facebook ou chemin local).
                  </p>
                </div>
              )}

              {/* TAB 3: FILE UPLOAD */}
              {imageTab === 'upload' && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Sélectionner une photo depuis votre appareil :
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-stone-300 hover:border-blue-500 rounded-xl p-5 text-center cursor-pointer bg-stone-50 hover:bg-blue-50/30 transition-colors"
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <svg className="w-8 h-8 text-stone-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span className="text-xs font-semibold text-stone-700 block">
                      Cliquez pour choisir un fichier image
                    </span>
                    <span className="text-[10px] text-stone-400 block mt-0.5">
                      JPG, PNG, WebP jusqu'à 8 Mo
                    </span>
                  </div>
                  {uploadError && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">{uploadError}</p>
                  )}
                </div>
              )}

              {/* Caption / Description Input */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Légende sous la photo (Texte descriptif)
                </label>
                <input
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  placeholder="ex: Célébration citoyenne lors des travaux de réfection du village"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-hidden focus:border-stone-900"
                />
              </div>

              {/* Live Thumbnail Preview */}
              {imageUrl && (
                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">Aperçu :</span>
                  <div className="relative rounded-lg overflow-hidden bg-stone-100 max-h-36 border border-stone-200 flex items-center justify-center">
                    <img
                      src={imageUrl}
                      alt="Prévisualisation"
                      className="max-h-36 w-full object-cover"
                      onError={() => setUploadError('Impossible de charger l\'image à partir de cette adresse URL.')}
                    />
                  </div>
                  {imageCaption && (
                    <p className="text-center text-[10px] text-stone-500 italic mt-1">{imageCaption}</p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsImageModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!imageUrl.trim()}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-stone-300 text-white rounded-xl transition-colors shadow-xs"
                >
                  Insérer la Photo dans l'Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;

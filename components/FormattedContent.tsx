import React from 'react';

interface FormattedContentProps {
  content: string;
  className?: string;
}

const FALLBACK_IMAGE = '/src/assets/images/iguersafene_village_panorama_1794143439677.jpg';

function sanitizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Parses inline formatting:
 * - ![alt](url) -> image
 * - [text](url) -> link
 * - **bold** or __bold__
 * - *italic* or _italic_
 * - `code`
 */
function parseInline(text: string): React.ReactNode[] {
  // 1: img alt, 2: img url
  // 3: link text, 4: link url
  // 5: bold (**), 6: bold (__)
  // 7: italic (*), 8: italic (_)
  // 9: code
  const regex = /!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|(?:\*([^*]+)\*|_([^_]+)_)|`([^`]+)`/g;
  
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // Push preceding plain text
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined && match[2] !== undefined) {
      // Inline Image ![alt](url)
      const imgAlt = match[1];
      const safeImgUrl = sanitizeImageUrl(match[2]) || FALLBACK_IMAGE;
      nodes.push(
        <span key={`inline-img-${match.index}`} className="inline-block my-1 align-middle">
          <img
            src={safeImgUrl}
            alt={imgAlt || 'Image'}
            loading="lazy"
            className="max-h-60 rounded-xl shadow-xs object-cover border border-stone-200 inline-block"
            onError={(e) => {
              (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
            }}
          />
          {imgAlt && <span className="block text-[11px] text-stone-500 italic mt-0.5">{imgAlt}</span>}
        </span>
      );
    } else if (match[3] !== undefined && match[4] !== undefined) {
      // Link [text](url)
      const linkText = match[3];
      const safeLinkUrl = sanitizeLinkUrl(match[4]);
      if (!safeLinkUrl) {
        nodes.push(linkText);
      } else {
        const isExternal = safeLinkUrl.startsWith('http://') || safeLinkUrl.startsWith('https://');
        nodes.push(
          <a
            key={`link-${match.index}`}
            href={safeLinkUrl}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="text-emerald-700 underline decoration-emerald-400 hover:text-emerald-900 font-medium transition-colors cursor-pointer"
          >
            {linkText}
            {isExternal && (
              <svg className="w-3 h-3 inline-block ml-1 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            )}
          </a>
        );
      }
    } else if (match[5] !== undefined || match[6] !== undefined) {
      // Bold **text** or __text__
      const boldText = match[5] || match[6];
      nodes.push(
        <strong key={`bold-${match.index}`} className="font-bold text-stone-900">
          {boldText}
        </strong>
      );
    } else if (match[7] !== undefined || match[8] !== undefined) {
      // Italic *text* or _text_
      const italicText = match[7] || match[8];
      nodes.push(
        <em key={`italic-${match.index}`} className="italic text-stone-800">
          {italicText}
        </em>
      );
    } else if (match[9] !== undefined) {
      // Code `text`
      const codeText = match[9];
      nodes.push(
        <code key={`code-${match.index}`} className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-800 text-xs font-mono">
          {codeText}
        </code>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
}

export const FormattedContent: React.FC<FormattedContentProps> = ({ content, className = '' }) => {
  if (!content) return null;

  // Split content into blocks (paragraphs, headers, quotes, lists, images)
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let currentListItems: React.ReactNode[] = [];
  let isNumberedList = false;

  const flushList = () => {
    if (currentListItems.length > 0) {
      if (isNumberedList) {
        blocks.push(
          <ol key={`ol-${blocks.length}`} className="list-decimal list-outside ml-6 space-y-1.5 my-3 text-stone-700">
            {currentListItems}
          </ol>
        );
      } else {
        blocks.push(
          <ul key={`ul-${blocks.length}`} className="list-disc list-outside ml-6 space-y-1.5 my-3 text-stone-700">
            {currentListItems}
          </ul>
        );
      }
      currentListItems = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Standalone Image Block: ![alt](url)
    const imgBlockMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgBlockMatch) {
      flushList();
      const altText = imgBlockMatch[1];
      const safeImgUrl = sanitizeImageUrl(imgBlockMatch[2]) || FALLBACK_IMAGE;
      blocks.push(
        <figure key={`figure-${i}`} className="my-6 block">
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 shadow-sm max-w-3xl mx-auto">
            <img
              src={safeImgUrl}
              alt={altText || 'Illustration'}
              loading="lazy"
              className="w-full max-h-[520px] object-cover hover:scale-[1.01] transition-transform duration-300"
              onError={(e) => {
                (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
              }}
            />
          </div>
          {altText && (
            <figcaption className="text-center text-xs text-stone-500 mt-2.5 italic font-sans flex items-center justify-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{altText}</span>
            </figcaption>
          )}
        </figure>
      );
      continue;
    }

    // Headers
    if (trimmed.startsWith('### ')) {
      flushList();
      blocks.push(
        <h3 key={`h3-${i}`} className="text-lg font-bold font-display text-stone-900 mt-6 mb-2">
          {parseInline(trimmed.slice(4))}
        </h3>
      );
      continue;
    }
    if (trimmed.startsWith('## ')) {
      flushList();
      blocks.push(
        <h2 key={`h2-${i}`} className="text-xl sm:text-2xl font-bold font-display text-stone-900 mt-8 mb-3 pb-1 border-b border-stone-200">
          {parseInline(trimmed.slice(3))}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith('# ')) {
      flushList();
      blocks.push(
        <h1 key={`h1-${i}`} className="text-2xl sm:text-3xl font-bold font-display text-stone-900 mt-8 mb-4">
          {parseInline(trimmed.slice(2))}
        </h1>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      flushList();
      blocks.push(
        <blockquote key={`quote-${i}`} className="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-emerald-50/50 rounded-r-xl italic text-stone-700">
          {parseInline(trimmed.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Horizontal Rule
    if (trimmed === '---' || trimmed === '***') {
      flushList();
      blocks.push(<hr key={`hr-${i}`} className="my-6 border-stone-200" />);
      continue;
    }

    // Unordered List (- or *)
    const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (bulletMatch) {
      if (isNumberedList && currentListItems.length > 0) flushList();
      isNumberedList = false;
      currentListItems.push(
        <li key={`li-${i}`} className="leading-relaxed">
          {parseInline(bulletMatch[1])}
        </li>
      );
      continue;
    }

    // Numbered List (1. 2.)
    const numMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (numMatch) {
      if (!isNumberedList && currentListItems.length > 0) flushList();
      isNumberedList = true;
      currentListItems.push(
        <li key={`oli-${i}`} className="leading-relaxed">
          {parseInline(numMatch[1])}
        </li>
      );
      continue;
    }

    // Normal Paragraph
    flushList();
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed text-stone-700 my-3">
        {parseInline(rawLine)}
      </p>
    );
  }

  flushList();

  return <div className={`space-y-1 ${className}`}>{blocks}</div>;
};

export default FormattedContent;


export type Page = 'home' | 'about' | 'news' | 'news-detail' | 'events' | 'gallery' | 'video' | 'rules' | 'contact' | 'museum' | 'map' | 'admin';

export interface VillageAnnouncement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: 'Urgent' | 'Travaux' | 'Tiwizi' | 'Eau & Énergie' | 'Général';
  priority: 'high' | 'normal';
  author?: string;
  isActive: boolean;
}

export type UserRole = 'admin' | 'user';

export interface AccountUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type POICategory = 'Histoire & Mémoire' | 'Démocratie & Société' | 'Écologie & Eau' | 'Patrimoine & Artisanat' | 'Nature & Randonnée';

export interface VillagePOI {
  id: string;
  name: string;
  kabyleName?: string;
  category: POICategory;
  coordinates: {
    lat: number;
    lng: number;
    x: number; // percentage on illustrated village plan (0-100)
    y: number; // percentage on illustrated village plan (0-100)
  };
  altitude?: string;
  shortDescription: string;
  historicalContext: string;
  culturalSignificance: string;
  periodOrDate: string;
  anecdoteOrQuote?: string;
  image: string;
  tags: string[];
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  date: string;
  category: 'Administration' | 'Culture' | 'Santé' | 'Travaux' | 'Économie' | 'Sport' | 'Environnement';
  image: string;
  tags: string[];
}

export interface Martyr {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  deathDate: string;
  bio: string;
  image: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  type: 'Fête' | 'Réunion' | 'Culture' | 'Sport';
  image: string;
}

export interface GalleryMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  title: string;
  description?: string;
  category: 'Paysage' | 'Événement' | 'Vie Quotidienne' | 'Patrimoine';
}

export interface VillageDocument {
  id: string;
  title: string;
  description: string;
  date: string;
  size: string;
  type: 'PDF' | 'DOC' | 'PNG' | 'PLAN';
  category: 'Règlement' | 'Arrêté' | 'Formulaire' | 'Archive';
  fileUrl?: string;
  thumbnailUrl?: string;
  era?: string;
}

export interface HistoricalArchive {
  id: string;
  year: string;
  title: string;
  frenchTitle: string;
  type: string;
  description: string;
  historicalContext: string;
  imageUrl: string;
  details: {
    label: string;
    value: string;
  }[];
  cantonsIncluded?: string[];
  keyFiguresOrSignatures?: string;
}

export interface NavItem {
  id: Page;
  label: string;
}

// Added Association interface to fix missing export error in constants.tsx
export interface Association {
  id: string;
  name: string;
  type: string;
  description: string;
  icon: string;
  color: string;
}

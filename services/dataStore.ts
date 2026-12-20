import { useState, useEffect } from 'react';
import { NewsItem, GalleryMedia, VillageAnnouncement } from '../types';
import { NEWS, GALLERY, INITIAL_ANNOUNCEMENTS } from '../constants';
import { getAuthHeaders, clearAuthSession } from './auth';

const STORAGE_KEY = 'iguersafene_village_data_v1';
const DATA_CHANGE_EVENT = 'iguersafene_data_updated';

export interface VillageDataState {
  articles: NewsItem[];
  photos: GalleryMedia[];
  announcements: VillageAnnouncement[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
  source?: string;
}

// In-memory cache
let inMemoryData: VillageDataState | null = null;
let isInitialized = false;

// Read initial state: from localStorage first, then fallback to constants
const loadLocalState = (): VillageDataState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.articles && parsed.photos && parsed.announcements) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read from localStorage:', err);
  }

  return {
    articles: NEWS,
    photos: GALLERY.filter(m => m.type === 'image'),
    announcements: INITIAL_ANNOUNCEMENTS
  };
};

// Dispatch change event to sync all mounted components
const broadcastChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATA_CHANGE_EVENT));
  }
};

// Save authenticated mutations to backend /api/data and sync local cache on success
const persistState = async (data: VillageDataState, endpoint = '/api/data'): Promise<SaveResult> => {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });

    const payload = await res.json().catch(() => ({}));

    if (res.status === 401) {
      clearAuthSession();
      return { ok: false, error: payload.error || 'Session expirée. Veuillez vous reconnecter.' };
    }
    if (!res.ok) {
      return { ok: false, error: payload.error || 'Échec de l\'enregistrement sur le serveur.' };
    }

    inMemoryData = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('Failed saving to localStorage:', err);
    }
    broadcastChange();
    return { ok: true, source: payload.source };
  } catch {
    return { ok: false, error: 'Serveur inaccessible. Vérifiez votre connexion et réessayez.' };
  }
};

// Initialize from server if available, otherwise preserve local state
export const initDataStore = async (): Promise<VillageDataState> => {
  if (isInitialized && inMemoryData) {
    return inMemoryData;
  }

  inMemoryData = loadLocalState();
  isInitialized = true;

  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const serverData = await res.json();
      if (serverData && serverData.articles && serverData.photos && serverData.announcements) {
        inMemoryData = serverData;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(serverData));
        } catch (_) {}
        broadcastChange();
      }
    }
  } catch {
    // Server not reached, fallback to local state is already loaded
  }

  return inMemoryData;
};

// Synchronous getter for immediate render
export const getDataSnapshot = (): VillageDataState => {
  if (!inMemoryData) {
    inMemoryData = loadLocalState();
  }
  return inMemoryData;
};

// ==========================================
// CRUD: Articles
// ==========================================
export const addArticle = async (newArticle: Omit<NewsItem, 'id'>): Promise<SaveResult & { item?: NewsItem }> => {
  const current = getDataSnapshot();
  const created: NewsItem = {
    ...newArticle,
    id: `art-${Date.now()}`
  };
  const res = await persistState({
    ...current,
    articles: [created, ...current.articles]
  });
  return res.ok ? { ...res, item: created } : res;
};

export const updateArticle = async (id: string, updates: Partial<NewsItem>): Promise<SaveResult> => {
  const current = getDataSnapshot();
  const updatedArticles = current.articles.map(art => (art.id === id ? { ...art, ...updates } : art));
  return persistState({
    ...current,
    articles: updatedArticles
  });
};

export const deleteArticle = async (id: string): Promise<SaveResult> => {
  const current = getDataSnapshot();
  return persistState({
    ...current,
    articles: current.articles.filter(art => art.id !== id)
  });
};

// ==========================================
// CRUD: Photos
// ==========================================
export const addPhoto = async (newPhoto: Omit<GalleryMedia, 'id' | 'type'>): Promise<SaveResult & { item?: GalleryMedia }> => {
  const current = getDataSnapshot();
  const created: GalleryMedia = {
    ...newPhoto,
    type: 'image',
    id: `photo-${Date.now()}`
  };
  const res = await persistState({
    ...current,
    photos: [created, ...current.photos]
  });
  return res.ok ? { ...res, item: created } : res;
};

export const updatePhoto = async (id: string, updates: Partial<GalleryMedia>): Promise<SaveResult> => {
  const current = getDataSnapshot();
  const updatedPhotos = current.photos.map(p => (p.id === id ? { ...p, ...updates } : p));
  return persistState({
    ...current,
    photos: updatedPhotos
  });
};

export const deletePhoto = async (id: string): Promise<SaveResult> => {
  const current = getDataSnapshot();
  return persistState({
    ...current,
    photos: current.photos.filter(p => p.id !== id)
  });
};

// ==========================================
// CRUD: Informations & Annonces Officielles
// ==========================================
export const addAnnouncement = async (
  newAnn: Omit<VillageAnnouncement, 'id'>
): Promise<SaveResult & { item?: VillageAnnouncement }> => {
  const current = getDataSnapshot();
  const created: VillageAnnouncement = {
    ...newAnn,
    id: `ann-${Date.now()}`
  };
  const res = await persistState({
    ...current,
    announcements: [created, ...current.announcements]
  });
  return res.ok ? { ...res, item: created } : res;
};

export const updateAnnouncement = async (
  id: string,
  updates: Partial<VillageAnnouncement>
): Promise<SaveResult> => {
  const current = getDataSnapshot();
  const updatedAnn = current.announcements.map(a => (a.id === id ? { ...a, ...updates } : a));
  return persistState({
    ...current,
    announcements: updatedAnn
  });
};

export const deleteAnnouncement = async (id: string): Promise<SaveResult> => {
  const current = getDataSnapshot();
  return persistState({
    ...current,
    announcements: current.announcements.filter(a => a.id !== id)
  });
};

// Reset to factory defaults (Admin only on server)
export const resetToDefaults = async (): Promise<SaveResult> => {
  const defaultState: VillageDataState = {
    articles: NEWS,
    photos: GALLERY.filter(m => m.type === 'image'),
    announcements: INITIAL_ANNOUNCEMENTS
  };
  return persistState(defaultState, '/api/data/reset');
};

// React Hook for dynamic reactive consumption
export const useVillageData = () => {
  const [data, setData] = useState<VillageDataState>(getDataSnapshot);
  const [isLoading, setIsLoading] = useState(!isInitialized);

  useEffect(() => {
    initDataStore().then(loaded => {
      setData(loaded);
      setIsLoading(false);
    });

    const handleUpdate = () => {
      setData({ ...getDataSnapshot() });
    };

    window.addEventListener(DATA_CHANGE_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(DATA_CHANGE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  return {
    articles: data.articles,
    photos: data.photos,
    announcements: data.announcements,
    isLoading,
    addArticle,
    updateArticle,
    deleteArticle,
    addPhoto,
    updatePhoto,
    deletePhoto,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    resetToDefaults
  };
};

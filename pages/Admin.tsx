import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Page, NewsItem, GalleryMedia, VillageAnnouncement, AccountUser, UserRole } from '../types';
import { useVillageData } from '../services/dataStore';
import {
  useAuth,
  fetchUsers,
  createUserAccount,
  updateUserAccount,
  deleteUserAccount
} from '../services/auth';
import RichTextEditor from '../components/RichTextEditor';

interface AdminProps {
  onNavigate: (page: Page, id?: string) => void;
}

type AdminTab = 'articles' | 'photos' | 'announcements' | 'users';

const ARTICLE_CATEGORIES: NewsItem['category'][] = [
  'Administration',
  'Culture',
  'Santé',
  'Travaux',
  'Économie',
  'Sport',
  'Environnement'
];

const PHOTO_CATEGORIES: GalleryMedia['category'][] = [
  'Paysage',
  'Événement',
  'Vie Quotidienne',
  'Patrimoine'
];

const ANNOUNCEMENT_CATEGORIES: VillageAnnouncement['category'][] = [
  'Urgent',
  'Travaux',
  'Tiwizi',
  'Eau & Énergie',
  'Général'
];

const SAMPLE_PHOTO_PRESETS = [
  { label: 'Vue Panoramique', url: '/src/assets/images/iguersafene_village_panorama_1794143439677.jpg' },
  { label: 'Assemblée Tajmaât', url: '/src/assets/images/iguersafene_tajmaat_assembly_1794143440127.jpg' },
  { label: 'Ruelle Écologique', url: '/src/assets/images/iguersafene_green_village_alley_1794143441661.jpg' },
  { label: 'Forêt Akfadou', url: '/src/assets/images/iguersafene_akfadou_forest_1794143441555.jpg' },
  { label: 'Plan 1893 Cadastre', url: '/assets/aistudio/plan_ed8b795f.png' }
];

const FALLBACK_ARTICLE_IMAGE = '/src/assets/images/iguersafene_village_panorama_1794143439677.jpg';
const FALLBACK_PHOTO_IMAGE = '/src/assets/images/iguersafene_green_village_alley_1794143441661.jpg';

const Admin: React.FC<AdminProps> = ({ onNavigate }) => {
  const {
    articles,
    photos,
    announcements,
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
  } = useVillageData();

  const {
    user: currentUser,
    isAuthenticated,
    isAdmin,
    authStatus,
    isLoadingStatus,
    setup,
    login,
    logout,
    changePassword
  } = useAuth();

  // First-run Setup State
  const [setupForm, setSetupForm] = useState({
    username: 'admin',
    displayName: 'Administrateur Principal',
    password: '',
    confirmPassword: ''
  });
  const [setupError, setSetupError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Login State
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [searchQuery, setSearchQuery] = useState('');

  // If a non-admin ends up on 'users' tab, bounce back to 'articles'
  useEffect(() => {
    if (!isAdmin && activeTab === 'users') {
      setActiveTab('articles');
    }
  }, [isAdmin, activeTab]);

  // Database status state (Local JSON vs MySQL)
  const [dbStatus, setDbStatus] = useState<{
    activeType: string;
    configuredType: string;
    connected: boolean;
    message: string;
    host?: string;
    database?: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/db/status')
      .then(res => res.json())
      .then(data => setDbStatus(data))
      .catch(() =>
        setDbStatus({
          activeType: 'local',
          configuredType: 'local',
          connected: true,
          message: 'Stockage local actif'
        })
      );
  }, []);

  // Toast notifications (success / error)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // ==========================================
  // USERS STATE (Admin only)
  // ==========================================
  const [accounts, setAccounts] = useState<AccountUser[]>([]);
  const [envAdminUsername, setEnvAdminUsername] = useState<string | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  const loadAccounts = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    setIsLoadingUsers(true);
    const res = await fetchUsers();
    if (res.ok) {
      setAccounts(res.users);
      setEnvAdminUsername(res.envAdminUsername);
    } else {
      showToast(res.error, 'error');
    }
    setIsLoadingUsers(false);
  }, [isAuthenticated, isAdmin, showToast]);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadAccounts();
    } else {
      setAccounts([]);
      setEnvAdminUsername(null);
    }
  }, [isAuthenticated, isAdmin, loadAccounts]);

  // ==========================================
  // MODALS & FORMS STATE
  // ==========================================
  const [isSaving, setIsSaving] = useState(false);

  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<NewsItem | null>(null);
  const [articleForm, setArticleForm] = useState({
    title: '',
    category: 'Culture' as NewsItem['category'],
    summary: '',
    content: '',
    image: '',
    date: new Date().toISOString().split('T')[0],
    tags: ''
  });

  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<GalleryMedia | null>(null);
  const [photoUploadError, setPhotoUploadError] = useState('');
  const photoFileInputRef = useRef<HTMLInputElement>(null);
  const [photoForm, setPhotoForm] = useState({
    title: '',
    category: 'Paysage' as GalleryMedia['category'],
    url: '',
    description: ''
  });

  const [isAnnModalOpen, setIsAnnModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<VillageAnnouncement | null>(null);
  const [annForm, setAnnForm] = useState({
    title: '',
    category: 'Tiwizi' as VillageAnnouncement['category'],
    priority: 'normal' as 'high' | 'normal',
    content: '',
    author: 'Comité de Village',
    date: new Date().toISOString().split('T')[0],
    isActive: true
  });

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AccountUser | null>(null);
  const [userFormError, setUserFormError] = useState('');
  const [userForm, setUserForm] = useState({
    username: '',
    displayName: '',
    role: 'user' as UserRole,
    password: '',
    isActive: true
  });

  // Change own password modal
  const [isPwdModalOpen, setIsPwdModalOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');

  // ==========================================
  // AUTH HANDLERS
  // ==========================================
  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');

    if (setupForm.password.length < 6) {
      setSetupError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (setupForm.password !== setupForm.confirmPassword) {
      setSetupError('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmittingAuth(true);
    const res = await setup({
      username: setupForm.username.trim(),
      displayName: setupForm.displayName.trim() || 'Administrateur Principal',
      password: setupForm.password
    });
    setIsSubmittingAuth(false);

    if (!res.ok) {
      setSetupError(res.error);
      return;
    }

    setSetupForm({ username: 'admin', displayName: 'Administrateur Principal', password: '', confirmPassword: '' });
    showToast('Compte administrateur créé et connecté.');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);

    const res = await login(loginUsername.trim(), loginPassword);
    setIsSubmittingAuth(false);

    if (!res.ok) {
      setAuthError(res.error);
      return;
    }

    setLoginPassword('');
    showToast(`Bienvenue ${res.user.displayName} (${res.user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}).`);
  };

  const handleLogout = async () => {
    await logout();
    setLoginPassword('');
    setActiveTab('articles');
    showToast('Vous êtes déconnecté.');
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (pwdForm.newPassword.length < 6) {
      setPwdError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setIsSaving(true);
    const res = await changePassword(pwdForm.currentPassword, pwdForm.newPassword);
    setIsSaving(false);
    if (!res.ok) {
      setPwdError(res.error);
      return;
    }
    setIsPwdModalOpen(false);
    setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showToast('Votre mot de passe a été mis à jour.');
  };

  // ==========================================
  // ARTICLE CRUD HANDLERS
  // ==========================================
  const openNewArticleModal = () => {
    setEditingArticle(null);
    setArticleForm({
      title: '',
      category: 'Culture',
      summary: '',
      content: '',
      image: FALLBACK_ARTICLE_IMAGE,
      date: new Date().toISOString().split('T')[0],
      tags: 'Iguersafene, Village, Culture'
    });
    setIsArticleModalOpen(true);
  };

  const openEditArticleModal = (art: NewsItem) => {
    setEditingArticle(art);
    setArticleForm({
      title: art.title,
      category: art.category,
      summary: art.summary,
      content: art.content,
      image: art.image,
      date: art.date,
      tags: art.tags.join(', ')
    });
    setIsArticleModalOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleForm.title.trim() || isSaving) return;

    const tagsArray = articleForm.tags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    setIsSaving(true);
    if (editingArticle) {
      const res = await updateArticle(editingArticle.id, {
        title: articleForm.title.trim(),
        category: articleForm.category,
        summary: articleForm.summary.trim(),
        content: articleForm.content.trim(),
        image: articleForm.image.trim() || FALLBACK_ARTICLE_IMAGE,
        date: articleForm.date,
        tags: tagsArray
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de la mise à jour.', 'error');
        return;
      }
      showToast(`Article « ${articleForm.title.slice(0, 30)}... » mis à jour.`);
    } else {
      const res = await addArticle({
        title: articleForm.title.trim(),
        category: articleForm.category,
        summary: articleForm.summary.trim(),
        content: articleForm.content.trim(),
        image: articleForm.image.trim() || FALLBACK_ARTICLE_IMAGE,
        date: articleForm.date,
        tags: tagsArray
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de la publication.', 'error');
        return;
      }
      showToast('Nouvel article publié avec succès.');
    }

    setIsArticleModalOpen(false);
  };

  const handleDeleteArticle = async (id: string, title: string) => {
    if (!window.confirm(`Confirmez-vous la suppression de l'article :\n« ${title} » ?`)) return;
    const res = await deleteArticle(id);
    if (!res.ok) {
      showToast(res.error || 'Impossible de supprimer l\'article.', 'error');
      return;
    }
    showToast('Article supprimé.');
  };

  // ==========================================
  // PHOTO CRUD HANDLERS
  // ==========================================
  const openNewPhotoModal = () => {
    setEditingPhoto(null);
    setPhotoUploadError('');
    setPhotoForm({
      title: '',
      category: 'Paysage',
      url: FALLBACK_PHOTO_IMAGE,
      description: ''
    });
    setIsPhotoModalOpen(true);
  };

  const openEditPhotoModal = (photo: GalleryMedia) => {
    setEditingPhoto(photo);
    setPhotoUploadError('');
    setPhotoForm({
      title: photo.title,
      category: photo.category,
      url: photo.url,
      description: photo.description || ''
    });
    setIsPhotoModalOpen(true);
  };

  const handlePhotoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setPhotoUploadError('Format non supporté. Utilisez JPG, PNG, WebP ou GIF.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setPhotoUploadError('Image trop lourde (maximum 6 Mo).');
      return;
    }
    setPhotoUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoForm(prev => ({
          ...prev,
          url: reader.result as string,
          title: prev.title || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        }));
      }
    };
    reader.onerror = () => setPhotoUploadError('Erreur lors de la lecture du fichier.');
    reader.readAsDataURL(file);
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoForm.title.trim() || !photoForm.url.trim() || isSaving) return;

    setIsSaving(true);
    if (editingPhoto) {
      const res = await updatePhoto(editingPhoto.id, {
        title: photoForm.title.trim(),
        category: photoForm.category,
        url: photoForm.url.trim(),
        description: photoForm.description.trim()
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de la mise à jour de la photo.', 'error');
        return;
      }
      showToast(`Photo « ${photoForm.title} » mise à jour.`);
    } else {
      const res = await addPhoto({
        title: photoForm.title.trim(),
        category: photoForm.category,
        url: photoForm.url.trim(),
        description: photoForm.description.trim()
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de l\'ajout de la photo.', 'error');
        return;
      }
      showToast('Nouvelle photo ajoutée à la galerie.');
    }

    setIsPhotoModalOpen(false);
  };

  const handleDeletePhoto = async (id: string, title: string) => {
    if (!window.confirm(`Confirmez-vous la suppression de la photo :\n« ${title} » ?`)) return;
    const res = await deletePhoto(id);
    if (!res.ok) {
      showToast(res.error || 'Impossible de supprimer la photo.', 'error');
      return;
    }
    showToast('Photo retirée de la médiathèque.');
  };

  // ==========================================
  // ANNOUNCEMENT CRUD HANDLERS
  // ==========================================
  const openNewAnnModal = () => {
    setEditingAnn(null);
    setAnnForm({
      title: '',
      category: 'Tiwizi',
      priority: 'normal',
      content: '',
      author: currentUser?.displayName || 'Comité de Village',
      date: new Date().toISOString().split('T')[0],
      isActive: true
    });
    setIsAnnModalOpen(true);
  };

  const openEditAnnModal = (ann: VillageAnnouncement) => {
    setEditingAnn(ann);
    setAnnForm({
      title: ann.title,
      category: ann.category,
      priority: ann.priority,
      content: ann.content,
      author: ann.author || 'Comité de Village',
      date: ann.date,
      isActive: ann.isActive
    });
    setIsAnnModalOpen(true);
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annForm.title.trim() || isSaving) return;

    setIsSaving(true);
    if (editingAnn) {
      const res = await updateAnnouncement(editingAnn.id, {
        title: annForm.title.trim(),
        category: annForm.category,
        priority: annForm.priority,
        content: annForm.content.trim(),
        author: annForm.author.trim(),
        date: annForm.date,
        isActive: annForm.isActive
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de la mise à jour du communiqué.', 'error');
        return;
      }
      showToast(`Annonce « ${annForm.title} » mise à jour.`);
    } else {
      const res = await addAnnouncement({
        title: annForm.title.trim(),
        category: annForm.category,
        priority: annForm.priority,
        content: annForm.content.trim(),
        author: annForm.author.trim(),
        date: annForm.date,
        isActive: annForm.isActive
      });
      setIsSaving(false);
      if (!res.ok) {
        showToast(res.error || 'Échec de la publication du communiqué.', 'error');
        return;
      }
      showToast('Nouveau communiqué publié.');
    }

    setIsAnnModalOpen(false);
  };

  const handleDeleteAnnouncement = async (id: string, title: string) => {
    if (!window.confirm(`Confirmez-vous la suppression de l'annonce :\n« ${title} » ?`)) return;
    const res = await deleteAnnouncement(id);
    if (!res.ok) {
      showToast(res.error || 'Impossible de supprimer le communiqué.', 'error');
      return;
    }
    showToast('Communiqué supprimé.');
  };

  const toggleAnnStatus = async (ann: VillageAnnouncement) => {
    const res = await updateAnnouncement(ann.id, { isActive: !ann.isActive });
    if (!res.ok) {
      showToast(res.error || 'Impossible de modifier le statut.', 'error');
      return;
    }
    showToast(`Annonce ${ann.isActive ? 'désactivée' : 'activée'}.`);
  };

  // ==========================================
  // USER ACCOUNT CRUD HANDLERS (Admin only)
  // ==========================================
  const openNewUserModal = () => {
    setEditingUser(null);
    setUserFormError('');
    setUserForm({
      username: '',
      displayName: '',
      role: 'user',
      password: '',
      isActive: true
    });
    setIsUserModalOpen(true);
  };

  const openEditUserModal = (account: AccountUser) => {
    setEditingUser(account);
    setUserFormError('');
    setUserForm({
      username: account.username,
      displayName: account.displayName,
      role: account.role,
      password: '',
      isActive: account.isActive
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');

    if (!editingUser && userForm.password.length < 6) {
      setUserFormError('Le mot de passe initial doit contenir au moins 6 caractères.');
      return;
    }
    if (editingUser && userForm.password.length > 0 && userForm.password.length < 6) {
      setUserFormError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setIsSaving(true);
    if (editingUser) {
      const res = await updateUserAccount(editingUser.id, {
        displayName: userForm.displayName.trim(),
        role: userForm.role,
        isActive: userForm.isActive,
        password: userForm.password ? userForm.password : undefined
      });
      setIsSaving(false);
      if (!res.ok) {
        setUserFormError(res.error);
        return;
      }
      showToast(`Compte « ${res.user.username} » mis à jour.`);
    } else {
      const res = await createUserAccount({
        username: userForm.username.trim(),
        displayName: userForm.displayName.trim() || userForm.username.trim(),
        role: userForm.role,
        password: userForm.password,
        isActive: userForm.isActive
      });
      setIsSaving(false);
      if (!res.ok) {
        setUserFormError(res.error);
        return;
      }
      showToast(`Compte « ${res.user.username} » créé.`);
    }

    setIsUserModalOpen(false);
    await loadAccounts();
  };

  const handleDeleteUser = async (account: AccountUser) => {
    if (!window.confirm(`Confirmez-vous la suppression du compte :\n« ${account.displayName} (@${account.username}) » ?`)) return;
    const res = await deleteUserAccount(account.id);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Compte « @${account.username} » supprimé.`);
    await loadAccounts();
  };

  const handleToggleUserActive = async (account: AccountUser) => {
    const res = await updateUserAccount(account.id, { isActive: !account.isActive });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Compte ${account.isActive ? 'désactivé' : 'activé'}.`);
    await loadAccounts();
  };

  // ==========================================
  // RENDER: LOADING AUTH STATUS
  // ==========================================
  if (!isAuthenticated && isLoadingStatus) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-stone-50">
        <div className="text-sm text-stone-500">Vérification de l'espace de gestion...</div>
      </div>
    );
  }

  // ==========================================
  // RENDER: FIRST-RUN INITIAL ADMIN SETUP
  // ==========================================
  if (!isAuthenticated && authStatus?.needsSetup) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-stone-50">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border border-stone-200 shadow-xl text-center animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-emerald-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
            <svg className="w-8 h-8 text-village-yellow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>

          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 block mb-1 font-sans">
            Première configuration
          </span>
          <h1 className="text-2xl font-display font-bold text-stone-900 mb-2">
            Créer le compte Administrateur
          </h1>
          <p className="text-xs text-stone-600 mb-6 font-light leading-relaxed">
            Aucun compte administrateur n'est encore enregistré. Définissez vos identifiants pour gérer le portail et créer des comptes utilisateurs (contributeurs).
          </p>

          <form onSubmit={handleInitialSetup} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Identifiant administrateur *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9._-]+"
                value={setupForm.username}
                onChange={(e) => setSetupForm({ ...setupForm, username: e.target.value })}
                placeholder="ex: admin"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Nom affiché *
              </label>
              <input
                type="text"
                required
                value={setupForm.displayName}
                onChange={(e) => setSetupForm({ ...setupForm, displayName: e.target.value })}
                placeholder="ex: Comité de Village"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Mot de passe (min. 6 caractères) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={setupForm.password}
                onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                placeholder="Choisissez un mot de passe solide"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Confirmer le mot de passe *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={setupForm.confirmPassword}
                onChange={(e) => setSetupForm({ ...setupForm, confirmPassword: e.target.value })}
                placeholder="Répétez le mot de passe"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
              />
            </div>

            {setupError && (
              <p className="text-xs text-red-600 font-medium">{setupError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full py-3.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
            >
              {isSubmittingAuth ? 'Initialisation...' : 'Activer le compte Administrateur'}
            </button>
          </form>

          <button
            onClick={() => onNavigate('home')}
            className="text-xs text-stone-400 hover:text-stone-600 transition-colors mt-6 inline-block"
          >
            ← Retour au portail public
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: LOGIN GATE (Admin & User accounts)
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-stone-50">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border border-stone-200 shadow-xl text-center animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-stone-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
            <svg className="w-8 h-8 text-village-yellow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <span className="text-[10px] uppercase font-bold tracking-widest text-stone-400 block mb-1 font-sans">
            Administration & Rédaction
          </span>
          <h1 className="text-2xl font-display font-bold text-stone-900 mb-2">
            Espace de Gestion
          </h1>
          <p className="text-xs text-stone-600 mb-8 font-light leading-relaxed">
            Connectez-vous avec votre compte <strong>Administrateur</strong> ou <strong>Utilisateur</strong> pour créer, modifier et supprimer les articles, photos et communiqués.
          </p>

          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Identifiant
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="ex: admin ou redacteur"
                className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Mot de passe
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Votre mot de passe"
                className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-stone-900/20 focus:border-stone-900"
              />
              {authError && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full py-3.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
            >
              {isSubmittingAuth ? 'Connexion...' : 'Se Connecter'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-stone-100">
            <p className="text-[11px] text-stone-500 mb-3">
              Les comptes utilisateurs sont créés et gérés par un administrateur depuis l'onglet <strong>Comptes</strong>.
            </p>
            <button
              onClick={() => onNavigate('home')}
              className="text-xs text-stone-400 hover:text-stone-600 transition-colors"
            >
              ← Retour au portail public
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filtered lists
  const q = searchQuery.toLowerCase().trim();
  const filteredArticles = articles.filter(art =>
    !q || art.title.toLowerCase().includes(q) || art.category.toLowerCase().includes(q) || art.summary.toLowerCase().includes(q)
  );
  const filteredPhotos = photos.filter(p =>
    !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q))
  );
  const filteredAnnouncements = announcements.filter(a =>
    !q || a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.content.toLowerCase().includes(q)
  );
  const filteredAccounts = accounts.filter(acc =>
    !q || acc.username.toLowerCase().includes(q) || acc.displayName.toLowerCase().includes(q) || acc.role.toLowerCase().includes(q)
  );

  return (
    <div className="min-h-screen bg-stone-50 pb-24 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-24 right-4 z-50 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-top-4 flex items-center gap-2 ${
          toast.type === 'error' ? 'bg-red-900 border-red-700' : 'bg-stone-900 border-stone-700'
        }`}>
          <span className={`w-2 h-2 rounded-full ${toast.type === 'error' ? 'bg-red-400' : 'bg-village-green'}`}></span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Admin Sub-Header */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap text-xs text-stone-500 font-sans">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                  isAdmin
                    ? 'bg-amber-100 text-amber-900 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}>
                  {isAdmin ? 'Administrateur' : 'Utilisateur'}
                </span>
                <span className="font-medium text-stone-700">
                  {currentUser?.displayName}
                </span>
                <span className="text-stone-400">·</span>
                <span className="font-mono text-[11px]">@{currentUser?.username}</span>
                {dbStatus && (
                  <>
                    <span className="text-stone-400">·</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${
                        dbStatus.activeType === 'mysql' ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                      title={dbStatus.message}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${dbStatus.activeType === 'mysql' ? 'bg-emerald-600' : 'bg-blue-600'}`}></span>
                      <span>{dbStatus.activeType === 'mysql' ? `MySQL (${dbStatus.database})` : 'Base Locale (JSON)'}</span>
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-stone-900">
                Espace de Gestion & Publication
              </h1>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
              {!currentUser?.isEnvAdmin && (
                <button
                  onClick={() => {
                    setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                    setPwdError('');
                    setIsPwdModalOpen(true);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors whitespace-nowrap"
                >
                  Mot de passe
                </button>
              )}
              <button
                onClick={() => onNavigate('home')}
                className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors whitespace-nowrap"
              >
                Voir le Site
              </button>
              <button
                onClick={handleLogout}
                className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl transition-colors whitespace-nowrap"
              >
                Déconnexion
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className={`grid grid-cols-1 sm:grid-cols-3 ${isAdmin ? 'lg:grid-cols-4' : ''} gap-4 mt-6 pt-6 border-t border-stone-100`}>
            <div
              onClick={() => setActiveTab('articles')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                activeTab === 'articles' ? 'bg-stone-900 text-white border-stone-900 shadow-sm' : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 block">Journal</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-display">{articles.length}</span>
                <span className="text-xs">Articles publiés</span>
              </div>
            </div>

            <div
              onClick={() => setActiveTab('photos')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                activeTab === 'photos' ? 'bg-stone-900 text-white border-stone-900 shadow-sm' : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 block">Médiathèque</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-display">{photos.length}</span>
                <span className="text-xs">Photos répertoriées</span>
              </div>
            </div>

            <div
              onClick={() => setActiveTab('announcements')}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                activeTab === 'announcements' ? 'bg-stone-900 text-white border-stone-900 shadow-sm' : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 block">Flash Info</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-display">{announcements.filter(a => a.isActive).length}</span>
                <span className="text-xs">Communiqués actifs</span>
              </div>
            </div>

            {isAdmin && (
              <div
                onClick={() => setActiveTab('users')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  activeTab === 'users' ? 'bg-stone-900 text-white border-stone-900 shadow-sm' : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                }`}
              >
                <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 block">Accès</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-bold font-display">{accounts.length + (envAdminUsername ? 1 : 0)}</span>
                  <span className="text-xs">Comptes enregistrés</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* Controls Bar: Tabs, Search, Add Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 p-1 bg-stone-200/70 rounded-xl self-start flex-wrap">
            <button
              onClick={() => setActiveTab('articles')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'articles' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Articles ({articles.length})
            </button>
            <button
              onClick={() => setActiveTab('photos')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'photos' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Photos ({photos.length})
            </button>
            <button
              onClick={() => setActiveTab('announcements')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'announcements' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Communiqués ({announcements.length})
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveTab('users')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'users' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Comptes ({accounts.length + (envAdminUsername ? 1 : 0)})
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer la liste..."
              className="px-3.5 py-2 text-xs bg-white border border-stone-200 rounded-xl w-44 sm:w-56 focus:outline-hidden focus:ring-2 focus:ring-stone-900/10"
            />

            {activeTab === 'articles' && (
              <button
                onClick={openNewArticleModal}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
              >
                <span>+ Publier un Article</span>
              </button>
            )}

            {activeTab === 'photos' && (
              <button
                onClick={openNewPhotoModal}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
              >
                <span>+ Ajouter une Photo</span>
              </button>
            )}

            {activeTab === 'announcements' && (
              <button
                onClick={openNewAnnModal}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
              >
                <span>+ Créer un Communiqué</span>
              </button>
            )}

            {activeTab === 'users' && isAdmin && (
              <button
                onClick={openNewUserModal}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
              >
                <span>+ Ajouter un Compte</span>
              </button>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: ARTICLES CRUD                                     */}
        {/* ======================================================== */}
        {activeTab === 'articles' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            {filteredArticles.length > 0 ? (
              <div className="divide-y divide-stone-100">
                {filteredArticles.map((art) => (
                  <div key={art.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors">
                    <div className="flex items-start gap-4 min-w-0">
                      <img
                        src={art.image}
                        alt={art.title}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-stone-100 shrink-0 border border-stone-200"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = FALLBACK_ARTICLE_IMAGE;
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1 text-xs text-stone-500 font-sans">
                          <span className="font-semibold text-stone-800">{art.category}</span>
                          <span>·</span>
                          <span>{new Date(art.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-stone-900 font-display truncate">
                          {art.title}
                        </h3>
                        <p className="text-xs text-stone-600 line-clamp-1 font-light mt-0.5">
                          {art.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        onClick={() => onNavigate('news-detail', art.id)}
                        className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors text-xs"
                        title="Voir l'article"
                      >
                        Voir
                      </button>
                      <button
                        onClick={() => openEditArticleModal(art)}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDeleteArticle(art.id, art.title)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-lg transition-colors"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-stone-400 text-sm">
                Aucun article trouvé. Cliquez sur « + Publier un Article » pour en créer un.
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: PHOTOS CRUD                                       */}
        {/* ======================================================== */}
        {activeTab === 'photos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredPhotos.map((photo) => (
              <div key={photo.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs flex flex-col justify-between group">
                <div>
                  <div className="relative h-44 bg-stone-100 overflow-hidden">
                    <img
                      src={photo.url}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = FALLBACK_PHOTO_IMAGE;
                      }}
                    />
                    <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-stone-900/80 backdrop-blur-xs text-[10px] text-white font-sans">
                      {photo.category}
                    </div>
                  </div>

                  <div className="p-4">
                    <h4 className="text-sm font-bold text-stone-900 font-display truncate mb-1">
                      {photo.title}
                    </h4>
                    <p className="text-xs text-stone-500 line-clamp-2 font-light">
                      {photo.description || 'Aucune description'}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 border-t border-stone-100 flex items-center justify-between gap-2 mt-2">
                  <button
                    onClick={() => openEditPhotoModal(photo)}
                    className="flex-1 py-1.5 text-center text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg transition-colors"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDeletePhoto(photo.id, photo.title)}
                    className="flex-1 py-1.5 text-center text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: ANNOUNCEMENTS CRUD                                */}
        {/* ======================================================== */}
        {activeTab === 'announcements' && (
          <div className="space-y-3">
            {filteredAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  ann.isActive ? 'bg-white border-stone-200 shadow-xs' : 'bg-stone-100/60 border-stone-200 opacity-60'
                }`}
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-stone-500 font-sans">
                    <span className={`font-semibold ${ann.priority === 'high' ? 'text-amber-800' : 'text-stone-800'}`}>
                      {ann.category}
                    </span>
                    <span>·</span>
                    <span className={ann.isActive ? 'text-emerald-700 font-medium' : 'text-stone-500'}>
                      {ann.isActive ? 'Actif' : 'Désactivé'}
                    </span>
                    <span>·</span>
                    <span>{new Date(ann.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    {ann.author && (
                      <>
                        <span>·</span>
                        <span>{ann.author}</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-stone-900 font-display">
                    {ann.title}
                  </h3>
                  <p className="text-xs text-stone-600 font-light leading-relaxed">
                    {ann.content}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => toggleAnnStatus(ann)}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors"
                  >
                    {ann.isActive ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    onClick={() => openEditAnnModal(ann)}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDeleteAnnouncement(ann.id, ann.title)}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: USERS & ROLES CRUD (Admin only)                   */}
        {/* ======================================================== */}
        {activeTab === 'users' && isAdmin && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 text-xs text-stone-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-stone-900">Droits d'accès :</span>{' '}
                les comptes <strong>Administrateur</strong> et <strong>Utilisateur</strong> peuvent tous deux créer, modifier et supprimer les articles, photos et communiqués. Seul un <strong>Administrateur</strong> gère les comptes et la réinitialisation.
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              {envAdminUsername && (
                <div className="p-4 sm:p-5 border-b border-stone-100 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-600 font-sans">
                      <span className="font-bold text-amber-900">Administrateur</span>
                      <span>·</span>
                      <span className="font-mono">@{envAdminUsername}</span>
                      <span>·</span>
                      <span>Configuré via le serveur (.env)</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 mt-0.5">
                      Administrateur Principal
                    </h3>
                  </div>
                  <span className="text-[11px] text-amber-800 font-mono">Protégé par environnement</span>
                </div>
              )}

              {isLoadingUsers ? (
                <div className="p-10 text-center text-xs text-stone-400">Chargement des comptes...</div>
              ) : filteredAccounts.length > 0 ? (
                <div className="divide-y divide-stone-100">
                  {filteredAccounts.map((acc) => {
                    const isSelf = currentUser?.id === acc.id;
                    return (
                      <div key={acc.id} className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${acc.isActive ? 'hover:bg-stone-50/70' : 'bg-stone-50/80 opacity-70'}`}>
                        <div>
                          <div className="flex items-center gap-2 text-xs text-stone-500 font-sans flex-wrap">
                            <span className={`font-semibold ${acc.role === 'admin' ? 'text-amber-800' : 'text-emerald-800'}`}>
                              {acc.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
                            </span>
                            <span>·</span>
                            <span className="font-mono text-stone-700">@{acc.username}</span>
                            <span>·</span>
                            <span className={acc.isActive ? 'text-emerald-700' : 'text-stone-500'}>
                              {acc.isActive ? 'Actif' : 'Désactivé'}
                            </span>
                            {isSelf && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-stone-700">Vous</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-stone-900 mt-0.5">
                            {acc.displayName}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            onClick={() => handleToggleUserActive(acc)}
                            disabled={isSelf}
                            className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition-colors"
                          >
                            {acc.isActive ? 'Désactiver' : 'Activer'}
                          </button>
                          <button
                            onClick={() => openEditUserModal(acc)}
                            className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors"
                          >
                            Modifier
                          </button>
                          <button
                            onClick={() => handleDeleteUser(acc)}
                            disabled={isSelf}
                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 disabled:opacity-40 text-red-700 text-xs font-semibold rounded-lg transition-colors"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 text-center text-stone-400 text-sm">
                  Aucun compte utilisateur enregistré. Cliquez sur « + Ajouter un Compte » pour créer un accès rédacteur ou administrateur.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Database info and demo reset footer */}
        <div className="mt-16 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-stone-700">Stockage :</span>
            <span>
              {dbStatus?.activeType === 'mysql'
                ? `Base MySQL active (${dbStatus.database} sur ${dbStatus.host})`
                : 'Base locale active (fichier JSON /data/village_data.json)'}
            </span>
          </div>
          {isAdmin && (
            <button
              onClick={async () => {
                if (!window.confirm('Voulez-vous réinitialiser toutes les données aux valeurs de démonstration ?')) return;
                const res = await resetToDefaults();
                if (!res.ok) {
                  showToast(res.error || 'Échec de la réinitialisation.', 'error');
                  return;
                }
                showToast('Données réinitialisées aux valeurs par défaut.');
              }}
              className="text-stone-500 hover:text-red-700 underline transition-colors whitespace-nowrap"
            >
              Réinitialiser les données de démonstration
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL: ARTICLE (ADD & UPDATE)                            */}
      {/* ======================================================== */}
      {isArticleModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 font-sans">
                  {editingArticle ? 'Mise à jour' : 'Nouvelle Publication'}
                </span>
                <h2 className="text-xl font-display font-bold text-stone-900">
                  {editingArticle ? "Modifier l'Article" : 'Publier un Nouvel Article'}
                </h2>
              </div>
              <button onClick={() => setIsArticleModalOpen(false)} className="text-stone-400 hover:text-stone-700 p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Titre de l'Article *
                </label>
                <input
                  type="text"
                  required
                  value={articleForm.title}
                  onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                  placeholder="ex: Rénovation des fontaines d'eau vive par Tiwizi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Catégorie</label>
                  <select
                    value={articleForm.category}
                    onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value as NewsItem['category'] })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    {ARTICLE_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Date de publication</label>
                  <input
                    type="date"
                    value={articleForm.date}
                    onChange={(e) => setArticleForm({ ...articleForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">URL de l'image d'illustration</label>
                <input
                  type="text"
                  value={articleForm.image}
                  onChange={(e) => setArticleForm({ ...articleForm, image: e.target.value })}
                  placeholder="URL d'une image ou chemin local /src/assets/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-mono text-xs focus:outline-hidden focus:border-stone-900"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-stone-400">Presets :</span>
                  {SAMPLE_PHOTO_PRESETS.map((p, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setArticleForm({ ...articleForm, image: p.url })}
                      className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Résumé (Court paragraphe d'accroche)</label>
                <textarea
                  rows={2}
                  value={articleForm.summary}
                  onChange={(e) => setArticleForm({ ...articleForm, summary: e.target.value })}
                  placeholder="Bref résumé affiché sur la page d'accueil..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <RichTextEditor
                label="Contenu Complet de l'Article"
                required
                rows={8}
                value={articleForm.content}
                onChange={(val) => setArticleForm({ ...articleForm, content: val })}
                placeholder="Rédigez le texte complet de l'article ici... Utilisez la barre d'outils pour mettre en gras (**gras**), en italique (*italique*), insérer des liens [texte](url), des images, des titres ou des listes."
              />

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Mots-clés / Tags (séparés par des virgules)</label>
                <input
                  type="text"
                  value={articleForm.tags}
                  onChange={(e) => setArticleForm({ ...articleForm, tags: e.target.value })}
                  placeholder="Tiwizi, Eau, Tajmaât, Écologie"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsArticleModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-xs font-bold bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl transition-colors shadow-sm"
                >
                  {isSaving ? 'Enregistrement...' : (editingArticle ? 'Enregistrer les Modifications' : "Publier l'Article")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: PHOTO (ADD & UPDATE)                              */}
      {/* ======================================================== */}
      {isPhotoModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 font-sans">
                  {editingPhoto ? 'Mise à jour photo' : 'Nouvelle photo'}
                </span>
                <h2 className="text-xl font-display font-bold text-stone-900">
                  {editingPhoto ? 'Modifier la Photo' : 'Ajouter à la Médiathèque'}
                </h2>
              </div>
              <button onClick={() => setIsPhotoModalOpen(false)} className="text-stone-400 hover:text-stone-700 p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePhoto} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Titre de la Photo *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title}
                  onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })}
                  placeholder="ex: Vue matinale sur la crête d'Akfadou"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Catégorie</label>
                <select
                  value={photoForm.category}
                  onChange={(e) => setPhotoForm({ ...photoForm, category: e.target.value as GalleryMedia['category'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  {PHOTO_CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-stone-700">URL de la photo *</label>
                  <button
                    type="button"
                    onClick={() => photoFileInputRef.current?.click()}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Importer un fichier
                  </button>
                  <input
                    ref={photoFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handlePhotoFileSelect}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={photoForm.url}
                  onChange={(e) => setPhotoForm({ ...photoForm, url: e.target.value })}
                  placeholder="Lien vers l'image ou /src/assets/images/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-mono text-xs focus:outline-hidden focus:border-stone-900"
                />
                {photoUploadError && (
                  <p className="text-xs text-red-600 mt-1 font-medium">{photoUploadError}</p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-stone-400">Presets :</span>
                  {SAMPLE_PHOTO_PRESETS.map((p, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setPhotoForm({ ...photoForm, url: p.url })}
                      className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {photoForm.url && (
                <div className="h-36 rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
                  <img
                    src={photoForm.url}
                    alt="Aperçu"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_PHOTO_IMAGE;
                    }}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Description / Légende</label>
                <textarea
                  rows={2}
                  value={photoForm.description}
                  onChange={(e) => setPhotoForm({ ...photoForm, description: e.target.value })}
                  placeholder="Contexte, lieu précis ou date du cliché..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-xs font-bold bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl transition-colors shadow-sm"
                >
                  {isSaving ? 'Enregistrement...' : (editingPhoto ? 'Enregistrer' : 'Ajouter la Photo')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ANNOUNCEMENT (ADD & UPDATE)                       */}
      {/* ======================================================== */}
      {isAnnModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 font-sans">
                  {editingAnn ? 'Mise à jour communiqué' : 'Nouvelle information'}
                </span>
                <h2 className="text-xl font-display font-bold text-stone-900">
                  {editingAnn ? 'Modifier le Communiqué' : 'Créer un Communiqué'}
                </h2>
              </div>
              <button onClick={() => setIsAnnModalOpen(false)} className="text-stone-400 hover:text-stone-700 p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Titre du Communiqué *</label>
                <input
                  type="text"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  placeholder="ex: Réunion de Tajmaât concernant la fête du village"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Catégorie</label>
                  <select
                    value={annForm.category}
                    onChange={(e) => setAnnForm({ ...annForm, category: e.target.value as VillageAnnouncement['category'] })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    {ANNOUNCEMENT_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Priorité</label>
                  <select
                    value={annForm.priority}
                    onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value as 'high' | 'normal' })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    <option value="normal">Normale</option>
                    <option value="high">Urgente (Bannière d'Alerte)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Émetteur</label>
                  <input
                    type="text"
                    value={annForm.author}
                    onChange={(e) => setAnnForm({ ...annForm, author: e.target.value })}
                    placeholder="Tajmaât, Mairie..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={annForm.date}
                    onChange={(e) => setAnnForm({ ...annForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <RichTextEditor
                label="Message & Détails du Communiqué"
                required
                rows={4}
                value={annForm.content}
                onChange={(val) => setAnnForm({ ...annForm, content: val })}
                placeholder="Précisez les instructions, horaires, liens utiles [texte](url) ou informations importantes..."
              />

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={annForm.isActive}
                  onChange={(e) => setAnnForm({ ...annForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-stone-900 border-stone-300 focus:ring-stone-900"
                />
                <label htmlFor="isActiveCheck" className="text-xs font-medium text-stone-700 cursor-pointer">
                  Activer immédiatement ce communiqué sur le portail public
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAnnModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-xs font-bold bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl transition-colors shadow-sm"
                >
                  {isSaving ? 'Enregistrement...' : (editingAnn ? 'Enregistrer' : "Diffuser l'Annonce")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: USER ACCOUNT (ADD & UPDATE - Admin only)          */}
      {/* ======================================================== */}
      {isUserModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 font-sans">
                  {editingUser ? 'Mise à jour du compte' : 'Nouveau compte'}
                </span>
                <h2 className="text-xl font-display font-bold text-stone-900">
                  {editingUser ? `Modifier @${editingUser.username}` : 'Créer un Compte'}
                </h2>
              </div>
              <button onClick={() => setIsUserModalOpen(false)} className="text-stone-400 hover:text-stone-700 p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Identifiant de connexion *
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingUser)}
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9._-]+"
                  value={userForm.username}
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                  placeholder="ex: redacteur1 ou karim"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-stone-100 disabled:text-stone-500 focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nom complet / affiché *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.displayName}
                  onChange={(e) => setUserForm({ ...userForm, displayName: e.target.value })}
                  placeholder="ex: Commission Culture"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Rôle</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                  disabled={Boolean(editingUser && currentUser?.id === editingUser.id)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-stone-100"
                >
                  <option value="user">Utilisateur (Articles, Photos, Communiqués)</option>
                  <option value="admin">Administrateur (Accès complet + Gestion des comptes)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {editingUser ? 'Nouveau mot de passe (laisser vide pour conserver)' : 'Mot de passe (min. 6 caractères) *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={editingUser ? 0 : 6}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder={editingUser ? 'Inchangé si vide' : 'Définir un mot de passe'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="userActiveCheck"
                  checked={userForm.isActive}
                  disabled={Boolean(editingUser && currentUser?.id === editingUser.id)}
                  onChange={(e) => setUserForm({ ...userForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-stone-900 border-stone-300 focus:ring-stone-900"
                />
                <label htmlFor="userActiveCheck" className="text-xs font-medium text-stone-700 cursor-pointer">
                  Compte actif (autorisé à se connecter)
                </label>
              </div>

              {userFormError && (
                <p className="text-xs text-red-600 font-medium">{userFormError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-xs font-bold bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl transition-colors shadow-sm"
                >
                  {isSaving ? 'Enregistrement...' : (editingUser ? 'Enregistrer' : 'Créer le Compte')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CHANGE OWN PASSWORD                               */}
      {/* ======================================================== */}
      {isPwdModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <h2 className="text-lg font-display font-bold text-stone-900">
                Modifier mon mot de passe
              </h2>
              <button onClick={() => setIsPwdModalOpen(false)} className="text-stone-400 hover:text-stone-700 p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleChangeOwnPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Mot de passe actuel *</label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Nouveau mot de passe (min. 6 caractères) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Confirmer le nouveau mot de passe *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-hidden focus:border-stone-900"
                />
              </div>

              {pwdError && (
                <p className="text-xs text-red-600 font-medium">{pwdError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsPwdModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-xs font-bold bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl transition-colors shadow-sm"
                >
                  {isSaving ? 'Mise à jour...' : 'Mettre à jour'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;

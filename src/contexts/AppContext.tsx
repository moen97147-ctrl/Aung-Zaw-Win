import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore/lite';
import { auth, db, googleProvider, MAIN_ADMIN_EMAIL } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS, SEED_CATEGORIES, SEED_SOLUTIONS } from '../data/seedData';
import { translations, type TranslationDict } from '../i18n/translations';
import { getSiteSettings, listCategories, listSolutions } from '../services/firestore';
import type { Category, Language, SiteSettings, SolutionItem } from '../types/models';

const LANG_KEY = 'xt_solar_lang';
const COMPARE_KEY = 'xt_solar_compare_ids';
export const MAX_COMPARE = 4;

interface AppContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  t: TranslationDict;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resetAdminPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  siteSettings: SiteSettings;
  refreshSiteSettings: () => Promise<void>;
  navCategories: Category[];
  navSolutions: SolutionItem[];
  refreshNavData: () => Promise<void>;
  compareIds: string[];
  toggleCompare: (productId: string) => { added: boolean; limitReached?: boolean };
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function mergeSettings(remote: Partial<SiteSettings> | null): SiteSettings {
  if (!remote) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...remote,
    social: { ...DEFAULT_SITE_SETTINGS.social, ...(remote.social || {}) },
    seo: { ...DEFAULT_SITE_SETTINGS.seo, ...(remote.seo || {}) },
    homepage: {
      ...DEFAULT_SITE_SETTINGS.homepage,
      ...(remote.homepage || {}),
      sectionVisibility: {
        ...DEFAULT_SITE_SETTINGS.homepage.sectionVisibility,
        ...(remote.homepage?.sectionVisibility || {}),
      },
    },
    about: {
      ...DEFAULT_SITE_SETTINGS.about,
      ...(remote.about || {}),
    },
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'my' ? 'my' : 'en';
    } catch {
      return 'en';
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_COMPARE) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [navCategories, setNavCategories] = useState<Category[]>(
    SEED_CATEGORIES.map((c) => ({ ...c, createdAt: null, updatedAt: null }))
  );
  const [navSolutions, setNavSolutions] = useState<SolutionItem[]>(
    SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore
    }
  }, [compareIds]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      if (nextUser.email?.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }
      // Also verify optional /admins/{uid} document if provisioned via Admin SDK
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(snap.exists() && snap.data()?.role === 'main_admin');
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const refreshSiteSettings = useCallback(async () => {
    try {
      const remote = await getSiteSettings();
      if (remote) {
        setSiteSettings(mergeSettings(remote));
      }
    } catch {
      // Keep verified official defaults if offline or uninitialized
    }
  }, []);

  const refreshNavData = useCallback(async () => {
    try {
      const [cats, sols] = await Promise.all([listCategories(true), listSolutions(true)]);
      if (cats.length > 0) setNavCategories(cats);
      if (sols.length > 0) setNavSolutions(sols);
    } catch {
      // Keep structural navigation menus active even before first seed
    }
  }, []);

  useEffect(() => {
    void refreshSiteSettings();
    void refreshNavData();
  }, [refreshSiteSettings, refreshNavData]);

  const setLang = useCallback((l: Language) => setLangState(l), []);
  const toggleLang = useCallback(() => setLangState((prev) => (prev === 'en' ? 'my' : 'en')), []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const resetAdminPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const toggleCompare = useCallback(
    (productId: string): { added: boolean; limitReached?: boolean } => {
      if (compareIds.includes(productId)) {
        setCompareIds((prev) => prev.filter((id) => id !== productId));
        return { added: false };
      }
      if (compareIds.length >= MAX_COMPARE) {
        return { added: false, limitReached: true };
      }
      setCompareIds((prev) => [...prev, productId]);
      return { added: true };
    },
    [compareIds]
  );

  const removeCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: translations[lang],
      user,
      authReady,
      isAdmin,
      signInWithGoogle,
      signInWithEmail,
      resetAdminPassword,
      logout,
      siteSettings,
      refreshSiteSettings,
      navCategories,
      navSolutions,
      refreshNavData,
      compareIds,
      toggleCompare,
      removeCompare,
      clearCompare,
    }),
    [
      lang,
      setLang,
      toggleLang,
      user,
      authReady,
      isAdmin,
      signInWithGoogle,
      signInWithEmail,
      resetAdminPassword,
      logout,
      siteSettings,
      refreshSiteSettings,
      navCategories,
      navSolutions,
      refreshNavData,
      compareIds,
      toggleCompare,
      removeCompare,
      clearCompare,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  getUserPreferences,
  loadExperienceStore,
  saveExperienceStore,
  updateUserPreferences,
} from '../services/experienceService';

const ExperienceContext = createContext(null);

export function ExperienceProvider({ children }) {
  const { user } = useAuth();
  const [store, setStore] = useState(loadExperienceStore);

  useEffect(() => {
    saveExperienceStore(store);
  }, [store]);

  const preferences = useMemo(() => getUserPreferences(store, user), [store, user]);

  const value = useMemo(() => ({
    store,
    preferences,
    setFeaturedBadge: (featuredBadgeId) => {
      setStore((current) => updateUserPreferences(current, user, { featuredBadgeId }));
    },
  }), [preferences, store, user]);

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience() {
  const context = useContext(ExperienceContext);

  if (!context) {
    throw new Error('useExperience must be used inside <ExperienceProvider>');
  }

  return context;
}

export default ExperienceContext;

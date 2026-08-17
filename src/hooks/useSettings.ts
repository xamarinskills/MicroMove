import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import { useAuthStore } from '../store/auth.store';

export function useSettings() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<string | null>(null);
  
  // local is the working copy
  const [local, setLocal] = useState<any>(null);
  const [dirtyMap, setDirtyMap] = useState<Record<string, boolean>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const { data: serverState, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/api/settings'),
  });

  // ── 3.10 + 3.11: Apply appearance settings to the DOM when they change ──────
  // Font size scaling (3.10)
  useEffect(() => {
    const fontSizePx = local?.appearance?.font_size
    if (!fontSizePx) return
    // Apply to root so rem units scale everywhere
    document.documentElement.style.fontSize = `${fontSizePx}px`
  }, [local?.appearance?.font_size])

  // System theme detection & class syncing
  useEffect(() => {
    const theme = local?.appearance?.theme
    if (!theme) return

    try {
      localStorage.setItem('mm_theme_pref', theme)
    } catch (e) {}

    const applyTheme = (isDark: boolean) => {
      const root = document.documentElement;
      root.setAttribute('data-theme', isDark ? 'dark' : 'light');
      if (isDark) {
        root.classList.add('dark-theme');
        root.classList.remove('light-theme');
      } else {
        root.classList.add('light-theme');
        root.classList.remove('dark-theme');
      }
    }

    if (theme === 'auto') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      applyTheme(mq.matches)
      const listener = (e: MediaQueryListEvent) => applyTheme(e.matches)
      mq.addEventListener('change', listener)
      return () => mq.removeEventListener('change', listener)
    } else {
      applyTheme(theme === 'dark')
    }
  }, [local?.appearance?.theme])

  // Accent color CSS variable syncing
  useEffect(() => {
    const accent = local?.appearance?.accent;
    if (!accent) return;

    const hexToRgb = (hex: string) => {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
    };

    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-rgb', hexToRgb(accent));
  }, [local?.appearance?.accent]);

  // Deep clone to local when server state changes
  useEffect(() => {
    if (serverState) {
      setLocal(JSON.parse(JSON.stringify(serverState)));
      setDirtyMap({});
    }
  }, [serverState]);


  const updateField = (section: string, path: string, value: any) => {
    setLocal((prev: any) => {
      if (!prev) return prev;
      
      const updated = { ...prev };
      const parts = path.split('.');
      let current = updated;
      
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i];
        if (!current[part]) current[part] = {};
        current[part] = { ...current[part] };
        current = current[part];
      }
      
      current[parts[parts.length - 1]] = value;
      return updated;
    });

    setDirtyMap((prev) => ({ ...prev, [section]: true }));
  };

  const saveMutation = useMutation({
    mutationFn: ({ section, payload }: { section: string; payload: any }) => {
      // Map section to correct endpoint
      let endpoint = `/api/settings/${section}`;
      if (section === 'exercises') endpoint = '/api/settings/exercise-preferences';
      return api.patch(endpoint, payload);
    },
    onSuccess: (data, variables) => {
      const { section } = variables;
      setDirtyMap((prev) => ({ ...prev, [section]: false }));
      showToast('Saved!');
      // Update the main server state using the local representation to match getSettings structure
      queryClient.setQueryData(['settings'], (old: any) => {
        const updatedSection = local && local[section] !== undefined ? local[section] : data;
        const res = { ...old, [section]: updatedSection };
        if (section === 'accessibility' && local?.preferences) {
          res.preferences = { ...old.preferences, ...local.preferences };
        }
        return res;
      });
      // Synchronize frontend auth store state
      if (section === 'profile') {
        useAuthStore.getState().refreshSession();
      }
    },
    onError: () => {
      showToast('Error saving settings');
    }
  });

  const saveSection = (section: string) => {
    if (!local) return;

    let payload: Record<string, unknown>;

    if (section === 'exercises') {
      // Remap frontend keys → API contract keys
      const ex = local.exercises || {};
      const diffArr: string[] = Array.isArray(ex.difficulty) ? ex.difficulty : ex.difficulty ? [ex.difficulty] : ['Beginner'];
      payload = {
        preferred_categories: ex.categories ?? [],
        // Store full multi-select array AND single primary value
        preferred_difficulty: diffArr[0]?.toLowerCase() ?? 'beginner',
        preferred_difficulties: diffArr.map((d: string) => d.toLowerCase()),
        audio_coaching_enabled: ex.audio_cues ?? false,
        exercise_position: ex.position ?? [],
        exercise_randomise: ex.randomise ?? true,
        pain_areas: ex.pain_areas ?? [],
        posture_check_enabled: ex.posture_check_enabled ?? true,
        always_skip_readiness: ex.always_skip_readiness ?? false,
      };
    } else if (section === 'accessibility') {
      payload = {
        ...(local.accessibility || {}),
        volume: local.preferences?.volume ?? 60,
      };
    } else {
      payload = local[section] || {};
    }

    saveMutation.mutate({ section, payload });
  };

  const resetSection = (section: string) => {
    if (!serverState) return;
    
    setLocal((prev: any) => ({
      ...prev,
      [section]: JSON.parse(JSON.stringify((serverState as any)[section] || {})),
    }));
    setDirtyMap((prev) => ({ ...prev, [section]: false }));
  };

  // Special account deletion mutation
  const deleteAccountMutation = useMutation({
    mutationFn: (password: string) => api.delete('/api/settings/account', { confirmation: 'DELETE MY ACCOUNT', password }),
    onSuccess: () => {
      showToast('Account deleted. Redirecting...');
      // Allow components to handle redirect or signout
    }
  });

  // Security settings queries & mutations
  const { data: sessions, isLoading: isLoadingSessions, refetch: refetchSessions } = useQuery({
    queryKey: ['settings-sessions'],
    queryFn: () => api.get(ROUTES.SET.listSessions),
  });

  const changePasswordMutation = useMutation({
    mutationFn: (payload: any) => api.patch(ROUTES.SET.changePassword, payload),
    onSuccess: () => {
      showToast('Password changed successfully');
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (sessionId: string) => api.delete(ROUTES.SET.revokeSession(sessionId)),
    onSuccess: () => {
      showToast('Session revoked');
      queryClient.invalidateQueries({ queryKey: ['settings-sessions'] });
      refetchSessions();
    },
  });

  const signOutOthersMutation = useMutation({
    mutationFn: () => api.post(ROUTES.AUTH.signout, { scope: 'others' }),
    onSuccess: () => {
      showToast('All other sessions signed out');
      queryClient.invalidateQueries({ queryKey: ['settings-sessions'] });
      refetchSessions();
    },
    onError: (err: any) => {
      showToast(err.message || 'Failed to sign out other sessions');
    }
  });

  const hasChanges = Object.values(dirtyMap).some(Boolean);

  return {
    serverState,
    local,
    isLoading,
    dirtyMap,
    hasChanges,
    updateField,
    saveSection,
    resetSection,
    toast,
    showToast,
    deleteAccountMutation,
    sessions,
    isLoadingSessions,
    refetchSessions,
    changePasswordMutation,
    revokeSessionMutation,
    signOutOthersMutation,
  };
}

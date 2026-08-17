import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

import { toast } from '../components/ToastProvider';

export const DEFAULT_SCHEDULE_SETTINGS = {
  work_start: '09:00',
  work_end: '18:00',
  break_interval_min: 45,
  notif_ex: true,
  notif_pos: true,
  notif_hyd: true,
  notif_eye: true,
  notif_eod: true,
  notif_morn: false,
  notif_hrv: false,
  preferences: {
    active_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    sound_mode: 'on',
    volume: 60,
    theme: 'chime',
    voice: false,
    dimming: false,
    preview: true,
    dnd_calendar: false,
    dnd_typing: true,
    dnd_focus: false,
    dnd_manual: false,
    dnd_duration: 30,
    notif_style: 'widget',
    allow_snooze: true,
    snooze_min: 5,
    snooze_max: 2,
  }
};

export function useScheduleSettings() {
  const queryClient = useQueryClient();

  // Fetch settings from API
  const { data: serverState, isLoading, error } = useQuery({
    queryKey: ['scheduleSettings'],
    queryFn: () => api.get(ROUTES.SCHED.settings),
    // If backend doesn't exist yet, we could fallback, but we assume it exists.
  });

  const normalizedServerState = useMemo(() => {
    if (!serverState) return null;
    return {
      ...DEFAULT_SCHEDULE_SETTINGS,
      ...serverState,
      preferences: {
        ...DEFAULT_SCHEDULE_SETTINGS.preferences,
        ...(serverState?.preferences || {}),
      },
    };
  }, [serverState]);

  const [localState, setLocalState] = useState<any>(DEFAULT_SCHEDULE_SETTINGS);

  // Initialize or re-sync local state when server state arrives/changes
  useEffect(() => {
    if (normalizedServerState) {
      setLocalState(JSON.parse(JSON.stringify(normalizedServerState)));
    }
  }, [normalizedServerState]);

  // isDirty: strictly compares local to normalized server state
  const isDirty = useMemo(() => {
    if (!normalizedServerState || !localState) return false;
    return JSON.stringify(normalizedServerState) !== JSON.stringify(localState);
  }, [normalizedServerState, localState]);

  // Deep update a field given a path (e.g. 'preferences.sound_mode' or 'work_start')
  const updateField = (path: string, value: any) => {
    setLocalState((prev: any) => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let current = next;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) current[parts[i]] = {};
        current = current[parts[i]];
      }
      current[parts[parts.length - 1]] = value;
      return next;
    });
  };

  // Shortcut for updating preference fields
  const updatePref = (key: string, value: any) => {
    updateField(`preferences.${key}`, value);
  };

  const saveMutation = useMutation({
    mutationFn: (newSettings: any) => api.patch(ROUTES.SCHED.settings, newSettings),
    onSuccess: (data) => {
      const normalizedData = {
        ...DEFAULT_SCHEDULE_SETTINGS,
        ...data,
        preferences: {
          ...DEFAULT_SCHEDULE_SETTINGS.preferences,
          ...(data?.preferences || {}),
        },
      };
      // Update React Query cache
      queryClient.setQueryData(['scheduleSettings'], normalizedData);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      // Sync local state
      setLocalState(JSON.parse(JSON.stringify(normalizedData)));
      toast.success('Schedule settings saved successfully!');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to save schedule settings.');
    }
  });

  const save = () => {
    if (localState && isDirty) {
      saveMutation.mutate(localState);
    }
  };

  const reset = () => {
    if (normalizedServerState) {
      setLocalState(JSON.parse(JSON.stringify(normalizedServerState)));
    }
  };

  const resetToDefaults = () => {
    saveMutation.mutate(DEFAULT_SCHEDULE_SETTINGS);
  };

  return {
    local: localState,
    server: serverState,
    isLoading,
    error,
    isDirty,
    updateField,
    updatePref,
    save,
    reset,
    resetToDefaults,
    isSaving: saveMutation.isPending
  };
}

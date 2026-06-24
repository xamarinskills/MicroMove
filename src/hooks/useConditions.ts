import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import { useAuthStore } from '../store/auth.store';

export interface ConditionStats {
  val: string;
  label: string;
}

export interface ConditionSolution {
  icon: string;
  name: string;
  desc: string;
}

export interface ConditionExercise {
  emoji: string;
  name: string;
  dur: string;
}

export interface Condition {
  id: string;
  slug?: string;
  body_region?: string; // used for activeZone
  zone?: string; // legacy fallback
  cat?: string;
  emoji?: string;
  icon?: string;
  name: string;
  alias?: string;
  severity: 'high' | 'medium' | 'low';
  cause?: string;
  description?: string;
  fullCause?: string;
  tags: string[];
  solutions?: ConditionSolution[];
  exercises: ConditionExercise[];
  safe_exercises?: any[]; // For detail view
  blocked_exercises?: any[]; // For detail view
  warning?: string;
  stats?: ConditionStats[];
  category?: string;
  category_label?: string;
  accent_color?: string;
  medical_alias?: string;
  short_cause?: string;
  full_cause?: string;
  warning_text?: string;
  exercise_count?: number;
}

export interface UserCondition {
  id: string;
  user_id: string;
  condition_id: string;
  severity: 'high' | 'medium' | 'low';
  notes?: string;
  created_at?: string;
}

export function useConditions() {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const [activeZone, setActiveZone] = useState<string | null>('all');
  const [drawerConditionSlug, setDrawerConditionSlug] = useState<string | null>(null);

  // 1. All conditions (Public)
  const allConditions = useQuery<Condition[]>({
    queryKey: ['conditions', 'all'],
    queryFn: async () => {
      const res = await api.get<{ conditions: Condition[] }>(ROUTES.COND.list);
      return res.conditions || [];
    },
    staleTime: Infinity,
  });

  // 2. User tracked conditions
  const userConditions = useQuery<UserCondition[]>({
    queryKey: ['user-conditions'],
    queryFn: async () => {
      const res = await api.get<{ tracked_conditions: any[] }>(ROUTES.COND.user);
      return (res.tracked_conditions || []).map((uc: any) => ({
        id: uc.id,
        user_id: uc.user_id,
        condition_id: uc.condition?.id ?? uc.condition_id,
        severity: uc.severity,
        notes: uc.notes,
        created_at: uc.tracked_at,
      }));
    },
    enabled: isAuthenticated,
  });

  // 3. Safe exercises
  const safeExercises = useQuery<any[]>({
    queryKey: ['safe-exercises'],
    queryFn: async () => {
      const res = await api.get<{ exercises: any[] }>(ROUTES.COND.safeExercises);
      return res.exercises || [];
    },
    enabled: isAuthenticated,
  });

  // 4. Drawer detail condition (fetch full details when selected)
  const drawerCondition = useQuery<Condition>({
    queryKey: ['condition-detail', drawerConditionSlug],
    queryFn: () => api.get(ROUTES.COND.bySlug(drawerConditionSlug!)),
    enabled: !!drawerConditionSlug,
  });

  // Mutations
  const trackCondition = useMutation({
    mutationFn: (data: { condition_id: string; severity: string; notes?: string }) => 
      api.post(ROUTES.COND.user, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-conditions'] });
      queryClient.invalidateQueries({ queryKey: ['safe-exercises'] });
    },
  });

  const untrackCondition = useMutation({
    mutationFn: (userConditionId: string) => 
      api.delete(ROUTES.COND.deleteUser(userConditionId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-conditions'] });
      queryClient.invalidateQueries({ queryKey: ['safe-exercises'] });
    },
  });

  // Helpers
  const isTracking = (conditionId: string) => {
    return userConditions.data?.some((uc) => uc.condition_id === conditionId) ?? false;
  };

  const getSeverity = (conditionId: string) => {
    return userConditions.data?.find((uc) => uc.condition_id === conditionId)?.severity;
  };

  const getUserConditionId = (conditionId: string) => {
    return userConditions.data?.find((uc) => uc.condition_id === conditionId)?.id;
  };

  return {
    // Queries
    allConditions,
    userConditions,
    safeExercises,
    drawerCondition,
    
    // State
    activeZone,
    setActiveZone,
    drawerConditionSlug,
    setDrawerConditionSlug,
    
    // Mutations
    trackCondition,
    untrackCondition,
    
    // Helpers
    isTracking,
    getSeverity,
    getUserConditionId,
  };
}

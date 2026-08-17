import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { BodyRecoveryData, BodyRecoveryState, RecoveryInsight, RecoveryStatus } from '../types/bodyRecovery.types';

function validateRecoveryScore(score: unknown): number {
  if (typeof score === 'number' && !isNaN(score) && score >= 0 && score <= 100) {
    return Math.round(score);
  }
  return 0;
}

function validateRecoveryStatus(status: unknown): RecoveryStatus {
  if (typeof status === 'string' && ['OPTIMAL', 'MODERATE', 'POOR'].includes(status)) {
    return status as RecoveryStatus;
  }
  return 'UNKNOWN';
}

function validateInsights(insights: unknown): RecoveryInsight[] {
  if (Array.isArray(insights)) {
    return insights
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        icon: typeof item.icon === 'string' ? item.icon : 'Activity',
        title: typeof item.title === 'string' ? item.title : 'Insight',
        description: typeof item.description === 'string' ? item.description : '',
      }));
  }
  return [];
}

export function useBodyRecovery(overrideUserId?: string): BodyRecoveryState {
  const [data, setData] = useState<BodyRecoveryData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchBodyRecovery = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      let targetUserId = overrideUserId;

      if (!targetUserId) {
        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;
        targetUserId = sessionData.session?.user?.id;
      }

      if (!targetUserId) {
        setData(null);
        setIsLoading(false);
        return;
      }

      const { data: record, error: dbErr } = await supabase
        .from('body_recovery')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dbErr) throw dbErr;

      if (!record) {
        setData(null);
      } else {
        const validatedData: BodyRecoveryData = {
          id: String(record.id ?? ''),
          user_id: String(record.user_id ?? targetUserId),
          recovery_score: validateRecoveryScore(record.recovery_score),
          sleep_quality: typeof record.sleep_quality === 'number' ? record.sleep_quality : 0,
          hrv: typeof record.hrv === 'number' ? record.hrv : 0,
          resting_hr: typeof record.resting_hr === 'number' ? record.resting_hr : 0,
          muscle_soreness: typeof record.muscle_soreness === 'number' ? record.muscle_soreness : 1,
          status: validateRecoveryStatus(record.status),
          insights: validateInsights(record.insights),
          created_at: String(record.created_at ?? new Date().toISOString()),
          updated_at: String(record.updated_at ?? new Date().toISOString()),
        };
        setData(validatedData);
      }
    } catch (err) {
      const errObj = err instanceof Error ? err : new Error('Failed to fetch body recovery data');
      setError(errObj);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [overrideUserId]);

  useEffect(() => {
    fetchBodyRecovery();
  }, [fetchBodyRecovery]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchBodyRecovery,
  };
}

export default useBodyRecovery;

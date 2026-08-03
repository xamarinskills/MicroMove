export type RecoveryStatus = 'OPTIMAL' | 'MODERATE' | 'POOR' | 'UNKNOWN';

export interface RecoveryInsight {
  icon: string;
  title: string;
  description: string;
}

export interface BodyRecoveryData {
  id: string;
  user_id: string;
  recovery_score: number;
  sleep_quality: number;
  hrv: number;
  resting_hr: number;
  muscle_soreness: number;
  status: RecoveryStatus;
  insights: RecoveryInsight[];
  created_at: string;
  updated_at: string;
}

export interface BodyRecoveryState {
  data: BodyRecoveryData | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

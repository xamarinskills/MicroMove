// ─── Auth Request Bodies ──────────────────────────────────────────────────────

export interface SignUpBody {
  email: string;
  password: string;
  display_name?: string;
}

export interface SignInBody {
  email: string;
  password: string;
}

export interface ForgotPasswordBody {
  email: string;
}

export interface ResetPasswordBody {
  password: string;
}

export interface VerifyEmailQuery {
  token_hash: string;
  type: 'email' | 'recovery' | 'invite' | 'magiclink' | 'email_change';
}

export interface ResendVerificationBody {
  email: string;
}

// ─── Auth Response Shapes ─────────────────────────────────────────────────────

export interface SessionData {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  token_type: 'bearer';
}

export interface AuthUserData {
  id: string;
  email: string | undefined;
  email_confirmed_at?: string | null;
  created_at: string;
}

export interface SignInResponseData {
  session: SessionData;
  user: AuthUserData;
}

// ─── Profile Shape (from public.profiles) ────────────────────────────────────

export interface ProfileData {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: 'user' | 'coach' | 'admin';
  plan: 'free' | 'basic' | 'pro' | 'team';
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeResponseData {
  user: AuthUserData;
  profile: ProfileData;
}

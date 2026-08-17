/**
 * Express Request type augmentation for the MicroMove API.
 *
 * Adds domain-level user context attached by `requireAuth` / `optionalAuth`
 * middleware. Route handlers should treat `req.user` as undefined on public
 * routes and defined (with all fields present) on protected routes.
 *
 * The shape here reflects public.profiles columns, NOT the raw Supabase
 * auth.users JWT — role, plan, and display_name are fetched from the DB.
 */
declare global {
  namespace Express {

    /**
     * The authenticated MicroMove user attached to the request.
     * All fields are guaranteed non-null when set by requireAuth.
     */
    interface AuthUser {
      /** UUID from auth.users — primary key across entire system */
      id: string;
      /** Verified email address from auth.users */
      email: string;
      /** From public.profiles.role — controls access to coach/admin features */
      role: 'user' | 'coach' | 'admin';
      /** From public.profiles.plan — controls feature availability */
      plan: 'free' | 'basic' | 'basic_plus' | 'pro' | 'pro_plus' | 'team';
      /** From public.profiles.display_name — UI display only */
      display_name: string;
    }

    interface Request {
      /**
       * Verified MicroMove user context.
       * Set by `requireAuth` or `optionalAuth` middleware.
       * Undefined on unauthenticated / public routes.
       */
      user?: AuthUser;

      /**
       * Raw Bearer token extracted from the Authorization header.
       * Required for user-context Supabase calls (e.g. signOut, updateUser).
       * Set alongside `req.user` — always present when `req.user` is defined.
       */
      token?: string;
    }
  }
}

export {};

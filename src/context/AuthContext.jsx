/* eslint-disable react-refresh/only-export-components */
// src/context/AuthContext.jsx
// Global auth state — wraps the entire app. Provides useAuth() hook.
// Delegated to Zustand auth store to avoid duplicate Supabase initialization and lock collisions.

import { createContext, useContext } from 'react';
import { useAuthStore } from '../store/auth.store';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const { user, isLoading, isAuthenticated } = useAuthStore();

    const signOut = async () => {
        try {
            await supabase.auth.signOut();
        } finally {
            useAuthStore.getState().clearUser();
        }
    };

    const value = {
        user,
        session: null,
        loading: isLoading,
        isAuthenticated,
        signOut,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

/** Access auth state from any component. */
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Lock to 5173 — prevents silent drift to 5174 when another process already
  // holds 5173 (which caused the Supabase Site URL mismatch bug).
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently switching to 5174
  },
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  optimizeDeps: {
    include: [
      '@supabase/supabase-js',
      '@supabase/auth-js',
      '@supabase/postgrest-js',
      '@supabase/realtime-js',
      '@supabase/storage-js',
      '@supabase/functions-js',
      'tslib',
      // Dashboard V2 dependencies — force ESM pre-bundling for CJS interop
      'lottie-react',
      'recharts',
    ],
  },
  build: {
    commonjsOptions: {
      include: [/tslib/, /node_modules/],
    },
  },
})



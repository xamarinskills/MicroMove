import { Request } from 'express';
import { env } from '@/config/env';

/**
 * Safely resolves the redirect destination URL based on the request's origin.
 * Validates the origin against whitelisted environments (local, production, Netlify subdomains)
 * to prevent open redirect vulnerabilities (CWE-601).
 *
 * @param req Express Request object
 * @param path Destination path (e.g. '/auth/verify-email')
 */
export function getSafeRedirectUrl(req: Request, path: string): string {
  const origin = req.get('origin') || req.get('referer');
  const defaultUrl = env.FRONTEND_URL.split(',')[0].trim();

  if (!origin) {
    return `${defaultUrl}${path}`;
  }

  let originUrl: string;
  try {
    const parsed = new URL(origin);
    originUrl = `${parsed.protocol}//${parsed.host}`;
  } catch (err) {
    return `${defaultUrl}${path}`;
  }

  const allowedOrigins = env.FRONTEND_URL.split(',').map((u) => u.trim());
  const isAllowed =
    allowedOrigins.includes(originUrl) ||
    originUrl.startsWith('http://localhost:') ||
    originUrl === 'https://qa-micro-move.netlify.app' ||
    originUrl === 'https://dev-micromove.vercel.app' ||
    /^https:\/\/dev-micromove[a-z0-9-]*\.vercel\.app$/.test(originUrl) ||
    /^https:\/\/micromove[a-z0-9-]*\.vercel\.app$/.test(originUrl) ||
    /^https:\/\/[a-z0-9-]+--micro-move\.netlify\.app$/.test(originUrl);

  if (isAllowed) {
    return `${originUrl}${path}`;
  }

  return `${defaultUrl}${path}`;
}

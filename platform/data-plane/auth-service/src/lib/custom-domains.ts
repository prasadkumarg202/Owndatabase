import type { FastifyRequest } from 'fastify';
import { authPublicUrl } from '../config.js';
import { db } from './db.js';
import { redisSub } from './redis.js';
import { DomainMap } from './domains.js';

/** One map of verified custom domains for the whole auth service (URL rewriting + public URLs). */
export const domains = new DomainMap(db, redisSub);

/** The host the browser used (Caddy sets X-Forwarded-Host; first value if repeated). */
const requestHost = (req: FastifyRequest) =>
  String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '').split(',')[0]!.trim().toLowerCase();

/**
 * OAuth redirect_uri sent to Google/GitHub/… . When sign-in starts on the project's own verified
 * domain (https://api.example.com/auth/v1/authorize), the provider is told to come back to that
 * domain too, so its consent screen names the project's site instead of the platform host.
 * Anything else keeps the platform URL. The callback request arrives on the same host, so the
 * token exchange recomputes exactly the same value.
 */
export function oauthCallbackUrl(req: FastifyRequest, projectId: string): string {
  const host = requestHost(req);
  if (host && domains.projectFor(host) === projectId) return `https://${host}/auth/v1/callback`;
  return `${authPublicUrl}/v1/${projectId}/callback`;
}

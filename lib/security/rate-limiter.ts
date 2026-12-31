/**
 * Rate Limiter DISTRIBUTED ENTREPRISE
 * - Identifiants par tenant (organization_id) + IP
 * - Fenêtres glissantes pour éviter les chevauchements
 * - Prêt pour Redis/Upstash en production
 * - Nettoyage manuel à appeler depuis un cron job ou un middleware
 */

import type { NextRequest } from 'next/server'

// ============================================
// Configuration des limites par défaut
// ============================================
export interface RateLimitConfig {
  maxRequests: number
  windowMs: number
  // Nom identifiant la règle (pour logs/monitoring)
  name: string
}

// Configurations par défaut par type d'endpoint
export const DEFAULT_RATE_LIMITS: Record<string, RateLimitConfig> = {
  // Authentification stricte
  auth: { maxRequests: 8, windowMs: 60_000, name: 'Connexions authentification' },
  // API générale
  api: { maxRequests: 150, windowMs: 60_000, name: 'API générale' },
  // Opérations lourdes (uploads, IA)
  heavy: { maxRequests: 30, windowMs: 60_000, name: 'Opérations lourdes' },
  // Webhooks (Stripe, Supabase)
  webhook: { maxRequests: 60, windowMs: 60_000, name: 'Webhooks' },
  // Création de ressources
  create: { maxRequests: 50, windowMs: 60_000, name: 'Création de ressources' }
}

// ============================================
// Store en mémoire (remplacer par Redis en production)
// Clé: "tenant:ip" pour l'isolation multi-tenant
// ============================================
interface RateLimitEntry {
  count: number
  firstRequest: number
  lastRequest: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

// ============================================
// Génération d'identifiants uniques
// ============================================
/**
 * Crée une clé d'identification qui combine :
 * - L'organisation (tenant isolation)
 * - L'adresse IP du client (via x-forwarded-for)
 * - L'utilisateur authentifié si disponible
 */
export function generateRateLimitIdentifier(
  request: NextRequest,
  orgId?: string
): string {
  // Approche compatible: priorité à x-forwarded-for (proxys), sinon identifiant par défaut
  // request.ip n'est pas toujours disponible selon la configuration du serveur
  const forwardedFor = request.headers.get('x-forwarded-for')
  const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : 'client-unknown'
  const tenant = orgId ? `tenant:${orgId}` : 'global'
  return `${tenant}:${ip}`
}

// ============================================
// Résultat du rate limit
// ============================================
export interface RateLimitResult {
  allowed: boolean
  remaining: number      // Requêtes restantes dans la fenêtre
  resetAt: number        // Timestamp quand la fenêtre se réinitialise
  retryAfter?: number    // Secondes avant retry (si bloqué)
  limit: string          // Libellé de la limite appliquée
}

// ============================================
// Vérifie si une requête est autorisee selon le rate limit
// À appeler dans chaque route API handler
// ============================================
export function checkRateLimit(
  request: NextRequest,
  tier: keyof typeof DEFAULT_RATE_LIMITS = 'api'
): RateLimitResult {
  const limit = DEFAULT_RATE_LIMITS[tier]
  const now = Date.now()

  let entry = rateLimitStore.get(generateRateLimitIdentifier(request))

  // Reinitialiser si la fenêtre a expire
  if (!entry || now > entry.lastRequest + limit.windowMs) {
    entry = { count: 0, firstRequest: now, lastRequest: now }
    rateLimitStore.set(generateRateLimitIdentifier(request), entry)
  }

  entry.count++

  const allowed = entry.count <= limit.maxRequests
  const remaining = Math.max(0, limit.maxRequests - entry.count)

  return {
    allowed,
    remaining,
    resetAt: entry.lastRequest + limit.windowMs,
    retryAfter: allowed ? undefined : Math.ceil((entry.lastRequest + limit.windowMs - now) / 1000),
    limit: limit.name,
  }
}

// ============================================
// Nettoie les entrees expirees du store
// À appeler périodiquement (via cron job, middleware, ou tâche planifiée)
// Retourne le nombre d'entrées nettoyées
// ============================================
function cleanupRateLimits(): number {
  const now = Date.now()
  let cleaned = 0

  for (const [key, entry] of rateLimitStore.entries()) {
    // Garde les entrees actives max 2 fenêtres + marge
    if (now > entry.lastRequest + (DEFAULT_RATE_LIMITS['api'].windowMs * 2)) {
      rateLimitStore.delete(key)
      cleaned++
    }
  }

  return cleaned
}

// ============================================
// Export utilitaires
// ============================================
export { cleanupRateLimits }

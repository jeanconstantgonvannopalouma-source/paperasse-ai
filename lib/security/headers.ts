/**
 * Security Headers Middleware - Niveau Enterprise
 * Tous les en-têtes OWASP recommandés activés par défaut
 */
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ============================================
// Content Security Policy - Strict mais compatible
// ============================================
const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' https://js.stripe.com https://js.braintreegateway.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: https: blob:",
  "connect-src 'self' https://*.supabase.co https://api.openai.com wss://*.supabase.co",
  "frame-src https://js.stripe.com https://hooks.stripe.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

// ============================================
// Security Headers OWASP Top 10
// ============================================
const SECURITY_HEADERS = {
  // Content Security Policy (XSS protection)
  'Content-Security-Policy': CSP_POLICY,

  // Clickjacking protection
  'X-Frame-Options': 'DENY',

  // MIME type sniffing protection
  'X-Content-Type-Options': 'nosniff',

  // XSS protection (legacy defense en profondeur)
  'X-XSS-Protection': '1; mode=block',

  // Referrer policy - leak minimisation
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Permissions Policy (anciennement Feature-Policy)
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), autoplay=()',

  // HSTS - Forcer HTTPS pendant 1 an avec sous-domaines
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',

  // Cross-Origin policies
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

// ============================================
// Header de traçage sécurisé (pas de données sensibles)
// ============================================
const TRACING_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

// ============================================
// Middleware principal
// ============================================
export async function securityMiddleware(request: NextRequest) {
  const response = NextResponse.next()

  // Application de TOUS les headers de sécurité
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value)
  })

  // En-têtes de traçage (non sensibles, visibles par le client)
  // UTILISÉ POUR LE DEPANNAGE EN PRODUCTION - retirer avant déploiement si nécessaire
  response.headers.set('X-Paperasse-AI-Environment', process.env.NODE_ENV || 'development')

  return response
}

// Export du dictionnaire pour utilisation manuelle si besoin
export const securityHeaders = SECURITY_HEADERS

export { TRACING_HEADERS }

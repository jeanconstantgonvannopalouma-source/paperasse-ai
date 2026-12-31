import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient as createServiceClient } from '@supabase/supabase-js'

export interface SecureContext {
  user: any;
  orgId: string;
  supabase: any;
  admin: any;
}

/**
 * Contexte de sécurité rigoureux garantissant l'isolation des tenants (multi-tenant zero-trust).
 * Interdit tout fallback aveugle vers des organisations tierces ou des transactions d'autres utilisateurs.
 */
export async function getSecureOrgContext(request: NextRequest): Promise<SecureContext | { error: string; status: number }> {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              request.cookies.set(name, value)
            )
          } catch {
            // Le middleware gère l'écriture si nécessaire
          }
        },
      },
    }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'Non authentifié - Accès refusé', status: 401 }
  }

  const admin = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupération stricte de l'organisation liée au profil utilisateur
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError || !profile?.organization_id) {
    console.error(`[SECURITY ALERT] Utilisateur ${user.id} sans organisation associée tentant d'accéder à une ressource protégée.`)
    return { error: 'Aucune organisation rattachée à votre profil utilisateur', status: 403 }
  }

  return {
    user,
    orgId: profile.organization_id,
    supabase,
    admin,
  }
}

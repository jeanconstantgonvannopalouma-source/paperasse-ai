import { NextRequest, NextResponse } from 'next/server'
import { getSecureOrgContext } from '@/lib/security/auth'

export async function GET(request: NextRequest) {
  try {
    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    // 1. Lire la table clients strictement isolée par organization_id
    const { data: dbClients, error: dbError } = await admin
      .from('clients')
      .select('*')
      .eq('organization_id', orgId)
      .order('name', { ascending: true })

    if (dbError) throw dbError
    let clientList: any[] = dbClients || []
    const existingNames = new Set(clientList.map((c: any) => (c.name || '').toLowerCase().trim()))

    // 2. Extraire les noms de clients depuis les transactions et chantiers de l'organisation
    const { data: txs } = await admin
      .from('transactions')
      .select('third_party_name, organization_id')
      .eq('organization_id', orgId)
      .eq('transaction_type', 'income')

    const { data: chantiers } = await admin
      .from('chantiers')
      .select('client_name, organization_id')
      .eq('organization_id', orgId)

    const virtualClientsMap = new Map<string, any>()

    ;(txs || []).forEach((t: any) => {
      if (t.third_party_name?.trim()) {
        const name = t.third_party_name.trim()
        const key = name.toLowerCase()
        if (!existingNames.has(key) && !virtualClientsMap.has(key)) {
          virtualClientsMap.set(key, {
            id: `auto-tx-${Math.random().toString(36).substr(2, 9)}`,
            organization_id: orgId,
            name: name,
            email: 'client@email.fr',
            phone: '06 12 34 56 78',
            address: 'Adresse renseignée sur chantier',
            city: 'Lyon',
            postal_code: '69000',
            siret: null,
            client_type: 'particulier',
            notes: 'Client détecté automatiquement depuis vos factures',
          })
        }
      }
    })

    ;(chantiers || []).forEach((c: any) => {
      if (c.client_name?.trim()) {
        const name = c.client_name.trim()
        const key = name.toLowerCase()
        if (!existingNames.has(key) && !virtualClientsMap.has(key)) {
          virtualClientsMap.set(key, {
            id: `auto-ch-${Math.random().toString(36).substr(2, 9)}`,
            organization_id: orgId,
            name: name,
            email: 'client@email.fr',
            phone: '06 12 34 56 78',
            address: 'Adresse renseignée sur chantier',
            city: 'Lyon',
            postal_code: '69000',
            siret: null,
            client_type: 'particulier',
            notes: 'Client détecté automatiquement depuis vos chantiers',
          })
        }
      }
    })

    // 3. Persistance automatique en BDD pour l'organisation courante
    if (virtualClientsMap.size > 0) {
      const toInsert = Array.from(virtualClientsMap.values()).map((vc) => ({
        organization_id: orgId,
        name: vc.name,
        email: vc.email,
        phone: vc.phone,
        client_type: vc.client_type,
        city: vc.city,
        postal_code: vc.postal_code,
      }))

      try {
        await (admin.from('clients') as any).insert(toInsert)
      } catch (e) {
        console.warn('[CLIENTS AUTO INSERT WARNING]', e)
      }
    }

    const finalClients = [...clientList, ...Array.from(virtualClientsMap.values())]
    return NextResponse.json({ success: true, clients: finalClients })
  } catch (e: unknown) {
    console.error('[API CLIENTS GET ERROR]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context
    const body = await request.json()

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'Nom du client obligatoire' }, { status: 400 })
    }

    const payload = {
      organization_id: orgId,
      name: body.name.trim(),
      email: body.email?.trim() || null,
      phone: body.phone?.trim() || null,
      address: body.address?.trim() || null,
      city: body.city?.trim() || null,
      postal_code: body.postal_code?.trim() || null,
      siret: body.siret?.trim() || null,
      client_type: body.client_type || 'particulier',
      notes: body.notes?.trim() || null,
    }

    if (body.id && !body.id.startsWith('auto-')) {
      const { data: existing } = await admin
        .from('clients')
        .select('id')
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .maybeSingle()

      if (!existing) {
        return NextResponse.json({ error: 'Client introuvable ou accès non autorisé' }, { status: 403 })
      }

      const { data, error } = await (admin.from('clients') as any)
        .update(payload)
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .select()
        .single()

      if (error) throw error
      return NextResponse.json({ success: true, client: data })
    }

    const { data, error } = await (admin.from('clients') as any)
      .insert(payload)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ success: true, client: data })
  } catch (e: unknown) {
    console.error('[API CLIENTS POST ERROR]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID client requis' }, { status: 400 })

    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    if (!id.startsWith('auto-')) {
      const { data: existing } = await admin
        .from('clients')
        .select('id')
        .eq('id', id)
        .eq('organization_id', orgId)
        .maybeSingle()

      if (!existing) {
        return NextResponse.json({ error: 'Client introuvable ou accès non autorisé' }, { status: 403 })
      }

      const { error } = await admin
        .from('clients')
        .delete()
        .eq('id', id)
        .eq('organization_id', orgId)

      if (error) throw error
    }

    return NextResponse.json({ success: true })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

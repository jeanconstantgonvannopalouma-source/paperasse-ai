import { NextRequest, NextResponse } from 'next/server'
import { getSecureOrgContext } from '@/lib/security/auth'

export async function GET(request: NextRequest) {
  try {
    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    const { data: chantiers, error } = await admin
      .from('chantiers')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({ success: true, chantiers: chantiers || [] })
  } catch (e: unknown) {
    console.error('[API CHANTIERS GET ERROR]', e)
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
      return NextResponse.json({ error: 'Nom du chantier obligatoire' }, { status: 400 })
    }

    const payload = {
      organization_id: orgId,
      name: body.name.trim(),
      client_name: body.client_name?.trim() || null,
      address: body.address?.trim() || null,
      status: body.status || 'en_cours',
      budget: body.budget ? parseFloat(body.budget) : 0,
      start_date: body.start_date || null,
      end_date: body.end_date || null,
      description: body.description?.trim() || null,
    }

    if (body.id) {
      const { data: existing } = await admin
        .from('chantiers')
        .select('id')
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .maybeSingle()

      if (!existing) {
        return NextResponse.json({ error: 'Chantier introuvable ou accès non autorisé' }, { status: 403 })
      }

      const { data, error } = await (admin.from('chantiers') as any)
        .update(payload)
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .select()
        .single()

      if (error) throw error
      return NextResponse.json({ success: true, chantier: data })
    }

    const { data, error } = await (admin.from('chantiers') as any)
      .insert(payload)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ success: true, chantier: data })
  } catch (e: unknown) {
    console.error('[API CHANTIERS POST ERROR]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID du chantier requis' }, { status: 400 })

    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    const { data: existing } = await admin
      .from('chantiers')
      .select('id')
      .eq('id', id)
      .eq('organization_id', orgId)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ error: 'Chantier introuvable ou accès non autorisé' }, { status: 403 })
    }

    const { error } = await admin
      .from('chantiers')
      .delete()
      .eq('id', id)
      .eq('organization_id', orgId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

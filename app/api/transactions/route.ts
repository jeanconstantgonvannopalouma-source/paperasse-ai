import { NextRequest, NextResponse } from 'next/server'
import { getSecureOrgContext } from '@/lib/security/auth'

export async function GET(request: NextRequest) {
  try {
    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    // 1. Récupérer UNIQUEMENT les transactions de l'organisation
    const { data: rawTransactions, error: txError } = await admin
      .from('transactions')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })

    if (txError) throw txError
    const transactions = rawTransactions || []

    // 2. Récupérer les chantiers séparément
    const { data: chantiers } = await admin
      .from('chantiers')
      .select('id, name')
      .eq('organization_id', orgId)

    const chantiersMap = new Map((chantiers || []).map((c: any) => [c.id, c.name]))

    const formattedTransactions = transactions.map((t: any) => ({
      ...t,
      chantier_name: t.chantier_id ? chantiersMap.get(t.chantier_id) || null : null,
    }))

    return NextResponse.json({ success: true, transactions: formattedTransactions })
  } catch (e: unknown) {
    console.error('[API TRANSACTIONS GET ERROR]', e)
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

    if (!body.description?.trim() || body.amount === undefined) {
      return NextResponse.json({ error: 'Description et montant obligatoires' }, { status: 400 })
    }

    const payload = {
      organization_id: orgId,
      date: body.date || new Date().toISOString().split('T')[0],
      description: body.description.trim(),
      amount: parseFloat(body.amount) || 0,
      transaction_type: body.transaction_type || 'expense',
      category: body.category || 'divers',
      third_party_name: body.third_party_name?.trim() || null,
      chantier_id: body.chantier_id || null,
      payment_method: body.payment_method || 'virement',
      status: body.status || 'valide',
    }

    if (payload.chantier_id) {
      const { data: ch } = await admin
        .from('chantiers')
        .select('id')
        .eq('id', payload.chantier_id)
        .eq('organization_id', orgId)
        .maybeSingle()

      if (!ch) {
        return NextResponse.json({ error: 'Chantier associé invalide ou non autorisé' }, { status: 400 })
      }
    }

    if (body.id) {
      const { data: existing } = await admin
        .from('transactions')
        .select('id')
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .maybeSingle()

      if (!existing) {
        return NextResponse.json({ error: 'Transaction introuvable ou accès non autorisé' }, { status: 403 })
      }

      const { data, error } = await (admin.from('transactions') as any)
        .update(payload)
        .eq('id', body.id)
        .eq('organization_id', orgId)
        .select()
        .single()

      if (error) throw error
      return NextResponse.json({ success: true, transaction: data })
    }

    const { data, error } = await (admin.from('transactions') as any)
      .insert(payload)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ success: true, transaction: data })
  } catch (e: unknown) {
    console.error('[API TRANSACTIONS POST ERROR]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID transaction requis' }, { status: 400 })

    const context = await getSecureOrgContext(request)
    if ('error' in context) {
      return NextResponse.json({ error: context.error }, { status: context.status })
    }

    const { orgId, admin } = context

    const { data: existing } = await admin
      .from('transactions')
      .select('id')
      .eq('id', id)
      .eq('organization_id', orgId)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ error: 'Transaction introuvable ou accès non autorisé' }, { status: 403 })
    }

    const { error } = await admin
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('organization_id', orgId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}

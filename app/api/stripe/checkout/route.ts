import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { plan, returnUrl } = await req.json();

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    const isProTeam = plan === 'equipe';
    const priceAmount = isProTeam ? 5900 : 2900; // En centimes d'euros (59€ ou 29€ HT)
    const planName = isProTeam ? 'Paperasse AI - Plan Équipe & PME' : 'Paperasse AI - Artisan Solo';

    // Si Stripe n'est pas encore configuré en production, rediriger vers le dashboard avec confirmation démo
    if (!stripeSecretKey) {
      console.warn('STRIPE_SECRET_KEY absente. Mode démo activé.');
      return NextResponse.json({
        url: returnUrl || '/dashboard?subscribed=demo',
      });
    }

    // Appel à l'API Stripe Checkout Session
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'payment_method_types[0]': 'card',
        'mode': 'subscription',
        'line_items[0][price_data][currency]': 'eur',
        'line_items[0][price_data][product_data][name]': planName,
        'line_items[0][price_data][product_data][description]': 'Abonnement BTP sans engagement - Scan IA, Suivi chantier & FEC DGFIP',
        'line_items[0][price_data][unit_amount]': priceAmount.toString(),
        'line_items[0][price_data][recurring][interval]': 'month',
        'line_items[0][quantity]': '1',
        'success_url': `${returnUrl || 'https://paperasse-ai.vercel.app'}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
        'cancel_url': `${returnUrl || 'https://paperasse-ai.vercel.app'}/#tarifs`,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error?.message || 'Erreur Stripe Session');
    }

    const session = await response.json();

    return NextResponse.json({
      url: session.url,
    });

  } catch (error: any) {
    console.error('Erreur Checkout Stripe:', error);
    return NextResponse.json(
      { error: error?.message || 'Erreur lors de la création du paiement Stripe' },
      { status: 500 }
    );
  }
}
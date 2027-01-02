import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { customerId, returnUrl } = await req.json();
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey || !customerId) {
      return NextResponse.json({
        url: returnUrl || '/settings',
      });
    }

    const response = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'customer': customerId,
        'return_url': returnUrl || 'https://paperasse-ai.vercel.app/settings',
      }),
    });

    const portal = await response.json();

    return NextResponse.json({
      url: portal.url,
    });

  } catch (error: any) {
    console.error('Erreur Portail Stripe:', error);
    return NextResponse.json(
      { error: 'Impossible d’ouvrir le portail de facturation' },
      { status: 500 }
    );
  }
}
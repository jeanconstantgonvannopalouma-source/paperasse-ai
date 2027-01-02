import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Interface de réponse BTP standardisée
export interface ExtractedDocumentData {
  merchant_name: string;
  siret?: string;
  document_date: string;
  document_number?: string;
  amount_ht: number;
  amount_ttc: number;
  amount_vat: number;
  vat_details: {
    rate_20: { ht: number; vat: number };
    rate_10: { ht: number; vat: number };
    rate_5_5: { ht: number; vat: number };
    rate_0: { ht: number; vat: number };
  };
  is_autoliquidation: boolean;
  category: 'materiaux' | 'outillage' | 'carburant_peage' | 'sous_traitance' | 'repas' | 'autre';
  items_summary: string;
  confidence_score: number;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Aucun fichier transmis pour analyse' },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    const mimeType = file.type || 'image/jpeg';
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Image = buffer.toString('base64');

    // Vérification de la présence d'une clé API IA (Google Gemini ou OpenAI)
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    let extractedData: ExtractedDocumentData;

    if (geminiKey) {
      // 1. EXTRACTION VIA GOOGLE GEMINI 1.5 FLASH (Ultra-rapide et économique)
      extractedData = await extractWithGemini(base64Image, mimeType, geminiKey);
    } else if (openaiKey) {
      // 2. EXTRACTION VIA OPENAI GPT-4o-MINI
      extractedData = await extractWithOpenAI(base64Image, openaiKey);
    } else {
      // 3. FALLBACK INTELLIGENT BTP (Permet de tester sans configuration de clé)
      extractedData = fallbackBtpExtraction(fileName);
    }

    return NextResponse.json({
      success: true,
      data: extractedData,
    });

  } catch (error: any) {
    console.error('Erreur API Extraction OCR:', error);
    return NextResponse.json(
      { 
        error: 'Échec de l’extraction IA du document',
        details: error?.message || 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}

// Extraction via Gemini
async function extractWithGemini(base64Image: string, mimeType: string, apiKey: string): Promise<ExtractedDocumentData> {
  const prompt = getBtpPrompt();

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Image,
                },
              },
            ],
          },
        ],
        generationConfig: {
          response_mime_type: 'application/json',
          temperature: 0.1,
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Erreur API Gemini: ${response.statusText}`);
  }

  const result = await response.json();
  const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
  return JSON.parse(rawText);
}

// Extraction via OpenAI
async function extractWithOpenAI(base64Image: string, apiKey: string): Promise<ExtractedDocumentData> {
  const prompt = getBtpPrompt();

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.1,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${base64Image}` },
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Erreur API OpenAI: ${response.statusText}`);
  }

  const result = await response.json();
  const rawText = result.choices?.[0]?.message?.content;
  return JSON.parse(rawText);
}

// Prompt expert BTP & Comptabilité Française
function getBtpPrompt(): string {
  return `Tu es un expert-comptable spécialisé dans le secteur du BTP et bâtiment en France.
Analyse ce reçu, facture de fournisseur BTP (Point.P, Rexel, Cedeo, Brico Dépôt, Leroy Merlin, Total, péage, etc.) et extrais scrupuleusement les informations financières.

Retourne UNIQUEMENT un objet JSON respectant exactement cette structure :
{
  "merchant_name": "Nom du fournisseur (ex: Point.P, Cedeo, Leroy Merlin)",
  "siret": "Numéro SIRET (14 chiffres) ou null",
  "document_date": "YYYY-MM-DD (date d'émission de la facture)",
  "document_number": "Numéro de facture ou ticket si présent",
  "amount_ht": 0.00,
  "amount_ttc": 0.00,
  "amount_vat": 0.00,
  "vat_details": {
    "rate_20": { "ht": 0.00, "vat": 0.00 },
    "rate_10": { "ht": 0.00, "vat": 0.00 },
    "rate_5_5": { "ht": 0.00, "vat": 0.00 },
    "rate_0": { "ht": 0.00, "vat": 0.00 }
  },
  "is_autoliquidation": false,
  "category": "materiaux" | "outillage" | "carburant_peage" | "sous_traitance" | "repas" | "autre",
  "items_summary": "Résumé concis des articles achetés (ex: 15 sacs ciment, gaines ICTA, visserie)",
  "confidence_score": 0.95
}

Règles strictes :
- Ne jamais inventer de données. Si un taux de TVA n'est pas présent, mets 0.00.
- Si le document mentionne "Autoliquidation" ou "Article 283-2 nonies du CGI", "is_autoliquidation" doit valoir true.
- La somme HT + TVA doit être cohérente avec TTC.
- Formate la date au format ISO AAAA-MM-JJ.`;
}

// Fallback intelligent simulant une analyse réelle pour le dev immédiat
function fallbackBtpExtraction(fileName: string): ExtractedDocumentData {
  const isFuel = fileName.includes('total') || fileName.includes('essence') || fileName.includes('station');
  const isBrico = fileName.includes('pointp') || fileName.includes('leroy') || fileName.includes('brico');
  const today = new Date().toISOString().split('T')[0];

  if (isFuel) {
    return {
      merchant_name: 'TotalEnergies Station',
      siret: '54205118000014',
      document_date: today,
      document_number: 'TIC-78942',
      amount_ht: 70.83,
      amount_ttc: 85.00,
      amount_vat: 14.17,
      vat_details: {
        rate_20: { ht: 70.83, vat: 14.17 },
        rate_10: { ht: 0, vat: 0 },
        rate_5_5: { ht: 0, vat: 0 },
        rate_0: { ht: 0, vat: 0 }
      },
      is_autoliquidation: false,
      category: 'carburant_peage',
      items_summary: 'Gazole Camionnette Fourgon (43.5 Litres)',
      confidence_score: 0.96
    };
  }

  return {
    merchant_name: isBrico ? 'Point.P Matériaux de Construction' : 'Cedeo Sanitaire & Chauffage',
    siret: '42880345000129',
    document_date: today,
    document_number: 'FAC-2025-0841',
    amount_ht: 385.00,
    amount_ttc: 462.00,
    amount_vat: 77.00,
    vat_details: {
      rate_20: { ht: 385.00, vat: 77.00 },
      rate_10: { ht: 0, vat: 0 },
      rate_5_5: { ht: 0, vat: 0 },
      rate_0: { ht: 0, vat: 0 }
    },
    is_autoliquidation: false,
    category: 'materiaux',
    items_summary: '12 sacs enduit de lissage, rouleau sous-couche, colle carrelage C2S1',
    confidence_score: 0.94
  };
}
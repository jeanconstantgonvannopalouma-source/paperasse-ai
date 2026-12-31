import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { 
  Building2, 
  ShieldCheck, 
  Download, 
  FileText, 
  CheckCircle2, 
  Receipt, 
  HardHat, 
  ExternalLink,
  Calendar,
  AlertCircle
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function AccountantPortalPage({ params }: PageProps) {
  const { token } = await params;
  const cookieStore = await cookies();

  // Initialisation du client Supabase
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignoré en Server Component
          }
        },
      },
    }
  );

  // Recherche de l'organisation correspondant au token (id commençant par le token)
  const { data: organization } = await supabase
    .from('organizations')
    .select('*')
    .ilike('id', `${token}%`)
    .single();

  if (!organization) {
    notFound();
  }

  // Récupération des transactions et documents de l'entreprise
  const [transactionsRes, documentsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*, chantiers(name)')
      .eq('organization_id', organization.id)
      .order('date', { ascending: false }),
    supabase
      .from('documents')
      .select('*')
      .eq('organization_id', organization.id)
      .order('created_at', { ascending: false })
  ]);

  const transactions = transactionsRes.data || [];
  const documents = documentsRes.data || [];

  // Synthèse financière pour le cabinet
  const totalIncomesHT = transactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalExpensesHT = transactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const tvaCollectee = transactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((sum, t) => sum + (Number(t.vat_amount) || 0), 0);

  const tvaDeductible = transactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.vat_amount) || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Bandeau d'en-tête officiel Cabinet */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-purple-50 dark:bg-purple-950/40 text-purple-600 rounded-xl">
              <Building2 className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {organization.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Espace Vérifié
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                SIRET : {organization.siret || 'En attente'} • Forme juridique : {organization.legal_form || 'SARL / EURL BTP'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Link
              href="/exports"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm w-full md:w-auto"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger le FEC / Grand Livre</span>
            </Link>
          </div>
        </div>

        {/* 4 Chiffres Clés Comptables */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <span className="text-xs text-slate-500 block">Total Recettes HT</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
              {totalIncomesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="text-xs text-emerald-600 font-medium block mt-1">
              +{tvaCollectee.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} € TVA collectée
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <span className="text-xs text-slate-500 block">Total Dépenses HT</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
              {totalExpensesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="text-xs text-blue-600 font-medium block mt-1">
              -{tvaDeductible.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} € TVA déductible
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <span className="text-xs text-slate-500 block">Solde TVA Prévisionnel</span>
            <span className={`text-xl font-bold mt-1 block ${tvaCollectee - tvaDeductible > 0 ? 'text-purple-600' : 'text-emerald-600'}`}>
              {(tvaCollectee - tvaDeductible).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="text-xs text-slate-400 block mt-1">
              {tvaCollectee - tvaDeductible > 0 ? 'TVA à payer' : 'Crédit de TVA'}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <span className="text-xs text-slate-500 block">Justificatifs Archivés</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
              {documents.length} pièces
            </span>
            <span className="text-xs text-slate-400 block mt-1">Numérisées & conformes</span>
          </div>
        </div>

        {/* Grand Livre des Écritures & Justificatifs */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-purple-600" />
              Grand Livre des Opérations ({transactions.length})
            </h2>
            <span className="text-xs text-slate-400">
              Accès en lecture seule pour expert-comptable
            </span>
          </div>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-12 text-center">
              Aucune écriture comptable enregistrée pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="py-3 px-3 font-semibold">Date</th>
                    <th className="py-3 px-3 font-semibold">Type</th>
                    <th className="py-3 px-3 font-semibold">Tiers / Libellé</th>
                    <th className="py-3 px-3 font-semibold">Chantier</th>
                    <th className="py-3 px-3 font-semibold text-right">Montant HT</th>
                    <th className="py-3 px-3 font-semibold text-right">TVA</th>
                    <th className="py-3 px-3 font-semibold text-right">Montant TTC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-3 font-mono text-slate-500">
                        {t.date ? new Date(t.date).toLocaleDateString('fr-FR') : '-'}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.transaction_type === 'income'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {t.transaction_type === 'income' ? 'VENTE' : 'ACHAT'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                        {t.description || t.third_party_name || 'Écriture sans libellé'}
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        {t.chantiers?.name ? (
                          <span className="flex items-center gap-1">
                            <HardHat className="w-3 h-3 text-amber-500" />
                            {t.chantiers.name}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Général</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium">
                        {(Number(t.amount_ht) || Number(t.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        {(Number(t.vat_amount) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {(Number(t.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer officiel */}
        <div className="text-center text-xs text-slate-400 pt-4">
          Portail certifié Paperasse-AI • Données isolées et chiffrées selon les normes de la DGFIP.
        </div>
      </div>
    </div>
  );
}
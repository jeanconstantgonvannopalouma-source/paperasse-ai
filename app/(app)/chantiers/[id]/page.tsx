import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  HardHat, 
  MapPin, 
  Calendar, 
  User, 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
  AlertTriangle,
  FileText,
  Plus,
  Receipt,
  CheckCircle2,
  Clock
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ChantierDetailPage({ params }: PageProps) {
  const { id } = await params;
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key',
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
            // Ignoré en server component
          }
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  if (!profile?.organization_id) redirect('/onboarding');

  // Récupérer le chantier
  const { data: chantier } = await supabase
    .from('chantiers')
    .select('*, clients(*)')
    .eq('id', id)
    .eq('organization_id', profile.organization_id)
    .single();

  if (!chantier) {
    notFound();
  }

  // Récupérer transactions et documents liés à ce chantier
  const [transactionsRes, docsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .eq('chantier_id', id)
      .eq('organization_id', profile.organization_id)
      .order('date', { ascending: false }),
    supabase
      .from('documents')
      .select('*')
      .eq('chantier_id', id)
      .eq('organization_id', profile.organization_id)
      .order('created_at', { ascending: false })
  ]);

  const transactions = transactionsRes.data || [];
  const documents = docsRes.data || [];

  // Calculs financiers
  const totalIncomesHT = transactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((acc, t) => acc + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalIncomesTTC = transactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((acc, t) => acc + (Number(t.amount_ttc) || 0), 0);

  const totalExpensesHT = transactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((acc, t) => acc + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalExpensesTTC = transactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((acc, t) => acc + (Number(t.amount_ttc) || 0), 0);

  const budget = Number(chantier.budget) || 0;
  const consumedPercent = budget > 0 ? (totalExpensesHT / budget) * 100 : 0;
  const margeHt = totalIncomesHT - totalExpensesHT;
  const tauxMarge = totalIncomesHT > 0 ? (margeHt / totalIncomesHT) * 100 : 0;

  const isOverBudget = budget > 0 && totalExpensesHT > budget;
  const isNearBudget = budget > 0 && consumedPercent >= 80 && !isOverBudget;

  const formatCurrency = (val: number) =>
    val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Navigation retour */}
      <div className="flex items-center justify-between">
        <Link
          href="/chantiers"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour aux chantiers</span>
        </Link>
        <Link
          href="/documents/upload"
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter une dépense</span>
        </Link>
      </div>

      {/* En-tête Chantier */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-xl">
                <HardHat className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {chantier.name}
                </h1>
                <div className="flex flex-wrap items-center gap-4 mt-1 text-xs text-slate-500">
                  {chantier.clients?.name && (
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      Client : {chantier.clients.name}
                    </span>
                  )}
                  {chantier.address && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(chantier.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-emerald-600 hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {chantier.address}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                chantier.status === 'completed'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  : chantier.status === 'paused'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              {chantier.status === 'completed'
                ? 'Terminé'
                : chantier.status === 'paused'
                ? 'En pause'
                : 'Actif'}
            </span>
          </div>
        </div>

        {/* Jauge Budgétaire */}
        {budget > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Consommation du budget</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {consumedPercent.toFixed(1)}% ({formatCurrency(totalExpensesHT)} / {formatCurrency(budget)})
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all rounded-full ${
                  isOverBudget
                    ? 'bg-rose-500'
                    : isNearBudget
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(consumedPercent, 100)}%` }}
              />
            </div>
            {isOverBudget && (
              <p className="text-xs text-rose-600 font-medium flex items-center gap-1 mt-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Dépassement de budget ! Les dépenses dépassent le prévisionnel alloué.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 4 KPIs Financiers du Chantier */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Budget Alloué (HT)</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {formatCurrency(budget)}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Facturé (HT)</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            {formatCurrency(totalIncomesHT)}
          </span>
          <span className="text-xs text-slate-400 block mt-0.5">TTC : {formatCurrency(totalIncomesTTC)}</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Dépenses Réelles (HT)</span>
          <span className="text-xl font-bold text-rose-600 mt-1 block">
            {formatCurrency(totalExpensesHT)}
          </span>
          <span className="text-xs text-slate-400 block mt-0.5">TTC : {formatCurrency(totalExpensesTTC)}</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Marge Brute Réelle</span>
          <span className={`text-xl font-bold mt-1 block ${margeHt >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatCurrency(margeHt)}
          </span>
          <span className="text-xs text-slate-500 block mt-0.5">Taux : {tauxMarge.toFixed(1)}%</span>
        </div>
      </div>

      {/* Grille : Transactions & Justificatifs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transactions du chantier */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              Transactions ({transactions.length})
            </h2>
          </div>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Aucune transaction enregistrée pour ce chantier.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {transactions.map((t) => (
                <div key={t.id} className="py-3 flex justify-between items-center text-sm">
                  <div>
                    <span className="font-medium text-slate-900 dark:text-white block">
                      {t.description || t.third_party_name || 'Transaction'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {t.date ? new Date(t.date).toLocaleDateString('fr-FR') : 'Date inconnue'} • {t.payment_method || 'CB'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-bold block ${
                        t.transaction_type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {t.transaction_type === 'income' ? '+' : '-'}{formatCurrency(Number(t.amount_ht) || Number(t.amount_ttc) || 0)}
                    </span>
                    <span className="text-xs text-slate-400">
                      TTC : {formatCurrency(Number(t.amount_ttc) || 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Justificatifs & Tickets scannés */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" />
              Justificatifs & Tickets ({documents.length})
            </h2>
          </div>

          {documents.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Aucun document scanné pour ce chantier.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {documents.map((doc) => (
                <div key={doc.id} className="py-3 flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-400" />
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white block">
                        {doc.file_name || 'Ticket scanné'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>
                  <div>
                    {doc.status === 'analyzed' || doc.status === 'validated' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        Validé
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full font-medium">
                        <Clock className="w-3 h-3" />
                        En cours
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
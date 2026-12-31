import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  Camera, 
  FileText, 
  HardHat, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  Euro,
  PiggyBank,
  Receipt,
  Layers
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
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
            // Ignorer en server component
          }
        },
      },
    }
  );

  // 1. Récupération de la session utilisateur
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Récupération du profil et de l'organisation
  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id, full_name')
    .eq('id', user.id)
    .single();

  const orgId = profile?.organization_id;

  if (!orgId) {
    redirect('/onboarding');
  }

  // Dates du mois en cours
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

  // 3. Récupération des données en parallèle
  const [
    transactionsRes,
    chantiersRes,
    documentsRes
  ] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .eq('organization_id', orgId),
    supabase
      .from('chantiers')
      .select('*, clients(name)')
      .eq('organization_id', orgId),
    supabase
      .from('documents')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(5)
  ]);

  const allTransactions = transactionsRes.data || [];
  const allChantiers = chantiersRes.data || [];
  const recentDocs = documentsRes.data || [];

  // 4. Calculs du mois en cours
  const currentMonthTransactions = allTransactions.filter((t) => {
    if (!t.date) return false;
    const tDate = new Date(t.date).toISOString();
    return tDate >= startOfMonth && tDate <= endOfMonth;
  });

  // Revenus du mois (Incomes)
  const monthIncomesHT = currentMonthTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((acc, t) => acc + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const monthIncomesTTC = currentMonthTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((acc, t) => acc + (Number(t.amount_ttc) || 0), 0);

  // Dépenses du mois (Expenses)
  const monthExpensesHT = currentMonthTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((acc, t) => acc + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const monthExpensesTTC = currentMonthTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((acc, t) => acc + (Number(t.amount_ttc) || 0), 0);

  // TVA du mois
  const tvaCollectee = currentMonthTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((acc, t) => acc + (Number(t.vat_amount) || (Number(t.amount_ttc || 0) - Number(t.amount_ht || 0))), 0);

  const tvaDeductible = currentMonthTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((acc, t) => acc + (Number(t.vat_amount) || (Number(t.amount_ttc || 0) - Number(t.amount_ht || 0))), 0);

  const tvaNet = tvaCollectee - tvaDeductible;

  // Marge du mois
  const monthMarginHT = monthIncomesHT - monthExpensesHT;
  const marginRate = monthIncomesHT > 0 ? (monthMarginHT / monthIncomesHT) * 100 : 0;

  // 5. Calculs par Chantier Actif
  const activeChantiers = allChantiers
    .filter((c) => c.status === 'active' || !c.status)
    .map((chantier) => {
      const chantierTransactions = allTransactions.filter((t) => t.chantier_id === chantier.id);
      
      const totalIncomes = chantierTransactions
        .filter((t) => t.transaction_type === 'income')
        .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

      const totalExpenses = chantierTransactions
        .filter((t) => t.transaction_type === 'expense')
        .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

      const budget = Number(chantier.budget) || 0;
      const budgetSpentPercent = budget > 0 ? (totalExpenses / budget) * 100 : 0;
      const margin = totalIncomes - totalExpenses;

      return {
        ...chantier,
        totalIncomes,
        totalExpenses,
        budget,
        budgetSpentPercent,
        margin,
        isOverBudget: budget > 0 && totalExpenses > budget,
        isNearBudget: budget > 0 && budgetSpentPercent >= 80 && budgetSpentPercent <= 100,
      };
    });

  // 6. Détection des alertes
  const alertChantiersOverBudget = activeChantiers.filter((c) => c.isOverBudget);
  const pendingDocsCount = recentDocs.filter((d) => d.status === 'uploaded' || d.status === 'analyzing').length;

  return (
    <div className="space-y-8 p-4 md:p-8 max-w-7xl mx-auto">
      {/* En-tête de bienvenue */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Bonjour, {profile?.full_name || 'Artisan'} 👋
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Voici la situation financière de vos chantiers pour ce mois-ci.
          </p>
        </div>

        {/* ⚡ Actions Rapides Terrain */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <Link
            href="/documents/upload"
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium shadow-sm transition-all"
          >
            <Camera className="w-5 h-5" />
            <span>Scanner un ticket</span>
          </Link>
          <Link
            href="/factures/nouvelle"
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl font-medium shadow-sm transition-all"
          >
            <FileText className="w-5 h-5" />
            <span>Nouvelle Facture</span>
          </Link>
          <Link
            href="/chantiers"
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-medium shadow-sm transition-all"
          >
            <HardHat className="w-5 h-5" />
            <span>Chantiers</span>
          </Link>
        </div>
      </div>

      {/* 🚨 Bloc d'Alertes intelligentes */}
      {(alertChantiersOverBudget.length > 0 || pendingDocsCount > 0) && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 md:p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-semibold">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Points d&apos;attention immédiats</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {alertChantiersOverBudget.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-amber-200 dark:border-amber-900/40">
                <span className="text-slate-800 dark:text-slate-200">
                  Dépassement de budget : <strong>{c.name}</strong> ({c.budgetSpentPercent.toFixed(0)}% consommé)
                </span>
                <Link href={`/chantiers/${c.id}`} className="text-xs text-amber-600 font-semibold hover:underline">
                  Voir
                </Link>
              </div>
            ))}
            {pendingDocsCount > 0 && (
              <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-amber-200 dark:border-amber-900/40">
                <span className="text-slate-800 dark:text-slate-200">
                  {pendingDocsCount} justificatif(s) en attente d&apos;analyse IA
                </span>
                <Link href="/documents/upload" className="text-xs text-amber-600 font-semibold hover:underline">
                  Traiter
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 📊 4 KPIs Clés du Mois */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 : Facturation / CA */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>CA du mois (HT)</span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {monthIncomesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="block text-xs text-slate-400 mt-0.5">
              TTC : {monthIncomesTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
          </div>
        </div>

        {/* KPI 2 : Dépenses du mois */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Dépenses du mois (HT)</span>
            <div className="p-2 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-lg">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {monthExpensesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="block text-xs text-slate-400 mt-0.5">
              TTC : {monthExpensesTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
          </div>
        </div>

        {/* KPI 3 : Marge Nette */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Marge Brute estimée</span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-lg">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className={`text-2xl font-bold ${monthMarginHT >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {monthMarginHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
            </span>
            <span className="block text-xs text-slate-500 mt-0.5">
              Taux de marge : {marginRate.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* KPI 4 : TVA Prévisionnelle */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>TVA Nette prévisionnelle</span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-lg">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {tvaNet > 0 ? `+${tvaNet.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €` : `${tvaNet.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`}
            </span>
            <span className="block text-xs text-purple-600 dark:text-purple-400 mt-0.5 font-medium">
              {tvaNet > 0 ? 'À provisionner pour l’État' : 'Crédit de TVA estimé'}
            </span>
          </div>
        </div>
      </div>

      {/* 🏗️ Section Suivi des Chantiers Actifs */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <HardHat className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Rentabilité des Chantiers en cours ({activeChantiers.length})
            </h2>
          </div>
          <Link href="/chantiers" className="text-sm text-emerald-600 hover:underline flex items-center gap-1">
            <span>Tous les chantiers</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {activeChantiers.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-8 text-center">
            <Layers className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 dark:text-slate-400 font-medium">Aucun chantier actif pour le moment</p>
            <p className="text-xs text-slate-400 mt-1">Créez votre premier chantier pour commencer à suivre vos dépenses en direct.</p>
            <Link
              href="/chantiers"
              className="inline-block mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium"
            >
              Créer un chantier
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeChantiers.map((chantier) => (
              <Link
                key={chantier.id}
                href={`/chantiers/${chantier.id}`}
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                      {chantier.name}
                    </h3>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {chantier.clients?.name || 'Client particulier'}
                    </span>
                  </div>

                  {/* Jauge Budgétaire */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Dépensé : {chantier.totalExpenses.toLocaleString('fr-FR')} €</span>
                      <span>Budget : {chantier.budget.toLocaleString('fr-FR')} €</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          chantier.isOverBudget
                            ? 'bg-rose-500'
                            : chantier.isNearBudget
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(chantier.budgetSpentPercent, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Carte Chantier : Marge */}
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400">Marge brute</span>
                  <span className={`font-bold ${chantier.margin >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {chantier.margin.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 📄 Derniers Justificatifs Scannés */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Derniers Justificatifs Scannés
          </h2>
          <Link href="/documents" className="text-sm text-emerald-600 hover:underline">
            Voir tous les documents
          </Link>
        </div>

        {recentDocs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-sm">
            Aucun justificatif scanné récemment.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {recentDocs.map((doc) => (
              <div key={doc.id} className="p-4 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-medium text-slate-900 dark:text-white block">
                      {doc.file_name || 'Ticket sans nom'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>

                <div>
                  {doc.status === 'analyzed' || doc.status === 'validated' ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/40 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Extrait par IA
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 rounded-full">
                      <Clock className="w-3.5 h-3.5" />
                      En traitement
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
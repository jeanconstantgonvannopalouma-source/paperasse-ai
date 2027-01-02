'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  Building, 
  UploadCloud, 
  CheckCircle2, 
  AlertTriangle, 
  Search, 
  Camera, 
  ArrowLeft, 
  Loader2, 
  ArrowUpRight, 
  FileSpreadsheet, 
  ShieldCheck,
  Receipt,
  FileCheck2,
  FileQuestion
} from 'lucide-react';

export default function BankPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [organizationId, setOrganizationId] = useState<string>('');

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'missing' | 'matched'>('missing');

  // Simulation d'import bancaire
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) return;
      setOrganizationId(profile.organization_id);

      const [txRes, docsRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*, chantiers(name)')
          .eq('organization_id', profile.organization_id)
          .order('date', { ascending: false }),
        supabase
          .from('documents')
          .select('*')
          .eq('organization_id', profile.organization_id)
      ]);

      if (txRes.data) setTransactions(txRes.data);
      if (docsRes.data) setDocuments(docsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Croisement des transactions avec les justificatifs (documents)
  const expenses = transactions.filter((t) => t.transaction_type === 'expense');
  
  // Pour la simulation intelligente : une dépense est considérée rapprochée si elle a un justificatif associé
  const matchedTransactions = expenses.map((tx) => {
    // Vérification de matching par montant ou nom de tiers
    const hasDocument = documents.some(
      (doc) => 
        (doc.extracted_data?.amount_ttc && Math.abs(Number(doc.extracted_data.amount_ttc) - Number(tx.amount_ttc)) < 0.01) ||
        (doc.extracted_data?.supplier && tx.third_party_name && doc.extracted_data.supplier.toLowerCase().includes(tx.third_party_name.toLowerCase()))
    );

    return {
      ...tx,
      isMatched: hasDocument || tx.status === 'valide',
    };
  });

  // Calculs KPI
  const totalExpensesCount = expenses.length;
  const matchedCount = matchedTransactions.filter((t) => t.isMatched).length;
  const missingCount = totalExpensesCount - matchedCount;
  const reconciliationRate = totalExpensesCount > 0 ? (matchedCount / totalExpensesCount) * 100 : 100;

  const totalMissingAmount = matchedTransactions
    .filter((t) => !t.isMatched)
    .reduce((sum, t) => sum + (Number(t.amount_ttc) || 0), 0);

  // Filtrage
  const filteredList = matchedTransactions.filter((tx) => {
    const matchesSearch =
      (tx.description && tx.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.third_party_name && tx.third_party_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.chantiers?.name && tx.chantiers.name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (filterStatus === 'all') return true;
    if (filterStatus === 'missing') return !tx.isMatched;
    if (filterStatus === 'matched') return tx.isMatched;
    return true;
  });

  // Simulation d'import d'un relevé bancaire CSV
  const handleBankCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setTimeout(() => {
      setIsImporting(false);
      setImportSuccess(true);
      setTimeout(() => setImportSuccess(false), 4000);
    }, 1500);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Synchronisation des flux bancaires...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Building className="w-7 h-7 text-emerald-600" />
            Rapprochement Bancaire & Justificatifs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Détectez automatiquement les dépenses bancaires sans facturette pour une comptabilité 100% conforme.
          </p>
        </div>

        {/* Bouton d'import Relevé Bancaire */}
        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all">
          {isImporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UploadCloud className="w-4 h-4" />
          )}
          <span>{isImporting ? 'Analyse du relevé...' : 'Importer relevé bancaire (CSV/OFX)'}</span>
          <input
            type="file"
            accept=".csv,.ofx,.qif"
            onChange={handleBankCsvUpload}
            className="hidden"
          />
        </label>
      </div>

      {importSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-2xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <span>Relevé bancaire importé avec succès ! Les mouvements ont été croisés avec vos scans IA.</span>
        </div>
      )}

      {/* 4 KPIs de Rapprochement */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Taux de Justification</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white mt-1 block">
            {reconciliationRate.toFixed(0)}%
          </span>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
            <div
              className={`h-full rounded-full transition-all ${
                reconciliationRate >= 90
                  ? 'bg-emerald-500'
                  : reconciliationRate >= 70
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${reconciliationRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Justificatifs Validés</span>
          <span className="text-2xl font-bold text-emerald-600 mt-1 block">
            {matchedCount} / {totalExpensesCount}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Dépenses rapprochées</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Justificatifs Manquants</span>
          <span className={`text-2xl font-bold mt-1 block ${missingCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {missingCount} ticket(s)
          </span>
          <span className="text-xs text-slate-400 block mt-1">
            {missingCount > 0 ? 'À scanner en priorité' : 'Tout est parfait !'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Montant en Attente de Ticket</span>
          <span className="text-2xl font-bold text-rose-600 mt-1 block">
            {totalMissingAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">TVA déductible à récupérer</span>
        </div>
      </div>

      {/* Barre de Recherche & Filtres */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher une opération bancaire..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setFilterStatus('missing')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'missing'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            ⚠️ Tickets Manquants ({missingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('matched')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'matched'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            ✅ Justifiés ({matchedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tous ({expenses.length})
          </button>
        </div>
      </div>

      {/* Liste des Opérations & État de Rapprochement */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileCheck2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <p className="text-slate-800 dark:text-slate-200 font-bold">
              Aucun justificatif manquant dans cette vue !
            </p>
            <p className="text-xs text-slate-400">
              Toutes vos dépenses bancaires ont une facturette numérisée rattachée.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredList.map((tx) => (
              <div
                key={tx.id}
                className="p-4 md:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">
                      {tx.date ? new Date(tx.date).toLocaleDateString('fr-FR') : 'Date inconnue'}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {tx.description || tx.third_party_name || 'Opération Bancaire'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{tx.payment_method || 'Carte Bancaire'}</span>
                    {tx.chantiers?.name && (
                      <>
                        <span>•</span>
                        <span className="text-amber-600 font-medium">Chantier : {tx.chantiers.name}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                  <div className="text-right">
                    <span className="font-bold text-slate-900 dark:text-white text-base block font-mono">
                      -{(Number(tx.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      HT : {(Number(tx.amount_ht) || Number(tx.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </span>
                  </div>

                  <div>
                    {tx.isMatched ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Justifié</span>
                      </span>
                    ) : (
                      <Link
                        href="/documents/upload"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition-all"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Scanner le ticket</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
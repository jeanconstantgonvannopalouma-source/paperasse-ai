'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  Receipt, 
  Plus, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  HardHat, 
  CreditCard, 
  Calendar, 
  Loader2, 
  X, 
  Download,
  Filter,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function TransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [chantiers, setChantiers] = useState<any[]>([]);
  const [organizationId, setOrganizationId] = useState<string>('');

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedChantierFilter, setSelectedChantierFilter] = useState<string>('all');

  // Modal Nouvelle Transaction
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [newTx, setNewTx] = useState({
    transaction_type: 'expense',
    description: '',
    third_party_name: '',
    chantier_id: '',
    amount_ttc: '',
    amount_ht: '',
    vat_rate: '20',
    date: new Date().toISOString().split('T')[0],
    payment_method: 'cb',
  });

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

      const [txRes, chantiersRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*, chantiers(id, name)')
          .eq('organization_id', profile.organization_id)
          .order('date', { ascending: false }),
        supabase
          .from('chantiers')
          .select('id, name')
          .eq('organization_id', profile.organization_id)
          .order('name', { ascending: true })
      ]);

      if (txRes.data) setTransactions(txRes.data);
      if (chantiersRes.data) setChantiers(chantiersRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Filtrage des transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.third_party_name && t.third_party_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.chantiers?.name && t.chantiers.name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (typeFilter !== 'all' && t.transaction_type !== typeFilter) return false;
    if (selectedChantierFilter !== 'all' && t.chantier_id !== selectedChantierFilter) return false;

    return true;
  });

  // KPIs financiers
  const totalIncomesHT = filteredTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalExpensesHT = filteredTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalVatDeductible = filteredTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.vat_amount) || 0), 0);

  const netBalance = totalIncomesHT - totalExpensesHT;

  // Calcul automatique du HT / TVA dans le formulaire
  const handleAmountTtcChange = (val: string) => {
    const ttc = parseFloat(val) || 0;
    const rate = parseFloat(newTx.vat_rate) || 0;
    const ht = rate > 0 ? +(ttc / (1 + rate / 100)).toFixed(2) : ttc;

    setNewTx({
      ...newTx,
      amount_ttc: val,
      amount_ht: ht > 0 ? String(ht) : '',
    });
  };

  // Création manuelle d'une transaction
  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setModalError(null);

    try {
      const ttc = parseFloat(newTx.amount_ttc) || 0;
      const ht = parseFloat(newTx.amount_ht) || ttc;
      const vat = +(ttc - ht).toFixed(2);

      const { error } = await supabase.from('transactions').insert({
        organization_id: organizationId,
        transaction_type: newTx.transaction_type,
        description: newTx.description.trim() || newTx.third_party_name.trim(),
        third_party_name: newTx.third_party_name.trim(),
        chantier_id: newTx.chantier_id || null,
        amount_ttc: ttc,
        amount_ht: ht,
        vat_amount: vat,
        date: newTx.date,
        payment_method: newTx.payment_method,
        status: 'valide',
      });

      if (error) throw error;

      setIsModalOpen(false);
      setNewTx({
        transaction_type: 'expense',
        description: '',
        third_party_name: '',
        chantier_id: '',
        amount_ttc: '',
        amount_ht: '',
        vat_rate: '20',
        date: new Date().toISOString().split('T')[0],
        payment_method: 'cb',
      });
      await loadData();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Erreur lors de la création');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de vos écritures comptables...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-emerald-600" />
            Grand Livre des Transactions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consultez, filtrez et ventilez l&apos;ensemble de vos flux financiers par chantier et fournisseur.
          </p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <Link
            href="/exports"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Exports FEC / CSV</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une écriture</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs de la sélection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Recettes Totales (HT)</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            +{totalIncomesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Facturé & Encaissé</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Dépenses Totales (HT)</span>
          <span className="text-xl font-bold text-rose-600 mt-1 block">
            -{totalExpensesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Matériaux, outillage, frais</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Solde Net de la Période</span>
          <span className={`text-xl font-bold mt-1 block ${netBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {netBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Marge dégagée</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">TVA Déductible (Achats)</span>
          <span className="text-xl font-bold text-blue-600 mt-1 block">
            {totalVatDeductible.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">À déduire de votre CA3</span>
        </div>
      </div>

      {/* Barre de Recherche & Multi-Filtres */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
          {/* Recherche */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par libellé, tiers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Filtre Chantier */}
          <select
            value={selectedChantierFilter}
            onChange={(e) => setSelectedChantierFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">🏗️ Tous les chantiers</option>
            {chantiers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filtres Type */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              typeFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Toutes ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('expense')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              typeFilter === 'expense'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Dépenses
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('income')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              typeFilter === 'income'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Recettes
          </button>
        </div>
      </div>

      {/* Tableau des Transactions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Receipt className="w-12 h-12 text-slate-400 mx-auto" />
            <p className="text-slate-700 dark:text-slate-300 font-medium">Aucune transaction trouvée</p>
            <p className="text-xs text-slate-400">Scannez un ticket ou ajoutez une écriture manuelle.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-4 font-semibold">Type</th>
                  <th className="py-3.5 px-4 font-semibold">Libellé / Fournisseur</th>
                  <th className="py-3.5 px-4 font-semibold">Chantier</th>
                  <th className="py-3.5 px-4 font-semibold">Paiement</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Montant HT</th>
                  <th className="py-3.5 px-4 font-semibold text-right">TVA</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Montant TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {t.date ? new Date(t.date).toLocaleDateString('fr-FR') : '-'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.transaction_type === 'income'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {t.transaction_type === 'income' ? 'RECETTE' : 'DÉPENSE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white max-w-xs truncate">
                      {t.description || t.third_party_name || 'Écriture sans libellé'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {t.chantiers?.name ? (
                        <span className="flex items-center gap-1 text-amber-600 font-medium">
                          <HardHat className="w-3.5 h-3.5" />
                          {t.chantiers.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Général</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 uppercase font-mono text-[11px] whitespace-nowrap">
                      {t.payment_method || 'CB'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium whitespace-nowrap">
                      {(Number(t.amount_ht) || Number(t.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-400 whitespace-nowrap">
                      {(Number(t.vat_amount) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap ${
                        t.transaction_type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {t.transaction_type === 'income' ? '+' : '-'}
                      {(Number(t.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 📝 Modal Saisie Rapide de Transaction */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                Ajouter une écriture manuelle
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewTx({ ...newTx, transaction_type: 'expense' })}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    newTx.transaction_type === 'expense'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Dépense / Achat
                </button>
                <button
                  type="button"
                  onClick={() => setNewTx({ ...newTx, transaction_type: 'income' })}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    newTx.transaction_type === 'income'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Recette / Encaissement
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Fournisseur / Tiers *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Point P, Total Energies, Leroy Merlin..."
                  value={newTx.third_party_name}
                  onChange={(e) =>
                    setNewTx({ ...newTx, third_party_name: e.target.value, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Chantier Rattaché
                  </label>
                  <select
                    value={newTx.chantier_id}
                    onChange={(e) => setNewTx({ ...newTx, chantier_id: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  >
                    <option value="">-- Dépense générale --</option>
                    {chantiers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Moyen de Paiement
                  </label>
                  <select
                    value={newTx.payment_method}
                    onChange={(e) => setNewTx({ ...newTx, payment_method: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  >
                    <option value="cb">Carte Bancaire Pro</option>
                    <option value="virement">Virement Bancaire</option>
                    <option value="cheque">Chèque</option>
                    <option value="especes">Espèces</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Montant TTC (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={newTx.amount_ttc}
                    onChange={(e) => handleAmountTtcChange(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Taux de TVA
                  </label>
                  <select
                    value={newTx.vat_rate}
                    onChange={(e) => {
                      const newRate = e.target.value;
                      const ttc = parseFloat(newTx.amount_ttc) || 0;
                      const rate = parseFloat(newRate) || 0;
                      const ht = rate > 0 ? +(ttc / (1 + rate / 100)).toFixed(2) : ttc;
                      setNewTx({ ...newTx, vat_rate: newRate, amount_ht: String(ht) });
                    }}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  >
                    <option value="20">20% (Standard)</option>
                    <option value="10">10% (Rénovation)</option>
                    <option value="5.5">5.5% (Énergie)</option>
                    <option value="0">0% (Autoliquidation)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newTx.date}
                    onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>
              </div>

              {modalError && (
                <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl">{modalError}</p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Enregistrer l&apos;écriture</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
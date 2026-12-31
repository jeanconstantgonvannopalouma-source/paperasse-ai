'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  HardHat, 
  Plus, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  User, 
  Euro, 
  Loader2, 
  X, 
  Building2,
  Calendar,
  ArrowUpRight
} from 'lucide-react';

export default function ChantiersPage() {
  const [loading, setLoading] = useState(true);
  const [chantiers, setChantiers] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [organizationId, setOrganizationId] = useState<string>('');

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'completed'>('active');

  // Modal Nouveau Chantier
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  
  const [newChantier, setNewChantier] = useState({
    name: '',
    client_id: '',
    address: '',
    budget: '',
    status: 'active',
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

      const [chantiersRes, clientsRes, txRes] = await Promise.all([
        supabase
          .from('chantiers')
          .select('*, clients(id, name)')
          .eq('organization_id', profile.organization_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('clients')
          .select('id, name')
          .eq('organization_id', profile.organization_id)
          .order('name', { ascending: true }),
        supabase
          .from('transactions')
          .select('*')
          .eq('organization_id', profile.organization_id)
      ]);

      if (chantiersRes.data) setChantiers(chantiersRes.data);
      if (clientsRes.data) setClients(clientsRes.data);
      if (txRes.data) setTransactions(txRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Calculs financiers par chantier
  const chantiersWithStats = chantiers.map((c) => {
    const cTx = transactions.filter((t) => t.chantier_id === c.id);

    const totalIncomes = cTx
      .filter((t) => t.transaction_type === 'income')
      .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

    const totalExpenses = cTx
      .filter((t) => t.transaction_type === 'expense')
      .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

    const budget = Number(c.budget) || 0;
    const margin = totalIncomes - totalExpenses;
    const budgetSpentPercent = budget > 0 ? (totalExpenses / budget) * 100 : 0;
    const isOverBudget = budget > 0 && totalExpenses > budget;

    return {
      ...c,
      totalIncomes,
      totalExpenses,
      budget,
      margin,
      budgetSpentPercent,
      isOverBudget,
    };
  });

  // Filtrage
  const filteredChantiers = chantiersWithStats.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.clients?.name && c.clients.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.address && c.address.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === 'all') return true;
    return (c.status || 'active') === statusFilter;
  });

  // KPIs Globaux
  const totalBudgets = chantiersWithStats.reduce((sum, c) => sum + c.budget, 0);
  const totalIncomesAll = chantiersWithStats.reduce((sum, c) => sum + c.totalIncomes, 0);
  const totalExpensesAll = chantiersWithStats.reduce((sum, c) => sum + c.totalExpenses, 0);
  const totalMarginAll = totalIncomesAll - totalExpensesAll;
  const countOverBudget = chantiersWithStats.filter((c) => c.isOverBudget).length;

  // Création d'un nouveau chantier
  const handleCreateChantier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChantier.name.trim()) return;

    setCreating(true);
    setModalError(null);

    try {
      const { data, error } = await supabase.from('chantiers').insert({
        organization_id: organizationId,
        name: newChantier.name.trim(),
        client_id: newChantier.client_id || null,
        address: newChantier.address.trim() || null,
        budget: parseFloat(newChantier.budget) || 0,
        status: newChantier.status,
      }).select().single();

      if (error) throw error;

      setIsModalOpen(false);
      setNewChantier({ name: '', client_id: '', address: '', budget: '', status: 'active' });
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
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de vos chantiers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <HardHat className="w-7 h-7 text-amber-500" />
            Gestion des Chantiers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Pilotez vos budgets, vos marges et l&apos;avancement financier de chaque projet BTP.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau Chantier</span>
        </button>
      </div>

      {/* 4 KPIs Globaux */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Budgets Alloués Totaux</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalBudgets.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">{chantiers.length} chantiers au total</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Facturé Réel</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            {totalIncomesAll.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Recettes cumulées</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Marge Brute Cumulée</span>
          <span className={`text-xl font-bold mt-1 block ${totalMarginAll >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {totalMarginAll.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">
            Dépenses : {totalExpensesAll.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Alertes Dépassement</span>
          <span className={`text-xl font-bold mt-1 block ${countOverBudget > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {countOverBudget} chantier(s)
          </span>
          <span className="text-xs text-slate-400 block mt-1">
            {countOverBudget > 0 ? 'Dépenses > Budget prévu' : 'Tous les budgets respectés'}
          </span>
        </div>
      </div>

      {/* Barre de Recherche & Onglets Filtres */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
        {/* Recherche */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher un chantier, client, adresse..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Filtres Statuts */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'active'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            En cours
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('paused')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'paused'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            En pause
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'completed'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Terminés
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tous ({chantiers.length})
          </button>
        </div>
      </div>

      {/* Grille des Chantiers */}
      {filteredChantiers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <HardHat className="w-12 h-12 text-slate-400 mx-auto" />
          <p className="text-slate-700 dark:text-slate-300 font-medium">Aucun chantier trouvé</p>
          <p className="text-xs text-slate-400">Créez un nouveau chantier pour suivre sa rentabilité en direct.</p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau Chantier</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChantiers.map((chantier) => (
            <Link
              key={chantier.id}
              href={`/chantiers/${chantier.id}`}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-amber-600 transition-colors">
                      {chantier.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                      <User className="w-3.5 h-3.5" />
                      <span>{chantier.clients?.name || 'Client particulier'}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      chantier.status === 'completed'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : chantier.status === 'paused'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    {chantier.status === 'completed' ? 'Terminé' : chantier.status === 'paused' ? 'En pause' : 'En cours'}
                  </span>
                </div>

                {chantier.address && (
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                    <span className="truncate">{chantier.address}</span>
                  </p>
                )}

                {/* Jauge Budgétaire */}
                {chantier.budget > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Dépensé : {chantier.totalExpenses.toLocaleString('fr-FR')} €</span>
                      <span>Budget : {chantier.budget.toLocaleString('fr-FR')} €</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          chantier.isOverBudget
                            ? 'bg-rose-500'
                            : chantier.budgetSpentPercent >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(chantier.budgetSpentPercent, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Carte */}
              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="text-slate-400">Marge brute</span>
                <span className={`font-bold flex items-center gap-1 ${chantier.margin >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {chantier.margin.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* 🏗️ Modal Création Rapide de Chantier */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HardHat className="w-5 h-5 text-amber-500" />
                Nouveau Projet de Chantier
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateChantier} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Nom du Chantier *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rénovation Cuisine Dupont, Toiture Villa Martin..."
                  value={newChantier.name}
                  onChange={(e) => setNewChantier({ ...newChantier, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Client Associé
                  </label>
                  <select
                    value={newChantier.client_id}
                    onChange={(e) => setNewChantier({ ...newChantier, client_id: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  >
                    <option value="">-- Sans client / Particulier --</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Budget Prévisionnel (€ HT)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 15000"
                    value={newChantier.budget}
                    onChange={(e) => setNewChantier({ ...newChantier, budget: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Adresse du Chantier (pour GPS / Waze)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 12 Rue des Artisans, 75001 Paris"
                  value={newChantier.address}
                  onChange={(e) => setNewChantier({ ...newChantier, address: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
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
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer le Chantier</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  FileText, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Euro, 
  HardHat, 
  User, 
  Printer, 
  Loader2, 
  X, 
  MessageSquare,
  Mail,
  Copy,
  ChevronRight
} from 'lucide-react';

export default function InvoicesHubPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [chantiers, setChantiers] = useState<any[]>([]);
  const [organization, setOrganization] = useState<any>(null);

  // Filtres
  const [tab, setTab] = useState<'factures' | 'devis'>('factures');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid' | 'late'>('all');

  // Modal de Relance
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [copiedReminder, setCopiedReminder] = useState(false);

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

      const [orgRes, txRes, chantiersRes] = await Promise.all([
        supabase.from('organizations').select('*').eq('id', profile.organization_id).single(),
        supabase
          .from('transactions')
          .select('*, chantiers(id, name, clients(name, phone, email))')
          .eq('organization_id', profile.organization_id)
          .eq('transaction_type', 'income')
          .order('date', { ascending: false }),
        supabase.from('chantiers').select('id, name').eq('organization_id', profile.organization_id)
      ]);

      if (orgRes.data) setOrganization(orgRes.data);
      if (txRes.data) setTransactions(txRes.data);
      if (chantiersRes.data) setChantiers(chantiersRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Marquer une facture comme payée / encaissée
  const handleMarkAsPaid = async (txId: string) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .update({ status: 'valide' })
        .eq('id', txId);

      if (error) throw error;
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Calculs sur les factures émises
  const now = new Date();
  const invoicesWithMeta = transactions.map((tx) => {
    const isDevis = tx.description?.toLowerCase().includes('devis');
    const isPaid = tx.status === 'valide';
    
    // Échéance théorique : 30 jours après la date de facturation
    const invoiceDate = tx.date ? new Date(tx.date) : new Date();
    const dueDate = new Date(invoiceDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    const isLate = !isPaid && now > dueDate && !isDevis;
    const daysLate = isLate ? Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;

    return {
      ...tx,
      isDevis,
      isPaid,
      isLate,
      daysLate,
      dueDate,
    };
  });

  // Séparation Factures et Devis
  const currentItems = invoicesWithMeta.filter((item) => (tab === 'devis' ? item.isDevis : !item.isDevis));

  // Filtrage
  const filteredList = currentItems.filter((item) => {
    const matchesSearch =
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.third_party_name && item.third_party_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.chantiers?.name && item.chantiers.name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === 'paid' && !item.isPaid) return false;
    if (statusFilter === 'unpaid' && item.isPaid) return false;
    if (statusFilter === 'late' && !item.isLate) return false;

    return true;
  });

  // 4 KPIs Financiers Facturation
  const facturesOnly = invoicesWithMeta.filter((i) => !i.isDevis);
  const totalBilledTTC = facturesOnly.reduce((sum, i) => sum + (Number(i.amount_ttc) || 0), 0);
  const totalPaidTTC = facturesOnly.filter((i) => i.isPaid).reduce((sum, i) => sum + (Number(i.amount_ttc) || 0), 0);
  const totalPendingTTC = facturesOnly.filter((i) => !i.isPaid).reduce((sum, i) => sum + (Number(i.amount_ttc) || 0), 0);
  const totalLateTTC = facturesOnly.filter((i) => i.isLate).reduce((sum, i) => sum + (Number(i.amount_ttc) || 0), 0);
  const lateCount = facturesOnly.filter((i) => i.isLate).length;

  // Modèle de message de relance
  const getReminderText = (invoice: any) => {
    const clientName = invoice.chantiers?.clients?.name || invoice.third_party_name || 'Madame, Monsieur';
    const amount = (Number(invoice.amount_ttc) || 0).toFixed(2);
    return `Bonjour ${clientName},\n\nSauf erreur de notre part, nous n'avons pas encore reçu le règlement de la facture (${amount} € TTC) relative aux travaux pour ${organization?.name || 'notre entreprise'}.\n\nPourriez-vous procéder à son virement dès que possible ?\n\nBien cordialement,\n${organization?.name || 'Votre artisan'}`;
  };

  const copyReminder = () => {
    if (!selectedInvoice) return;
    navigator.clipboard.writeText(getReminderText(selectedInvoice));
    setCopiedReminder(true);
    setTimeout(() => setCopiedReminder(false), 3000);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de votre carnet de facturation...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-emerald-600" />
            Facturation & Relances Clients
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Suivez vos encaissements, vos devis et relancez les factures impayées en 1 clic.
          </p>
        </div>

        <Link
          href="/factures/nouvelle"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Créer une Facture / Devis</span>
        </Link>
      </div>

      {/* 4 KPIs Trésorerie Client */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Facturé (TTC)</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalBilledTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">{facturesOnly.length} factures émises</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Encaissé sur le compte</span>
          <span className="text-2xl font-bold text-emerald-600 mt-1 block">
            {totalPaidTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Règlements reçus</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Reste à Encaisser</span>
          <span className="text-2xl font-bold text-blue-600 mt-1 block">
            {totalPendingTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Factures en attente</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Retards de Paiement</span>
          <span className={`text-2xl font-bold mt-1 block ${lateCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {totalLateTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">
            {lateCount > 0 ? `🚨 ${lateCount} facture(s) en retard !` : 'Zéro impayé en retard'}
          </span>
        </div>
      </div>

      {/* Onglets Factures vs Devis & Filtres */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        {/* Switch Principal */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => { setTab('factures'); setStatusFilter('all'); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              tab === 'factures'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Factures ({facturesOnly.length})
          </button>
          <button
            type="button"
            onClick={() => { setTab('devis'); setStatusFilter('all'); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              tab === 'devis'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Devis & Acomptes ({invoicesWithMeta.filter((i) => i.isDevis).length})
          </button>
        </div>

        {/* Recherche et Sous-Filtres */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher client, numéro..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {tab === 'factures' && (
            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Tous les états</option>
              <option value="late">🚨 En Retard uniquement</option>
              <option value="unpaid">⏳ En Attente</option>
              <option value="paid">✅ Payées</option>
            </select>
          )}
        </div>
      </div>

      {/* Liste des Factures / Devis */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-12 h-12 text-slate-400 mx-auto" />
            <p className="text-slate-700 dark:text-slate-300 font-medium">Aucun document dans cette sélection</p>
            <p className="text-xs text-slate-400">Émettez une facture ou un devis pour votre prochain chantier.</p>
            <Link
              href="/factures/nouvelle"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Créer maintenant</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredList.map((item) => (
              <div
                key={item.id}
                className="p-4 md:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {item.description || 'Facture BTP'}
                    </span>

                    {/* Statut Badge */}
                    {item.isPaid ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Payée
                      </span>
                    ) : item.isLate ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        Retard {item.daysLate}j
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        En attente
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>Date : {item.date ? new Date(item.date).toLocaleDateString('fr-FR') : '-'}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                      <User className="w-3.5 h-3.5 text-blue-500" />
                      {item.chantiers?.clients?.name || item.third_party_name || 'Client BTP'}
                    </span>
                    {item.chantiers?.name && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-amber-600 font-medium">
                          <HardHat className="w-3.5 h-3.5" />
                          {item.chantiers.name}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                  <div className="text-right">
                    <span className="font-bold text-slate-900 dark:text-white text-base block font-mono">
                      {(Number(item.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </span>
                    <span className="text-[11px] text-slate-400 block font-mono">
                      HT : {(Number(item.amount_ht) || Number(item.amount_ttc) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </span>
                  </div>

                  {/* Boutons d'Action Rapide */}
                  <div className="flex items-center gap-1.5">
                    {!item.isPaid && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleMarkAsPaid(item.id)}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-xl text-xs font-bold transition-all"
                        >
                          Encaissé
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(item)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Relancer</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
                      title="Imprimer"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 🚨 Modal de Relance Facture Impayée */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-emerald-600" />
                Relancer le Client
              </h2>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Message pré-rédigé pour la facture <strong>{selectedInvoice.description}</strong> ({Number(selectedInvoice.amount_ttc).toFixed(2)} € TTC) :
              </p>

              <textarea
                rows={7}
                readOnly
                value={getReminderText(selectedInvoice)}
                className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs leading-relaxed font-sans focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={copyReminder}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                {copiedReminder ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedReminder ? 'Texte copié !' : 'Copier le texte'}</span>
              </button>

              {selectedInvoice.chantiers?.clients?.phone ? (
                <a
                  href={`https://wa.me/${selectedInvoice.chantiers.clients.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(getReminderText(selectedInvoice))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Envoyer par WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={copyReminder}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                >
                  Copier pour Email
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
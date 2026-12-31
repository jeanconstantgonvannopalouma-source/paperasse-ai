'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  MapPin, 
  Building2, 
  User, 
  HardHat, 
  FileText, 
  MessageSquare, 
  Loader2, 
  X, 
  ArrowUpRight,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export default function ClientsPage() {
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<any[]>([]);
  const [chantiers, setChantiers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [organizationId, setOrganizationId] = useState<string>('');

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'particulier' | 'entreprise'>('all');

  // Modal Nouveau Client
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [newClient, setNewClient] = useState({
    name: '',
    client_type: 'particulier',
    email: '',
    phone: '',
    address: '',
    postal_code: '',
    siret: '',
    notes: '',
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

      const [clientsRes, chantiersRes, txRes] = await Promise.all([
        supabase
          .from('clients')
          .select('*')
          .eq('organization_id', profile.organization_id)
          .order('name', { ascending: true }),
        supabase
          .from('chantiers')
          .select('id, name, client_id, budget, status')
          .eq('organization_id', profile.organization_id),
        supabase
          .from('transactions')
          .select('*')
          .eq('organization_id', profile.organization_id)
      ]);

      if (clientsRes.data) setClients(clientsRes.data);
      if (chantiersRes.data) setChantiers(chantiersRes.data);
      if (txRes.data) setTransactions(txRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Calculs financiers par client
  const clientsWithStats = clients.map((client) => {
    const clientChantiers = chantiers.filter((c) => c.client_id === client.id);
    const clientChantierIds = clientChantiers.map((c) => c.id);

    // Chiffre d'affaires facturé lié aux chantiers du client
    const totalBilled = transactions
      .filter((t) => t.chantier_id && clientChantierIds.includes(t.chantier_id) && t.transaction_type === 'income')
      .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

    return {
      ...client,
      chantiersCount: clientChantiers.length,
      activeChantiersCount: clientChantiers.filter((c) => c.status === 'active' || !c.status).length,
      totalBilled,
    };
  });

  // Filtrage
  const filteredClients = clientsWithStats.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.phone && c.phone.includes(searchQuery)) ||
      (c.address && c.address.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (typeFilter === 'all') return true;
    return (c.client_type || 'particulier') === typeFilter;
  });

  // KPIs Globaux
  const countParticuliers = clients.filter((c) => c.client_type === 'particulier' || !c.client_type).length;
  const countEntreprises = clients.filter((c) => c.client_type === 'entreprise').length;
  const totalClientsBilled = clientsWithStats.reduce((sum, c) => sum + c.totalBilled, 0);

  // Création client
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.name.trim()) return;

    setCreating(true);
    setModalError(null);

    try {
      const { error } = await supabase.from('clients').insert({
        organization_id: organizationId,
        name: newClient.name.trim(),
        client_type: newClient.client_type,
        email: newClient.email.trim() || null,
        phone: newClient.phone.trim() || null,
        address: newClient.address.trim() || null,
        postal_code: newClient.postal_code.trim() || null,
        siret: newClient.siret.trim() || null,
        notes: newClient.notes.trim() || null,
      });

      if (error) throw error;

      setIsModalOpen(false);
      setNewClient({
        name: '',
        client_type: 'particulier',
        email: '',
        phone: '',
        address: '',
        postal_code: '',
        siret: '',
        notes: '',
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
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de votre répertoire clients...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-blue-500" />
            Répertoire & Clients
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gérez vos clients particuliers et entreprises, leurs coordonnées et leurs chantiers associés.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau Client</span>
        </button>
      </div>

      {/* 4 KPIs Clients */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Clients</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {clients.length}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Base active BTP</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Particuliers</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            {countParticuliers}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Rénovation & Dépannage</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Entreprises / Syndics</span>
          <span className="text-xl font-bold text-purple-600 mt-1 block">
            {countEntreprises}
          </span>
          <span className="text-xs text-slate-400 block mt-1">B2B / Sous-traitance</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Facturé Cumulé</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalClientsBilled.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Chiffre d&apos;affaires généré</span>
        </div>
      </div>

      {/* Barre de Recherche & Filtres */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
        {/* Recherche */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher par nom, téléphone, ville..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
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
            Tous ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('particulier')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              typeFilter === 'particulier'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Particuliers ({countParticuliers})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('entreprise')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              typeFilter === 'entreprise'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Entreprises ({countEntreprises})
          </button>
        </div>
      </div>

      {/* Grille des Fiches Clients */}
      {filteredClients.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Users className="w-12 h-12 text-slate-400 mx-auto" />
          <p className="text-slate-700 dark:text-slate-300 font-medium">Aucun client trouvé</p>
          <p className="text-xs text-slate-400">Ajoutez vos clients pour lier facilement vos devis et chantiers.</p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau Client</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClients.map((client) => (
            <div
              key={client.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-blue-500 transition-all"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl">
                      {client.client_type === 'entreprise' ? (
                        <Building2 className="w-5 h-5" />
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base">
                        {client.name}
                      </h3>
                      <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                        {client.client_type === 'entreprise' ? 'Professionnel / Syndic' : 'Particulier'}
                      </span>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {client.chantiersCount} chantier(s)
                  </span>
                </div>

                {/* Coordonnées de contact */}
                <div className="space-y-1.5 text-xs text-slate-500 pt-1">
                  {client.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-medium text-slate-800 dark:text-slate-200">{client.phone}</span>
                    </p>
                  )}

                  {client.email && (
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{client.email}</span>
                    </p>
                  )}

                  {client.address && (
                    <p className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{client.address} {client.postal_code}</span>
                    </p>
                  )}

                  {client.siret && (
                    <p className="text-[11px] font-mono text-slate-400">
                      SIRET : {client.siret}
                    </p>
                  )}
                </div>
              </div>

              {/* ⚡ Actions Rapides Terrain (Appel / WhatsApp / GPS) */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {client.phone ? (
                    <a
                      href={`tel:${client.phone}`}
                      className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Appeler</span>
                    </a>
                  ) : (
                    <span className="py-1.5 px-2 bg-slate-50 dark:bg-slate-800/40 text-slate-300 rounded-lg text-xs text-center">
                      Pas de tel
                    </span>
                  )}

                  {client.phone ? (
                    <a
                      href={`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-2 bg-green-50 hover:bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  ) : (
                    <span className="py-1.5 px-2 bg-slate-50 dark:bg-slate-800/40 text-slate-300 rounded-lg text-xs text-center">
                      -
                    </span>
                  )}

                  {client.address ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(client.address + ' ' + (client.postal_code || ''))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>GPS</span>
                    </a>
                  ) : (
                    <span className="py-1.5 px-2 bg-slate-50 dark:bg-slate-800/40 text-slate-300 rounded-lg text-xs text-center">
                      Pas d&apos;adr
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-center text-xs text-slate-500 pt-1">
                  <span>CA facturé :</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {client.totalBilled.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 👤 Modal Nouveau Client */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-500" />
                Nouveau Contact Client
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Type de Client *
                  </label>
                  <select
                    value={newClient.client_type}
                    onChange={(e) => setNewClient({ ...newClient, client_type: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  >
                    <option value="particulier">Particulier</option>
                    <option value="entreprise">Entreprise / Syndic / Pro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Nom / Raison Sociale *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: M. Dupont, SCI Horizon..."
                    value={newClient.name}
                    onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Téléphone (Appels / WhatsApp)
                  </label>
                  <input
                    type="tel"
                    placeholder="Ex: 06 12 34 56 78"
                    value={newClient.phone}
                    onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="client@gmail.com"
                    value={newClient.email}
                    onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Adresse d&apos;intervention / Facturation
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 14 Rue de la Paix"
                    value={newClient.address}
                    onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Code Postal
                  </label>
                  <input
                    type="text"
                    placeholder="75001"
                    value={newClient.postal_code}
                    onChange={(e) => setNewClient({ ...newClient, postal_code: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>
              </div>

              {newClient.client_type === 'entreprise' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Numéro SIRET (Optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 123 456 789 00012"
                    value={newClient.siret}
                    onChange={(e) => setNewClient({ ...newClient, siret: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono"
                  />
                </div>
              )}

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
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer le Client</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
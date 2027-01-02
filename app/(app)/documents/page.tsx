'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { 
  FileText, 
  Camera, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  HardHat, 
  Calendar, 
  Download, 
  Eye, 
  X, 
  Loader2,
  Trash2,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export default function DocumentsPage() {
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<any[]>([]);
  const [chantiers, setChantiers] = useState<any[]>([]);
  
  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChantier, setSelectedChantier] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'validated' | 'analyzing' | 'error'>('all');

  // Modal d'aperçu
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);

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

      const [docsRes, chantiersRes] = await Promise.all([
        supabase
          .from('documents')
          .select('*, chantiers(id, name)')
          .eq('organization_id', profile.organization_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('chantiers')
          .select('id, name')
          .eq('organization_id', profile.organization_id)
          .order('name', { ascending: true })
      ]);

      if (docsRes.data) setDocuments(docsRes.data);
      if (chantiersRes.data) setChantiers(chantiersRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Filtrage
  const filteredDocs = documents.filter((doc) => {
    const supplier = doc.extracted_data?.supplier || doc.extracted_data?.third_party_name || '';
    const fileName = doc.file_name || '';
    const chantierName = doc.chantiers?.name || '';

    const matchesSearch =
      supplier.toLowerCase().includes(searchQuery.toLowerCase()) ||
      fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chantierName.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedChantier !== 'all' && doc.chantier_id !== selectedChantier) return false;
    
    if (statusFilter === 'validated' && !(doc.status === 'analyzed' || doc.status === 'validated')) return false;
    if (statusFilter === 'analyzing' && doc.status !== 'analyzing' && doc.status !== 'uploaded') return false;
    if (statusFilter === 'error' && doc.status !== 'error') return false;

    return true;
  });

  // KPIs
  const totalCount = documents.length;
  const validatedCount = documents.filter((d) => d.status === 'analyzed' || d.status === 'validated').length;
  const pendingCount = documents.filter((d) => d.status === 'uploaded' || d.status === 'analyzing').length;
  const totalVatExtracted = documents.reduce((sum, d) => sum + (Number(d.extracted_data?.vat_amount) || 0), 0);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Ouverture de votre classeur numérique...</p>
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
            Classeur & Justificatifs Scannés
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tous vos tickets, factures fournisseurs et reçus extraits par l&apos;IA et archivés.
          </p>
        </div>

        <Link
          href="/documents/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
        >
          <Camera className="w-4 h-4" />
          <span>Scanner un ticket</span>
        </Link>
      </div>

      {/* 4 KPIs Documents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Total Pièces Numérisées</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalCount}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Archivées au coffre-fort</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Extraits & Validés par IA</span>
          <span className="text-2xl font-bold text-emerald-600 mt-1 block">
            {validatedCount}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Données prêtes pour le FEC</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">En Cours d&apos;Analyse</span>
          <span className={`text-2xl font-bold mt-1 block ${pendingCount > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
            {pendingCount}
          </span>
          <span className="text-xs text-slate-400 block mt-1">Traitement Gemini en cours</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">TVA Détectée & Sauvée</span>
          <span className="text-2xl font-bold text-blue-600 mt-1 block">
            {totalVatExtracted.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Total TVA déductible</span>
        </div>
      </div>

      {/* Barre de Recherche & Filtres */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
          {/* Recherche */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher fournisseur, ticket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Filtre Chantier */}
          <select
            value={selectedChantier}
            onChange={(e) => setSelectedChantier(e.target.value)}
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

        {/* Filtres Statut */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tous ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('validated')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'validated'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Validés ({validatedCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('analyzing')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'analyzing'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            En traitement ({pendingCount})
          </button>
        </div>
      </div>

      {/* Grille des Justificatifs */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-400 mx-auto" />
          <p className="text-slate-700 dark:text-slate-300 font-medium">Aucun justificatif trouvé</p>
          <p className="text-xs text-slate-400">Prenez en photo votre premier ticket de caisse.</p>
          <Link
            href="/documents/upload"
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
          >
            <Camera className="w-4 h-4" />
            <span>Scanner maintenant</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDocs.map((doc) => {
            const supplier = doc.extracted_data?.supplier || doc.extracted_data?.third_party_name || 'Ticket BTP';
            const amountTtc = Number(doc.extracted_data?.amount_ttc) || 0;
            const amountHt = Number(doc.extracted_data?.amount_ht) || 0;
            const vat = Number(doc.extracted_data?.vat_amount) || 0;

            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className="group cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-4 shadow-sm transition-all flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-2 truncate">
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-xl flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate group-hover:text-emerald-600 transition-colors">
                          {supplier}
                        </h3>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          {doc.created_at ? new Date(doc.created_at).toLocaleDateString('fr-FR') : '-'}
                        </span>
                      </div>
                    </div>

                    {doc.status === 'analyzed' || doc.status === 'validated' ? (
                      <span className="p-1 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="p-1 text-amber-500 bg-amber-50 dark:bg-amber-950/40 rounded-lg">
                        <Clock className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Chantier rattaché */}
                  <div className="mt-3">
                    {doc.chantiers?.name ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md truncate max-w-full">
                        <HardHat className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{doc.chantiers.name}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">Sans chantier spécifique</span>
                    )}
                  </div>
                </div>

                {/* Footer Carte Justificatif */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Montant TTC</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                      {amountTtc > 0 ? `${amountTtc.toFixed(2)} €` : 'À vérifier'}
                    </span>
                  </div>

                  {vat > 0 && (
                    <div className="text-right">
                      <span className="text-slate-400 text-[10px] block">TVA déduite</span>
                      <span className="font-semibold text-emerald-600 text-xs font-mono">
                        +{vat.toFixed(2)} €
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 🔍 Modal de Consultation & Audit du Document */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Détail de la Pièce Justificative
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Image ou Aperçu */}
              <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[200px] overflow-hidden">
                {selectedDoc.file_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedDoc.file_url}
                    alt="Ticket"
                    className="max-h-64 object-contain rounded-lg shadow-sm"
                  />
                ) : (
                  <div className="text-center space-y-2 text-slate-400">
                    <FileText className="w-12 h-12 mx-auto" />
                    <span className="text-xs block">{selectedDoc.file_name || 'Fichier numérisé'}</span>
                  </div>
                )}
              </div>

              {/* Données Extraites */}
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Fournisseur Détecté :</span>
                  <span className="font-bold text-slate-900 dark:text-white text-base">
                    {selectedDoc.extracted_data?.supplier || selectedDoc.extracted_data?.third_party_name || 'Non spécifié'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="text-slate-400 block">Total TTC</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                      {(Number(selectedDoc.extracted_data?.amount_ttc) || 0).toFixed(2)} €
                    </span>
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="text-slate-400 block">Total HT</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                      {(Number(selectedDoc.extracted_data?.amount_ht) || 0).toFixed(2)} €
                    </span>
                  </div>
                </div>

                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-800 dark:text-emerald-300">
                  <span className="block text-[11px]">TVA Déductible Récupérée</span>
                  <span className="font-bold text-sm font-mono">
                    {(Number(selectedDoc.extracted_data?.vat_amount) || 0).toFixed(2)} €
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block">Chantier Associé :</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedDoc.chantiers?.name || 'Dépense générale (aucun chantier)'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block">Date de la transaction :</span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">
                    {selectedDoc.extracted_data?.date || new Date(selectedDoc.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 text-white rounded-xl text-xs font-bold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
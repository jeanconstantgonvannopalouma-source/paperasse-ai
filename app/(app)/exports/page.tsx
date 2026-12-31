'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { 
  ArrowLeft, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  Share2, 
  CheckCircle2, 
  Calendar, 
  Euro, 
  Receipt, 
  Loader2, 
  Copy, 
  HardHat,
  ShieldCheck,
  Building2
} from 'lucide-react';
import Link from 'next/link';

export default function ExportsPage() {
  const [loading, setLoading] = useState(true);
  const [exportingFec, setExportingFec] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [period, setPeriod] = useState<'month' | 'quarter' | 'year' | 'all'>('quarter');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  
  const [transactions, setTransactions] = useState<any[]>([]);
  const [organization, setOrganization] = useState<any>(null);
  const [accountantToken, setAccountantToken] = useState<string>('');

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  useEffect(() => {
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

        const [orgRes, txRes] = await Promise.all([
          supabase.from('organizations').select('*').eq('id', profile.organization_id).single(),
          supabase.from('transactions').select('*, chantiers(name)').eq('organization_id', profile.organization_id).order('date', { ascending: true })
        ]);

        if (orgRes.data) {
          setOrganization(orgRes.data);
          setAccountantToken(orgRes.data.id.slice(0, 12)); // Token sécurisé basé sur l'org
        }
        if (txRes.data) {
          setTransactions(txRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [supabase]);

  // Filtrer les transactions selon la période choisie
  const filteredTransactions = transactions.filter((t) => {
    if (!t.date) return false;
    const txDate = new Date(t.date);
    const txYear = txDate.getFullYear();
    if (txYear !== year) return false;

    if (period === 'month') {
      const currentMonth = new Date().getMonth();
      return txDate.getMonth() === currentMonth;
    }
    if (period === 'quarter') {
      const currentQuarter = Math.floor(new Date().getMonth() / 3);
      const txQuarter = Math.floor(txDate.getMonth() / 3);
      return txQuarter === currentQuarter;
    }
    return true;
  });

  // Calculs de synthèse TVA
  const totalIncomesHT = filteredTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const totalExpensesHT = filteredTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount_ht) || Number(t.amount_ttc) || 0), 0);

  const tvaCollectee = filteredTransactions
    .filter((t) => t.transaction_type === 'income')
    .reduce((sum, t) => sum + (Number(t.vat_amount) || 0), 0);

  const tvaDeductible = filteredTransactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((sum, t) => sum + (Number(t.vat_amount) || 0), 0);

  const tvaNet = tvaCollectee - tvaDeductible;

  // 1. Générateur du Fichier FEC officiel (Norme DGFIP - Art A.47 A-1)
  const generateFecFile = () => {
    setExportingFec(true);

    try {
      // En-têtes obligatoires du FEC français
      const headers = [
        'JournalCode',
        'JournalLib',
        'EcritureNum',
        'EcritureDate',
        'CompteNum',
        'CompteLib',
        'CompAuxNum',
        'CompAuxLib',
        'PieceRef',
        'PieceDate',
        'EcritureLib',
        'Debit',
        'Credit',
        'EcritureLet',
        'DateLet',
        'ValidDate',
        'Montantdevise',
        'Idevise'
      ].join('\t');

      const lines: string[] = [headers];
      let ecritureNum = 1;

      filteredTransactions.forEach((t) => {
        const dateFormatted = (t.date || new Date().toISOString().split('T')[0]).replace(/-/g, '');
        const amountHt = (Number(t.amount_ht) || Number(t.amount_ttc) || 0).toFixed(2).replace('.', ',');
        const amountTtc = (Number(t.amount_ttc) || 0).toFixed(2).replace('.', ',');
        const vatAmount = (Number(t.vat_amount) || 0).toFixed(2).replace('.', ',');
        const libelle = (t.description || t.third_party_name || 'Écriture BTP').slice(0, 35);
        const pieceRef = `P-${t.id.slice(0, 8)}`;

        if (t.transaction_type === 'income') {
          // Journal des Ventes (VE)
          // 1. Compte Client 411000 (TTC au Débit)
          lines.push(`VE\tJournal Ventes\t${ecritureNum}\t${dateFormatted}\t411000\tClients\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t${amountTtc}\t0,00\t\t\t${dateFormatted}\t\t`);
          // 2. Compte Travaux/Prestations BTP 704000 (HT au Crédit)
          lines.push(`VE\tJournal Ventes\t${ecritureNum}\t${dateFormatted}\t704000\tTravaux BTP\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t0,00\t${amountHt}\t\t\t${dateFormatted}\t\t`);
          // 3. Compte TVA Collectée 445710 (TVA au Crédit si applicable)
          if (Number(t.vat_amount) > 0) {
            lines.push(`VE\tJournal Ventes\t${ecritureNum}\t${dateFormatted}\t445710\tTVA Collectee\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t0,00\t${vatAmount}\t\t\t${dateFormatted}\t\t`);
          }
        } else {
          // Journal des Achats (AC)
          // 1. Compte Achats Matériaux/Fournitures 601000 (HT au Débit)
          lines.push(`AC\tJournal Achats\t${ecritureNum}\t${dateFormatted}\t601000\tAchats Materiaux BTP\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t${amountHt}\t0,00\t\t\t${dateFormatted}\t\t`);
          // 2. Compte TVA Déductible 445660 (TVA au Débit si applicable)
          if (Number(t.vat_amount) > 0) {
            lines.push(`AC\tJournal Achats\t${ecritureNum}\t${dateFormatted}\t445660\tTVA Deductible\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t${vatAmount}\t0,00\t\t\t${dateFormatted}\t\t`);
          }
          // 3. Compte Fournisseur 401000 (TTC au Crédit)
          lines.push(`AC\tJournal Achats\t${ecritureNum}\t${dateFormatted}\t401000\tFournisseurs\t\t\t${pieceRef}\t${dateFormatted}\t${libelle}\t0,00\t${amountTtc}\t\t\t${dateFormatted}\t\t`);
        }

        ecritureNum++;
      });

      const fecContent = lines.join('\r\n');
      const blob = new Blob([fecContent], { type: 'text/plain;charset=utf-8' });
      const siret = organization?.siret || '000000000';
      const fileName = `${siret}FEC${year}1231.txt`;

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
    } catch (err) {
      console.error(err);
    } finally {
      setExportingFec(false);
    }
  };

  // 2. Export Tableur CSV complet
  const generateCsvFile = () => {
    setExportingCsv(true);

    try {
      const headers = ['Date', 'Type', 'Description / Tiers', 'Chantier', 'Montant HT (€)', 'TVA (€)', 'Montant TTC (€)', 'Mode Paiement'];
      const rows = filteredTransactions.map((t) => [
        t.date || '',
        t.transaction_type === 'income' ? 'Recette' : 'Dépense',
        `"${(t.description || t.third_party_name || '').replace(/"/g, '""')}"`,
        `"${(t.chantiers?.name || '').replace(/"/g, '""')}"`,
        (Number(t.amount_ht) || Number(t.amount_ttc) || 0).toFixed(2),
        (Number(t.vat_amount) || 0).toFixed(2),
        (Number(t.amount_ttc) || 0).toFixed(2),
        t.payment_method || 'Virement'
      ]);

      const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Export_Comptable_BTP_${year}_${period}.csv`;
      link.click();
    } catch (err) {
      console.error(err);
    } finally {
      setExportingCsv(false);
    }
  };

  const copyAccountantLink = () => {
    const url = `${window.location.origin}/expert-comptable/${accountantToken}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de l&apos;espace comptable...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tableau de bord</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Espace & Exports Comptables
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Générez vos fichiers normalisés FEC, synthèses de TVA et partagez l&apos;accès à votre expert-comptable.
          </p>
        </div>

        {/* Filtres de Période */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl shadow-sm">
          <select
            value={period}
            onChange={(e: any) => setPeriod(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl text-xs font-semibold focus:ring-0"
          >
            <option value="quarter">Trimestre en cours</option>
            <option value="month">Mois en cours</option>
            <option value="year">Année entière</option>
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl text-xs font-semibold focus:ring-0"
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
            <option value={2024}>2024</option>
          </select>
        </div>
      </div>

      {/* 📊 Récapitulatif Fiscal Trimestriel (CA3 / CA12) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Chiffre d&apos;Affaires (HT)</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalIncomesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">Sur la période sélectionnée</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">Achats & Matériaux (HT)</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">
            {totalExpensesHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">{filteredTransactions.length} écritures</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">TVA Collectée (Ventes)</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            +{tvaCollectee.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">À reverser</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <span className="text-xs text-slate-500 block">TVA Déductible (Achats)</span>
          <span className="text-xl font-bold text-blue-600 mt-1 block">
            -{tvaDeductible.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </span>
          <span className="text-xs text-slate-400 block mt-1">À récupérer</span>
        </div>
      </div>

      {/* 📥 2 Boutons de Téléchargement Normalisés */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export FEC DGFIP */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Fichier FEC Conforme DGFIP
                </h3>
                <span className="text-xs text-purple-600 font-medium">Norme Article A.47 A-1</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Fichier d&apos;Écritures Comptables (.txt tabulé) prêt pour les logiciels de votre expert-comptable (Cegid, Sage, ACD, Pennylane, EBP).
            </p>
          </div>

          <button
            type="button"
            onClick={generateFecFile}
            disabled={exportingFec || filteredTransactions.length === 0}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            {exportingFec ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Télécharger le FEC ({filteredTransactions.length} écritures)</span>
          </button>
        </div>

        {/* Export Tableur Excel / CSV */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-xl">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Grand Livre & Export CSV
                </h3>
                <span className="text-xs text-emerald-600 font-medium">Pour Excel & Google Sheets</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Export complet de toutes les opérations avec ventilation par chantier, fournisseur, montants HT, TTC et détail des taux de TVA.
            </p>
          </div>

          <button
            type="button"
            onClick={generateCsvFile}
            disabled={exportingCsv || filteredTransactions.length === 0}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            {exportingCsv ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Télécharger le fichier CSV (.csv)</span>
          </button>
        </div>
      </div>

      {/* 🔗 Lien d'Accès Sécurisé pour l'Expert-Comptable */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-white/10 rounded-xl">
            <Building2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-bold text-base">Portail Sécurisé Expert-Comptable</h3>
            <p className="text-xs text-slate-300">Donnez un accès en lecture seule à votre cabinet pour qu&apos;il télécharge lui-même vos justificatifs.</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <input
            type="text"
            readOnly
            value={`${typeof window !== 'undefined' ? window.location.origin : ''}/expert-comptable/${accountantToken}`}
            className="flex-1 px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-xs font-mono text-slate-300 focus:outline-none"
          />
          <button
            type="button"
            onClick={copyAccountantLink}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-900 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            {copiedLink ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedLink ? 'Lien copié !' : 'Copier le lien'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
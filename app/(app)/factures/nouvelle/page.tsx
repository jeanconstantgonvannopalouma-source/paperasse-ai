'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { 
  ArrowLeft, 
  FileText, 
  Plus, 
  Trash2, 
  Calculator, 
  ShieldCheck, 
  AlertCircle, 
  Loader2, 
  CheckCircle2,
  HardHat,
  User,
  Printer
} from 'lucide-react';
import Link from 'next/link';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPriceHt: number;
  vatRate: number; // 20, 10, 5.5, 0 (Autoliquidation)
}

export default function NewInvoicePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Données de base
  const [clients, setClients] = useState<{ id: string; name: string; address?: string }[]>([]);
  const [chantiers, setChantiers] = useState<{ id: string; name: string; client_id?: string }[]>([]);
  const [organization, setOrganization] = useState<{
    id: string;
    name: string;
    siret?: string;
    address?: string;
  } | null>(null);

  // Formulaire Facture
  const [docType, setDocType] = useState<'facture' | 'devis' | 'acompte' | 'solde'>('facture');
  const [invoiceNumber, setInvoiceNumber] = useState(`FAC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedChantierId, setSelectedChantierId] = useState('');
  
  // Mentions BTP
  const [insuranceName, setInsuranceName] = useState('SMA BTP / AXA');
  const [insurancePolicy, setInsurancePolicy] = useState('POL-DEC-2026-FR');
  const [isAutoliquidation, setIsAutoliquidation] = useState(false);

  // Lignes de facturation
  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: '1',
      description: 'Main d’œuvre & Travaux de rénovation',
      quantity: 1,
      unit: 'forfait',
      unitPriceHt: 1200,
      vatRate: 10,
    },
    {
      id: '2',
      description: 'Fourniture et pose de matériel',
      quantity: 1,
      unit: 'u',
      unitPriceHt: 450,
      vatRate: 20,
    },
  ]);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  // Charger les données de l'organisation, clients et chantiers
  useEffect(() => {
    async function initData() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push('/login');
          return;
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('organization_id')
          .eq('id', user.id)
          .single();

        if (!profile?.organization_id) {
          router.push('/onboarding');
          return;
        }

        const orgId = profile.organization_id;

        // Charger organisation, clients et chantiers en parallèle
        const [orgRes, clientsRes, chantiersRes] = await Promise.all([
          supabase.from('organizations').select('*').eq('id', orgId).single(),
          supabase.from('clients').select('id, name, address').eq('organization_id', orgId),
          supabase.from('chantiers').select('id, name, client_id').eq('organization_id', orgId),
        ]);

        if (orgRes.data) setOrganization(orgRes.data);
        if (clientsRes.data) {
          setClients(clientsRes.data);
          if (clientsRes.data.length > 0) setSelectedClientId(clientsRes.data[0].id);
        }
        if (chantiersRes.data) {
          setChantiers(chantiersRes.data);
          if (chantiersRes.data.length > 0) setSelectedChantierId(chantiersRes.data[0].id);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erreur de chargement');
      } finally {
        setLoading(false);
      }
    }

    initData();
  }, [supabase, router]);

  // Ajouter / Supprimer / Modifier une ligne
  const addItem = () => {
    setItems([
      ...items,
      {
        id: String(Date.now()),
        description: '',
        quantity: 1,
        unit: 'm²',
        unitPriceHt: 0,
        vatRate: isAutoliquidation ? 0 : 10,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(
      items.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Calculs financiers
  const totalHt = items.reduce((acc, item) => acc + item.quantity * item.unitPriceHt, 0);
  
  const vatDetails = items.reduce((acc, item) => {
    const itemHt = item.quantity * item.unitPriceHt;
    const vatAmount = isAutoliquidation ? 0 : itemHt * (item.vatRate / 100);
    acc[item.vatRate] = (acc[item.vatRate] || 0) + vatAmount;
    return acc;
  }, {} as Record<number, number>);

  const totalVat = isAutoliquidation
    ? 0
    : Object.values(vatDetails).reduce((acc, val) => acc + val, 0);

  const totalTtc = totalHt + totalVat;

  // Sauvegarde
  const handleSaveInvoice = async () => {
    setSaving(true);
    setError(null);

    try {
      if (!organization) throw new Error('Organisation introuvable');
      if (totalHt <= 0) throw new Error('Veuillez saisir un montant valide');

      const selectedClient = clients.find((c) => c.id === selectedClientId);

      // Enregistrer comme transaction de revenu
      const { error: txError } = await supabase.from('transactions').insert({
        organization_id: organization.id,
        chantier_id: selectedChantierId || null,
        transaction_type: 'income',
        description: `${docType.toUpperCase()} ${invoiceNumber} - ${selectedClient?.name || 'Client'}`,
        third_party_name: selectedClient?.name || 'Client BTP',
        amount_ht: +totalHt.toFixed(2),
        amount_ttc: +totalTtc.toFixed(2),
        vat_amount: +totalVat.toFixed(2),
        date: date,
        payment_method: 'virement',
        status: docType === 'devis' ? 'pending' : 'valide',
      });

      if (txError) throw txError;

      setSuccess(true);
      setTimeout(() => {
        router.push(selectedChantierId ? `/chantiers/${selectedChantierId}` : '/dashboard');
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Chargement du module de facturation BTP...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tableau de bord</span>
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer / PDF</span>
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Édition de Devis & Facture BTP
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Conforme aux normes du bâtiment (mention décennale, multi-TVA, autoliquidation).
        </p>
      </div>

      {/* Paramètres Clés */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Type de Document</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as 'facture' | 'devis' | 'acompte' | 'solde')}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-emerald-600"
            >
              <option value="facture">Facture</option>
              <option value="devis">Devis</option>
              <option value="acompte">Facture d&apos;Acompte (30%)</option>
              <option value="solde">Facture de Solde</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Numéro</label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Date d&apos;émission</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Échéance de paiement</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Client & Chantier */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-500" />
              Client
            </label>
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
              <HardHat className="w-3.5 h-3.5 text-amber-500" />
              Chantier Rattaché
            </label>
            <select
              value={selectedChantierId}
              onChange={(e) => setSelectedChantierId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium"
            >
              <option value="">-- Aucun chantier spécifique --</option>
              {chantiers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Option Autoliquidation BTP */}
        <div className="pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isAutoliquidation}
              onChange={(e) => setIsAutoliquidation(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Autoliquidation de la TVA (Sous-traitance BTP - Art. 283-2 nonies du CGI)
            </span>
          </label>
        </div>
      </div>

      {/* Lignes de Prestation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600" />
            Lignes de prestations & Fournitures
          </h2>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-lg text-xs font-bold transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter une ligne</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-12 gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl items-center text-sm"
            >
              <div className="col-span-12 md:col-span-5">
                <input
                  type="text"
                  placeholder="Désignation des travaux..."
                  value={item.description}
                  onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium"
                />
              </div>

              <div className="col-span-3 md:col-span-2">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Qté"
                  value={item.quantity}
                  onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div className="col-span-3 md:col-span-1">
                <select
                  value={item.unit}
                  onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                >
                  <option value="m²">m²</option>
                  <option value="ml">ml</option>
                  <option value="h">h</option>
                  <option value="u">u</option>
                  <option value="forfait">forfait</option>
                  <option value="kg">kg</option>
                </select>
              </div>

              <div className="col-span-3 md:col-span-2">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Prix HT"
                  value={item.unitPriceHt}
                  onChange={(e) => updateItem(item.id, 'unitPriceHt', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="col-span-2 md:col-span-1">
                <select
                  disabled={isAutoliquidation}
                  value={isAutoliquidation ? 0 : item.vatRate}
                  onChange={(e) => updateItem(item.id, 'vatRate', parseFloat(e.target.value) || 0)}
                  className="w-full px-1.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                >
                  <option value="20">20%</option>
                  <option value="10">10%</option>
                  <option value="5.5">5.5%</option>
                  <option value="0">0%</option>
                </select>
              </div>

              <div className="col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={items.length <= 1}
                  className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Récapitulatif Totaux */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col items-end space-y-1.5 text-sm">
          <div className="flex justify-between w-64 text-slate-500">
            <span>Total HT :</span>
            <span className="font-semibold">{totalHt.toFixed(2)} €</span>
          </div>

          {!isAutoliquidation && (
            <div className="flex justify-between w-64 text-slate-500">
              <span>TVA Totale :</span>
              <span className="font-semibold">{totalVat.toFixed(2)} €</span>
            </div>
          )}

          {isAutoliquidation && (
            <p className="text-xs text-amber-600 italic">
              TVA autoliquidée par le preneur (Art. 283-2 nonies du CGI)
            </p>
          )}

          <div className="flex justify-between w-64 text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
            <span>Net à Payer (TTC) :</span>
            <span className="text-emerald-600">{totalTtc.toFixed(2)} €</span>
          </div>
        </div>
      </div>

      {/* Mentions Légales BTP Obligatoires */}
      <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-semibold text-xs">
          <ShieldCheck className="w-4 h-4" />
          <span>Mentions légales obligatoires BTP (Garantie Décennale)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-0.5">Assurance Décennale</label>
            <input
              type="text"
              value={insuranceName}
              onChange={(e) => setInsuranceName(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-0.5">Numéro de Contrat / Police</label>
            <input
              type="text"
              value={insurancePolicy}
              onChange={(e) => setInsurancePolicy(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-lg font-mono"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Document enregistré avec succès ! Redirection...</span>
        </div>
      )}

      {/* Bouton de validation final */}
      <button
        type="button"
        disabled={saving || success}
        onClick={handleSaveInvoice}
        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-2"
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Enregistrement en cours...</span>
          </>
        ) : (
          <>
            <FileText className="w-5 h-5" />
            <span>Valider et Enregistrer le {docType === 'devis' ? 'Devis' : 'la Facture'} ({totalTtc.toFixed(2)} €)</span>
          </>
        )}
      </button>
    </div>
  );
}
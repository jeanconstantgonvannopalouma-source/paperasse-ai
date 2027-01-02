'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  Building2, 
  ArrowLeft, 
  Euro, 
  Calendar, 
  FileText, 
  Tag, 
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

export default function DocumentUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // États du formulaire
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [extractedSuccess, setExtractedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Champs extraits / modifiables
  const [merchantName, setMerchantName] = useState('');
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().split('T')[0]);
  const [documentNumber, setDocumentNumber] = useState('');
  const [amountHt, setAmountHt] = useState('');
  const [amountTtc, setAmountTtc] = useState('');
  const [amountVat, setAmountVat] = useState('');
  const [vatRate, setVatRate] = useState('20');
  const [category, setCategory] = useState('materiaux');
  const [selectedChantierId, setSelectedChantierId] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [isAutoliquidation, setIsAutoliquidation] = useState(false);

  // Liste des chantiers
  const [chantiers, setChantiers] = useState<Array<{ id: string; name: string; client_name?: string }>>([
    { id: '1', name: 'Rénovation Villa Bellecour', client_name: 'M. Dupont' },
    { id: '2', name: 'Extension Ossature Bois', client_name: 'SCI Immocité' },
    { id: '3', name: 'Réfection Toiture & Zinguerie', client_name: 'Mme Martin' },
    { id: '4', name: 'Dépannage Électricité Urgence', client_name: 'Syndic République' },
  ]);

  // Charger les chantiers réels depuis Supabase si connecté
  useEffect(() => {
    async function loadChantiers() {
      try {
        const { data } = await supabase
          .from('chantiers')
          .select('id, name, client_name')
          .eq('status', 'in_progress');
        if (data && data.length > 0) {
          setChantiers(data);
          setSelectedChantierId(data[0].id);
        } else {
          setSelectedChantierId('1');
        }
      } catch (e) {
        // Fallback sur liste locale
      }
    }
    loadChantiers();
  }, []);

  // Déclenchement lors de la prise de photo / sélection de fichier
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setErrorMessage(null);
    setExtractedSuccess(false);

    // Lancement immédiat de l'extraction IA
    await runAiExtraction(selectedFile);
  };

  const runAiExtraction = async (fileToScan: File) => {
    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append('file', fileToScan);

      const res = await fetch('/api/documents/extract', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Erreur lors de l’analyse IA');
      }

      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setMerchantName(d.merchant_name || '');
        setDocumentDate(d.document_date || new Date().toISOString().split('T')[0]);
        setDocumentNumber(d.document_number || '');
        setAmountHt(d.amount_ht ? d.amount_ht.toString() : '');
        setAmountTtc(d.amount_ttc ? d.amount_ttc.toString() : '');
        setAmountVat(d.amount_vat ? d.amount_vat.toString() : '');
        setCategory(d.category || 'materiaux');
        setItemsSummary(d.items_summary || '');
        setIsAutoliquidation(Boolean(d.is_autoliquidation));
        
        // Détecter le taux dominant
        if (d.vat_details?.rate_10?.vat > 0) setVatRate('10');
        else if (d.vat_details?.rate_5_5?.vat > 0) setVatRate('5.5');
        else if (d.is_autoliquidation) setVatRate('0');
        else setVatRate('20');

        setExtractedSuccess(true);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("L'extraction automatique a échoué. Vous pouvez remplir les champs manuellement.");
    } finally {
      setIsExtracting(false);
    }
  };

  // Calcul automatique du HT ou TTC en cas de saisie manuelle
  const handleTtcChange = (val: string) => {
    setAmountTtc(val);
    const numTtc = parseFloat(val);
    const rate = parseFloat(vatRate);
    if (!isNaN(numTtc) && !isNaN(rate)) {
      const calcHt = numTtc / (1 + rate / 100);
      const calcVat = numTtc - calcHt;
      setAmountHt(calcHt.toFixed(2));
      setAmountVat(calcVat.toFixed(2));
    }
  };

  // Enregistrement final du document et imputation sur le chantier
  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // 1. Sauvegarde en base de données Supabase si configuré
      const { data: userData } = await supabase.auth.getUser();
      
      const payload = {
        organization_id: userData?.user?.id || 'demo-org',
        chantier_id: selectedChantierId || null,
        merchant_name: merchantName,
        document_date: documentDate,
        document_number: documentNumber,
        amount_ht: parseFloat(amountHt) || 0,
        amount_ttc: parseFloat(amountTtc) || 0,
        amount_vat: parseFloat(amountVat) || 0,
        vat_rate: parseFloat(vatRate) || 20,
        category,
        description: itemsSummary,
        is_autoliquidation: isAutoliquidation,
        status: 'validated',
        created_at: new Date().toISOString(),
      };

      await supabase.from('documents').insert([payload]);

      // 2. Redirection vers le chantier concerné ou la liste des documents
      if (selectedChantierId) {
        router.push(`/chantiers/${selectedChantierId}`);
      } else {
        router.push('/documents');
      }
    } catch (error) {
      console.error('Erreur sauvegarde:', error);
      // Redirection même en mode démo
      router.push('/documents');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-6">
      
      {/* Header avec retour */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link 
            href="/documents" 
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
              <Camera className="w-7 h-7 text-amber-400" />
              Scan Facture & Matériaux
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Extraction IA instantanée et imputation directe sur la marge de vos chantiers.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ======================================================== */}
        {/* COLONNE GAUCHE : PRISE DE PHOTO & APERÇU                  */}
        {/* ======================================================== */}
        <div className="lg:col-span-5 space-y-4">
          
          <input 
            type="file" 
            ref={fileInputRef}
            accept="image/*,application/pdf"
            capture="environment" // Active la caméra arrière directement sur smartphone
            onChange={handleFileChange}
            className="hidden"
          />

          {!previewUrl ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-amber-500/40 hover:border-amber-400 bg-slate-900/40 hover:bg-slate-900/80 rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[340px] group shadow-xl"
            >
              <div className="w-20 h-20 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-amber-500/10">
                <Camera className="w-10 h-10" />
              </div>
              <span className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                Prendre une photo du ticket
              </span>
              <p className="text-xs text-slate-400 mt-2 max-w-xs">
                Appareil photo mobile ou glisser-déposer une facture PDF (Point.P, Rexel, Leroy Merlin, essence...)
              </p>
              <button 
                type="button"
                className="mt-6 inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20"
              >
                <Upload className="w-4 h-4" />
                Déclencher la caméra
              </button>
            </div>
          ) : (
            <div className="bg-slate-900 p-4 rounded-3xl border border-slate-800 space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[3/4] flex items-center justify-center">
                <img 
                  src={previewUrl} 
                  alt="Aperçu du ticket" 
                  className="w-full h-full object-contain"
                />

                {isExtracting && (
                  <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                    <Loader2 className="w-12 h-12 text-amber-400 animate-spin mb-4" />
                    <span className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      L'IA analyse le ticket BTP...
                    </span>
                    <p className="text-xs text-slate-400 mt-2 max-w-xs">
                      Extraction des montants HT, TVA 20%/10%/5.5%, date et ventilation des matériaux.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reprendre la photo
                </button>
              </div>
            </div>
          )}

          {extractedSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl flex items-center gap-3 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Ticket analysé avec succès par l'IA. Vérifiez les champs et validez.</span>
            </div>
          )}

          {errorMessage && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex items-center gap-3 text-amber-400 text-xs">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

        </div>

        {/* ======================================================== */}
        {/* COLONNE DROITE : FORMULAIRE & IMPUTATION CHANTIER        */}
        {/* ======================================================== */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-xl">
          <form onSubmit={handleSaveDocument} className="space-y-6">
            
            {/* 1. Rattachement Chantier (Priorité N°1 BTP) */}
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl space-y-2">
              <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Imputer cette dépense sur le chantier :
              </label>
              <select
                value={selectedChantierId}
                onChange={(e) => setSelectedChantierId(e.target.value)}
                className="w-full bg-slate-950 border border-amber-500/40 text-white rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Dépense Générale (Hors Chantier) --</option>
                {chantiers.map((c) => (
                  <option key={c.id} value={c.id}>
                    🏗️ {c.name} {c.client_name ? `(${c.client_name})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Fournisseur & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Fournisseur / Magasin</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Point.P, Cedeo, Rexel..."
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Date du document</label>
                <input
                  type="date"
                  required
                  value={documentDate}
                  onChange={(e) => setDocumentDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* 3. Catégorie & N° Facture */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Type de Dépense</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                >
                  <option value="materiaux">🧱 Matériaux & Fournitures</option>
                  <option value="outillage">🔨 Outillage & Matériel</option>
                  <option value="carburant_peage">⛽ Carburant & Péage</option>
                  <option value="sous_traitance">🤝 Sous-traitance BTP</option>
                  <option value="repas">🍽️ Repas Chantier / Déplacement</option>
                  <option value="autre">📦 Autre Frais Général</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">N° Facture / Ticket (optionnel)</label>
                <input
                  type="text"
                  placeholder="ex: FAC-98214"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* 4. Montants & Ventilation TVA */}
            <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-4">
              <span className="text-xs font-bold text-slate-300 block uppercase tracking-wider">Montants Financiers</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">Montant TTC (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={amountTtc}
                    onChange={(e) => handleTtcChange(e.target.value)}
                    className="w-full bg-slate-900 border border-amber-500/40 text-amber-400 font-bold rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">Montant HT (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={amountHt}
                    onChange={(e) => setAmountHt(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-base focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">Taux TVA</label>
                  <select
                    value={vatRate}
                    onChange={(e) => {
                      setVatRate(e.target.value);
                      if (amountTtc) handleTtcChange(amountTtc);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                  >
                    <option value="20">20% (Standard / Matériaux)</option>
                    <option value="10">10% (Rénovation)</option>
                    <option value="5.5">5.5% (Énergétique)</option>
                    <option value="0">0% (Autoliquidation)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                <span>TVA récupérable calculée :</span>
                <span className="font-bold text-emerald-400 text-sm">
                  {amountVat ? `${parseFloat(amountVat).toFixed(2)} €` : '0.00 €'}
                </span>
              </div>
            </div>

            {/* 5. Articles & Description */}
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1.5">Description des matériaux achetés</label>
              <textarea
                rows={2}
                placeholder="ex: Sacs d'enduit, gaines électriques, vis à placo..."
                value={itemsSummary}
                onChange={(e) => setItemsSummary(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Bouton de Validation Final */}
            <button
              type="submit"
              disabled={isSaving || !amountTtc}
              className="w-full inline-flex items-center justify-center gap-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-base py-4 rounded-2xl shadow-xl shadow-amber-500/20 transition-all hover:scale-[1.01]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Enregistrement sur le chantier...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Valider et Imputer la Dépense</span>
                </>
              )}
            </button>

          </form>
        </div>

      </div>

    </div>
  );
}
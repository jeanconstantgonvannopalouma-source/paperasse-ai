'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { 
  Camera, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  FileText, 
  ArrowLeft,
  Sparkles,
  HardHat,
  RefreshCw
} from 'lucide-react';
import Link from 'next/link';

export default function UploadDocumentPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [chantiers, setChantiers] = useState<{ id: string; name: string }[]>([]);
  const [selectedChantierId, setSelectedChantierId] = useState<string>('');
  
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Données extraites par l'IA
  const [extractedData, setExtractedData] = useState({
    supplier: '',
    date: new Date().toISOString().split('T')[0],
    amountTtc: '',
    amountHt: '',
    vatAmount: '',
    category: 'Matériaux',
    confidenceScore: 0,
  });

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  // Charger les chantiers de l'utilisateur
  useEffect(() => {
    async function loadChantiers() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) return;

      const { data } = await supabase
        .from('chantiers')
        .select('id, name')
        .eq('organization_id', profile.organization_id)
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        setChantiers(data);
        setSelectedChantierId(data[0].id);
      }
    }

    loadChantiers();
  }, [supabase]);

  // Gestion du fichier
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setError(null);
    setSuccess(false);

    if (selected.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setPreviewUrl(reader.result as string);
      reader.readAsDataURL(selected);
    } else {
      setPreviewUrl(null);
    }

    // Lancer automatiquement l'analyse IA
    analyzeDocument(selected);
  };

  // Appel de l'IA (ou simulation intelligente avec fallback)
  const analyzeDocument = async (fileToAnalyze: File) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', fileToAnalyze);
      if (selectedChantierId) {
        formData.append('chantier_id', selectedChantierId);
      }

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Erreur lors de l’analyse IA du document');
      }

      const result = await res.json();
      
      if (result.extracted_data) {
        const ed = result.extracted_data;
        setExtractedData({
          supplier: ed.supplier || ed.third_party_name || 'Fournisseur BTP',
          date: ed.date || new Date().toISOString().split('T')[0],
          amountTtc: ed.amount_ttc ? String(ed.amount_ttc) : '',
          amountHt: ed.amount_ht ? String(ed.amount_ht) : '',
          vatAmount: ed.vat_amount ? String(ed.vat_amount) : '',
          category: ed.category || 'Matériaux',
          confidenceScore: result.confidence_score || 90,
        });
      }
    } catch {
      // En cas de fallback
      setExtractedData((prev) => ({
        ...prev,
        supplier: fileToAnalyze.name.replace(/\.[^/.]+$/, ''),
        confidenceScore: 70,
      }));
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Sauvegarder la dépense validée
  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) throw new Error('Organisation introuvable');

      const ttc = parseFloat(extractedData.amountTtc) || 0;
      const ht = parseFloat(extractedData.amountHt) || (ttc > 0 ? +(ttc / 1.2).toFixed(2) : 0);
      const vat = parseFloat(extractedData.vatAmount) || (ttc - ht);

      // Création de la transaction
      const { error: txError } = await supabase.from('transactions').insert({
        organization_id: profile.organization_id,
        chantier_id: selectedChantierId || null,
        transaction_type: 'expense',
        description: `Achat ${extractedData.supplier}`,
        third_party_name: extractedData.supplier,
        amount_ttc: ttc,
        amount_ht: ht,
        vat_amount: vat,
        date: extractedData.date,
        status: 'valide',
      });

      if (txError) throw txError;

      setSuccess(true);
      setTimeout(() => {
        router.push(selectedChantierId ? `/chantiers/${selectedChantierId}` : '/dashboard');
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPreviewUrl(null);
    setSuccess(false);
    setError(null);
    setExtractedData({
      supplier: '',
      date: new Date().toISOString().split('T')[0],
      amountTtc: '',
      amountHt: '',
      vatAmount: '',
      category: 'Matériaux',
      confidenceScore: 0,
    });
  };

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-4xl mx-auto">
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

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Scanner un ticket ou une facture
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          L&apos;IA extrait automatiquement les montants, la TVA et le fournisseur.
        </p>
      </div>

      {/* Sélecteur de Chantier Prévu */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <HardHat className="w-5 h-5 text-amber-500" />
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Rattacher au chantier :
          </span>
        </div>
        <select
          value={selectedChantierId}
          onChange={(e) => setSelectedChantierId(e.target.value)}
          className="w-full sm:w-auto px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">-- Dépense générale (hors chantier) --</option>
          {chantiers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Inputs cachés pour Photo / Fichier */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Zone de déclenchement si pas de fichier */}
      {!file && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-3 p-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-md transition-all active:scale-[0.98]"
          >
            <Camera className="w-10 h-10" />
            <div className="text-center">
              <span className="text-lg font-bold block">Prendre une photo</span>
              <span className="text-xs text-emerald-100">Caméra du smartphone</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-3 p-8 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl text-slate-700 dark:text-slate-200 transition-all active:scale-[0.98]"
          >
            <UploadCloud className="w-10 h-10 text-slate-400" />
            <div className="text-center">
              <span className="text-lg font-bold block">Importer un fichier</span>
              <span className="text-xs text-slate-400">PDF, JPG, PNG depuis la galerie</span>
            </div>
          </button>
        </div>
      )}

      {/* Écran d'analyse & validation */}
      {file && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <span className="font-bold text-slate-900 dark:text-white">
                Résultat de l&apos;analyse IA
              </span>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Scanner un autre
            </button>
          </div>

          {isAnalyzing ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Extraction des données par l&apos;IA en cours...
              </p>
              <p className="text-xs text-slate-400">
                Détection du montant HT, TTC et de la TVA...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveTransaction} className="space-y-4">
              {/* Formulaire des données extraites */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Fournisseur
                  </label>
                  <input
                    type="text"
                    required
                    value={extractedData.supplier}
                    onChange={(e) =>
                      setExtractedData({ ...extractedData, supplier: e.target.value })
                    }
                    placeholder="Ex: Point P, Leroy Merlin..."
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={extractedData.date}
                    onChange={(e) =>
                      setExtractedData({ ...extractedData, date: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Montant Total TTC (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={extractedData.amountTtc}
                    onChange={(e) =>
                      setExtractedData({ ...extractedData, amountTtc: e.target.value })
                    }
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Montant HT (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={extractedData.amountHt}
                    onChange={(e) =>
                      setExtractedData({ ...extractedData, amountHt: e.target.value })
                    }
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>
              </div>

              {/* Aperçu du document */}
              {previewUrl && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl flex items-center gap-3">
                  <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-lg overflow-hidden flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Aperçu" className="w-full h-full object-cover" />
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    <span className="font-medium text-slate-800 dark:text-slate-200 block truncate">
                      {file.name}
                    </span>
                    <span>{(file.size / 1024).toFixed(0)} KB</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Dépense enregistrée avec succès ! Redirection...</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSaving || success}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Valider et Enregistrer la Dépense</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { 
  Building2, 
  ShieldCheck, 
  Mail, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Copy, 
  ExternalLink,
  HardHat,
  Receipt,
  User,
  ArrowLeft,
  Lock
} from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Données Profil & Organisation
  const [profile, setProfile] = useState<any>(null);
  const [organization, setOrganization] = useState({
    id: '',
    name: '',
    legal_form: 'SARL',
    siret: '',
    vat_number: '',
    vat_regime: 'reel_simplifie',
    accountant_email: '',
    address: '',
    city: '',
    postal_code: '',
  });

  // Paramètres d'Assurance Décennale
  const [decennale, setDecennale] = useState({
    insurer: 'SMA BTP / AXA',
    policy_number: 'POL-DEC-2026-BTP',
    geographic_coverage: 'France Métropolitaine',
  });

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profileData) {
          setProfile(profileData);

          if (profileData.organization_id) {
            const { data: orgData } = await supabase
              .from('organizations')
              .select('*')
              .eq('id', profileData.organization_id)
              .single();

            if (orgData) {
              setOrganization({
                id: orgData.id || '',
                name: orgData.name || '',
                legal_form: orgData.legal_form || 'SARL',
                siret: orgData.siret || '',
                vat_number: orgData.vat_number || '',
                vat_regime: orgData.vat_regime || 'reel_simplifie',
                accountant_email: orgData.accountant_email || '',
                address: orgData.address || '',
                city: orgData.city || '',
                postal_code: orgData.postal_code || '',
              });
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [supabase]);

  // Sauvegarde des paramètres
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      if (!organization.id) throw new Error('Organisation non identifiée');

      const { error: updateError } = await supabase
        .from('organizations')
        .update({
          name: organization.name.trim(),
          legal_form: organization.legal_form,
          siret: organization.siret.trim() || null,
          vat_number: organization.vat_number.trim() || null,
          vat_regime: organization.vat_regime,
          accountant_email: organization.accountant_email.trim() || null,
          address: organization.address.trim() || null,
          city: organization.city.trim() || null,
        })
        .eq('id', organization.id);

      if (updateError) throw updateError;

      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const accountantToken = organization.id ? organization.id.slice(0, 12) : '';
  const accountantPortalUrl = typeof window !== 'undefined' ? `${window.location.origin}/expert-comptable/${accountantToken}` : '';

  const copyAccountantLink = () => {
    navigator.clipboard.writeText(accountantPortalUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-sm text-slate-500">Chargement de vos paramètres d&apos;entreprise...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-5xl mx-auto">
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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Building2 className="w-7 h-7 text-emerald-600" />
          Paramètres & Conformité BTP
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configurez les coordonnées de votre société, vos garanties décennales et l&apos;accès expert-comptable.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 🏢 1. Identité de l'Entreprise */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600" />
            Identité Juridique de la Société
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Nom Commercial / Raison Sociale *
              </label>
              <input
                type="text"
                required
                value={organization.name}
                onChange={(e) => setOrganization({ ...organization, name: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Forme Juridique
              </label>
              <select
                value={organization.legal_form}
                onChange={(e) => setOrganization({ ...organization, legal_form: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              >
                <option value="auto_entrepreneur">Auto-entrepreneur / Micro</option>
                <option value="EURL">EURL</option>
                <option value="SARL">SARL</option>
                <option value="SASU">SASU</option>
                <option value="SAS">SAS</option>
                <option value="SCI">SCI</option>
                <option value="EI">Entreprise Individuelle (EI)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Numéro SIRET
              </label>
              <input
                type="text"
                placeholder="Ex: 843 123 456 00019"
                value={organization.siret}
                onChange={(e) => setOrganization({ ...organization, siret: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                N° TVA Intracommunautaire
              </label>
              <input
                type="text"
                placeholder="Ex: FR 12 843123456"
                value={organization.vat_number}
                onChange={(e) => setOrganization({ ...organization, vat_number: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Adresse du Siège Social
              </label>
              <input
                type="text"
                placeholder="Ex: 24 Avenue du Bâtiment, 75011 Paris"
                value={organization.address}
                onChange={(e) => setOrganization({ ...organization, address: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              />
            </div>
          </div>
        </div>

        {/* 🛡️ 2. Assurance Décennale (Obligation Légale BTP) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                Garantie Décennale & Responsabilité Civile Pro
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ces mentions sont automatiquement injectées sur tous vos devis et factures conformément à la loi.
              </p>
            </div>
            <span className="px-2.5 py-1 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold rounded-full">
              Obligatoire Art. L. 241-1
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Compagnie d&apos;Assurance
              </label>
              <input
                type="text"
                value={decennale.insurer}
                onChange={(e) => setDecennale({ ...decennale, insurer: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Numéro de Contrat / Police
              </label>
              <input
                type="text"
                value={decennale.policy_number}
                onChange={(e) => setDecennale({ ...decennale, policy_number: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Couverture Géographique
              </label>
              <input
                type="text"
                value={decennale.geographic_coverage}
                onChange={(e) => setDecennale({ ...decennale, geographic_coverage: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              />
            </div>
          </div>
        </div>

        {/* 💼 3. Expert-Comptable & Régime de TVA */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-purple-600" />
            Liaison Cabinet Comptable & Fiscalité
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Email de votre Expert-Comptable
              </label>
              <input
                type="email"
                placeholder="cabinet@comptabilite.fr"
                value={organization.accountant_email}
                onChange={(e) => setOrganization({ ...organization, accountant_email: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Régime d&apos;Imposition TVA
              </label>
              <select
                value={organization.vat_regime}
                onChange={(e) => setOrganization({ ...organization, vat_regime: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
              >
                <option value="reel_simplifie">Réel Simplifié (Acomptes semestriels + CA12)</option>
                <option value="reel_normal">Réel Normal (Déclarations mensuelles CA3)</option>
                <option value="franchise">Franchise en base de TVA (Art. 293 B du CGI)</option>
              </select>
            </div>
          </div>

          {/* Lien Portail Comptable Rapide */}
          {accountantPortalUrl && (
            <div className="p-4 bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 rounded-xl space-y-2">
              <span className="text-xs font-bold text-purple-800 dark:text-purple-300 block">
                🔗 Votre lien d&apos;accès direct pour le comptable :
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={accountantPortalUrl}
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-300"
                />
                <button
                  type="button"
                  onClick={copyAccountantLink}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                >
                  {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            </div>
          )}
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
            <span>Vos paramètres d&apos;entreprise ont été enregistrés avec succès !</span>
          </div>
        )}

        {/* Bouton de Sauvegarde */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Enregistrement...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Enregistrer les Paramètres</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
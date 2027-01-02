'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  ArrowLeft, 
  Printer, 
  Download, 
  Percent, 
  ShieldCheck, 
  Calculator, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Sparkles,
  Layers,
  FileCheck2
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface LotSituation {
  id: string;
  designation: string;
  montantDevisHt: number;
  avancementPrecedent: number; // en %
  avancementActuel: number;    // en %
  tauxTva: number;
}

export default function FactureSituationPage() {
  // Métadonnées de la situation
  const [numeroSituation, setNumeroSituation] = useState(2);
  const [chantierNom, setChantierNom] = useState('Rénovation Maison Individuelle - Lot Électricité & Plomberie');
  const [clientNom, setClientNom] = useState('M. et Mme Alexandre Martin');
  const [clientAdresse, setClientAdresse] = useState('14 Avenue des Tilleuls, 69006 Lyon');
  const [dateSituation, setDateSituation] = useState(new Date().toISOString().split('T')[0]);
  const [devisReference, setDevisReference] = useState('DEV-2025-042');
  
  // Options légales BTP
  const [appliquerRetenueGarantie, setAppliquerRetenueGarantie] = useState(true); // 5% légale
  const [tauxRetenue, setTauxRetenue] = useState(5);

  // Lignes de lots
  const [lots, setLots] = useState<LotSituation[]>([
    {
      id: '1',
      designation: 'Lot 1 - Démolition, dépose réseau existant et évacuation gravats',
      montantDevisHt: 3500,
      avancementPrecedent: 100,
      avancementActuel: 100,
      tauxTva: 10,
    },
    {
      id: '2',
      designation: 'Lot 2 - Réfection réseau plomberie sanitaire, pose ballon thermo & nourrices',
      montantDevisHt: 8200,
      avancementPrecedent: 40,
      avancementActuel: 80,
      tauxTva: 10,
    },
    {
      id: '3',
      designation: 'Lot 3 - Remplacement tableau électrique et tirage de lignes conformes NFC 15-100',
      montantDevisHt: 6400,
      avancementPrecedent: 20,
      avancementActuel: 65,
      tauxTva: 10,
    },
    {
      id: '4',
      designation: 'Lot 4 - Pose appareillage haut de gamme et raccordement cuisine',
      montantDevisHt: 2800,
      avancementPrecedent: 0,
      avancementActuel: 15,
      tauxTva: 20,
    },
  ]);

  // Ajouter un nouveau lot
  const ajouterLot = () => {
    setLots([
      ...lots,
      {
        id: Date.now().toString(),
        designation: 'Nouveau lot de travaux',
        montantDevisHt: 1000,
        avancementPrecedent: 0,
        avancementActuel: 50,
        tauxTva: 10,
      },
    ]);
  };

  const supprimerLot = (id: string) => {
    setLots(lots.filter(l => l.id !== id));
  };

  const updateLot = (id: string, field: keyof LotSituation, value: any) => {
    setLots(lots.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  // ========================================================
  // CALCULS COMPTABLES BTP DE LA SITUATION
  // ========================================================
  const totalMarcheDevisHt = lots.reduce((acc, l) => acc + l.montantDevisHt, 0);

  // Montant cumulé réalisé jusqu'à cette situation
  const totalCumuleRealiseHt = lots.reduce((acc, l) => {
    return acc + (l.montantDevisHt * (l.avancementActuel / 100));
  }, 0);

  // Montant déjà facturé lors des situations antérieures
  const totalDejaFactureHt = lots.reduce((acc, l) => {
    return acc + (l.montantDevisHt * (l.avancementPrecedent / 100));
  }, 0);

  // Montant net HT de la situation du mois
  const montantNetSituationHt = Math.max(0, totalCumuleRealiseHt - totalDejaFactureHt);

  // Retenue de garantie (5% sur le net du mois si activée)
  const montantRetenueGarantie = appliquerRetenueGarantie 
    ? (montantNetSituationHt * (tauxRetenue / 100)) 
    : 0;

  const montantBaseApresRetenueHt = montantNetSituationHt - montantRetenueGarantie;

  // Calcul TVA moyen / pondéré
  const montantTva = lots.reduce((acc, l) => {
    const lotPartMoisHt = (l.montantDevisHt * (l.avancementActuel - l.avancementPrecedent)) / 100;
    if (lotPartMoisHt <= 0) return acc;
    return acc + (lotPartMoisHt * (l.tauxTva / 100));
  }, 0);

  const montantTotalTtc = montantBaseApresRetenueHt + montantTva;
  const avancementGlobalPourcentage = totalMarcheDevisHt > 0 
    ? Math.round((totalCumuleRealiseHt / totalMarcheDevisHt) * 100) 
    : 0;

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link 
            href="/factures" 
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Avancement de Travaux BTP
              </span>
              <span className="text-xs text-slate-400">Norme AFNOR NF P 03-001</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Facture de Situation N°{numeroSituation}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Printer className="w-4 h-4" />
            Imprimer / PDF
          </button>
          <button 
            type="button"
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]"
          >
            <FileCheck2 className="w-4 h-4" />
            Enregistrer la Situation
          </button>
        </div>
      </div>

      {/* Résumé de l'Avancement Global du Chantier */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Progression Globale du Marché</span>
            <div className="text-3xl font-black text-white mt-1 flex items-baseline gap-2">
              <span>{avancementGlobalPourcentage}%</span>
              <span className="text-xs font-normal text-slate-400">
                ({totalCumuleRealiseHt.toLocaleString('fr-FR')} € HT réalisés sur {totalMarcheDevisHt.toLocaleString('fr-FR')} € HT devisés)
              </span>
            </div>
          </div>

          <div className="flex gap-4 sm:gap-8">
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Déjà facturé antérieur</span>
              <span className="text-base font-bold text-slate-300">
                {totalDejaFactureHt.toLocaleString('fr-FR')} € HT
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-amber-400 font-bold block">À payer sur Situation N°{numeroSituation}</span>
              <span className="text-xl font-black text-amber-400">
                {montantTotalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € TTC
              </span>
            </div>
          </div>
        </div>

        {/* Barre de jauge de progression */}
        <div className="w-full bg-slate-950 h-3 rounded-full mt-6 overflow-hidden p-0.5 border border-slate-800">
          <div 
            className="bg-gradient-to-r from-amber-500 to-amber-300 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, avancementGlobalPourcentage)}%` }}
          />
        </div>
      </div>

      {/* Formulaire Général de la Situation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-900/60 p-6 rounded-3xl border border-slate-800">
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Chantier rattaché</label>
          <input
            type="text"
            value={chantierNom}
            onChange={(e) => setChantierNom(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Client / Maître d'ouvrage</label>
          <input
            type="text"
            value={clientNom}
            onChange={(e) => setClientNom(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Devis de référence BTP</label>
          <input
            type="text"
            value={devisReference}
            onChange={(e) => setDevisReference(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* ======================================================== */}
      {/* TABLEAU DE DÉCOMPTE D'AVANCEMENT PAR LOT                 */}
      {/* ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Décomposition des Lots & Pourcentages d'Avancement</h2>
          </div>
          <button
            type="button"
            onClick={ajouterLot}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-400 px-3 py-1.5 rounded-lg transition-colors border border-slate-700"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter un Lot
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Désignation du Lot / Ouvrage</th>
                <th className="py-3 px-4 text-right">Devis Total HT</th>
                <th className="py-3 px-4 text-center">Avanc. Préc. (%)</th>
                <th className="py-3 px-4 text-center">Avanc. Actuel (%)</th>
                <th className="py-3 px-4 text-right">Cumul Réalisé HT</th>
                <th className="py-3 px-4 text-right">Net du Mois HT</th>
                <th className="py-3 px-4 text-center">TVA</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {lots.map((lot) => {
                const cumulLotHt = lot.montantDevisHt * (lot.avancementActuel / 100);
                const moisLotHt = Math.max(0, cumulLotHt - (lot.montantDevisHt * (lot.avancementPrecedent / 100)));

                return (
                  <tr key={lot.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 min-w-[280px]">
                      <input
                        type="text"
                        value={lot.designation}
                        onChange={(e) => updateLot(lot.id, 'designation', e.target.value)}
                        className="w-full bg-transparent border-0 text-white font-semibold text-sm focus:ring-0 p-0"
                      />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <input
                        type="number"
                        value={lot.montantDevisHt}
                        onChange={(e) => updateLot(lot.id, 'montantDevisHt', parseFloat(e.target.value) || 0)}
                        className="w-24 text-right bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white"
                      />
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={lot.avancementPrecedent}
                        onChange={(e) => updateLot(lot.id, 'avancementPrecedent', parseFloat(e.target.value) || 0)}
                        className="w-16 text-center bg-slate-950/60 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-400"
                      />
                      <span className="text-xs text-slate-500 ml-1">%</span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={lot.avancementActuel}
                        onChange={(e) => updateLot(lot.id, 'avancementActuel', parseFloat(e.target.value) || 0)}
                        className="w-16 text-center bg-amber-500/10 border border-amber-500/30 font-bold rounded-lg px-2 py-1 text-xs text-amber-400"
                      />
                      <span className="text-xs text-amber-400 ml-1">%</span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-semibold text-slate-300">
                      {cumulLotHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-amber-400">
                      {moisLotHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <select
                        value={lot.tauxTva}
                        onChange={(e) => updateLot(lot.id, 'tauxTva', parseFloat(e.target.value))}
                        className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-2 py-1 text-white"
                      >
                        <option value="10">10%</option>
                        <option value="20">20%</option>
                        <option value="5.5">5.5%</option>
                        <option value="0">0%</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => supprimerLot(lot.id)}
                        className="text-slate-500 hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TOTAUX & RETENUE DE GARANTIE LÉGALE 5%                    */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Paramètres Retenue de Garantie (Loi 1971) */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Retenue de Garantie Légale (Loi 1971)</h3>
              <p className="text-xs text-slate-400">Consignation légale de 5% libérée 1 an après la réception de chantier.</p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-800">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={appliquerRetenueGarantie}
                onChange={(e) => setAppliquerRetenueGarantie(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-950 border-slate-700"
              />
              <span>Déduire la retenue de garantie sur cette situation</span>
            </label>

            {appliquerRetenueGarantie && (
              <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                -5% (-{montantRetenueGarantie.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €)
              </span>
            )}
          </div>

          <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
            <span className="text-slate-200 font-semibold block">Mention légale insérée automatiquement :</span>
            <p className="italic">
              "Retenue de garantie de 5% appliquée conformément à la loi n° 71-584 du 16 juillet 1971 relative aux marchés de travaux privés."
            </p>
          </div>
        </div>

        {/* Récapitulatif Final des Montants */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-3">
          <div className="flex justify-between text-sm text-slate-400">
            <span>Montant des travaux du mois (Brut HT) :</span>
            <span className="font-semibold text-white">{montantNetSituationHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
          </div>

          {appliquerRetenueGarantie && (
            <div className="flex justify-between text-sm text-amber-400">
              <span>Retenue de garantie (5%) :</span>
              <span>- {montantRetenueGarantie.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
            </div>
          )}

          <div className="flex justify-between text-sm text-slate-300 pt-2 border-t border-slate-800 font-medium">
            <span>Montant Net Exigible HT :</span>
            <span>{montantBaseApresRetenueHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
          </div>

          <div className="flex justify-between text-sm text-slate-400">
            <span>TVA calculée sur l'avancement :</span>
            <span className="text-white">{montantTva.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
          </div>

          <div className="pt-4 border-t-2 border-slate-800 flex justify-between items-baseline">
            <span className="text-base font-bold text-white">NET À PAYER TTC :</span>
            <div className="text-right">
              <span className="text-3xl font-black text-amber-400">
                {montantTotalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
              </span>
              <span className="text-xs text-slate-400 block">TTC (Situation N°{numeroSituation})</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
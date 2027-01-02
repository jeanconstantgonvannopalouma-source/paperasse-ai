'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Camera, 
  TrendingUp, 
  FileText, 
  ShieldCheck, 
  Clock, 
  Euro, 
  CheckCircle2, 
  ArrowRight, 
  Smartphone, 
  Building2, 
  Receipt, 
  Sparkles, 
  Users, 
  Calculator,
  ChevronRight,
  Flame,
  Star,
  Download,
  AlertTriangle
} from 'lucide-react';

export default function LandingPage() {
  // Simulateur interactif
  const [nbChantiers, setNbChantiers] = useState(4);
  const [depensesMateriaux, setDepensesMateriaux] = useState(8000);

  // Calculs du simulateur
  const tvaRecupereeEstimee = Math.round(depensesMateriaux * 0.045); // ~4.5% de tickets généralement égarés
  const heuresGagnees = Math.round(nbChantiers * 3.5); // ~3.5h de saisie manuelle sauvées par chantier

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-amber-500 selection:text-slate-950">
      
      {/* ======================================================== */}
      {/* 1. BARRE DE NAVIGATION                                    */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">Paperasse<span className="text-amber-400">.ai</span></span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                BTP & Artisans
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#fonctionnalites" className="hover:text-amber-400 transition-colors">Fonctionnalités</a>
            <a href="#simulateur" className="hover:text-amber-400 transition-colors">Calculateur ROI</a>
            <a href="#comptable" className="hover:text-amber-400 transition-colors">Expert-Comptable</a>
            <a href="#tarifs" className="hover:text-amber-400 transition-colors">Tarifs</a>
            <a href="#temoignages" className="hover:text-amber-400 transition-colors">Avis Artisans</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link 
              href="/login" 
              className="text-sm font-semibold text-slate-300 hover:text-white px-4 py-2 transition-colors"
            >
              Connexion
            </Link>
            <Link 
              href="/login" 
              className="inline-flex items-center gap-2 text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 sm:px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]"
            >
              Essai 14j Gratuit
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. HERO SECTION                                          */}
      {/* ======================================================== */}
      <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-32 overflow-hidden">
        {/* Glow de fond */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amber-500/15 blur-[140px] pointer-events-none rounded-full" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs sm:text-sm font-semibold mb-8 backdrop-blur-sm animate-pulse">
            <Sparkles className="w-4 h-4" />
            <span>Fini la boîte à chaussures et les tickets de caisse effacés</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-5xl mx-auto leading-[1.1]">
            Ne perdez plus <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">1€ de TVA</span> sur vos tickets. Maîtrisez vos marges de chantier.
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
            L'application mobile conçue pour le BTP : prenez en photo vos factures Point.P, Cedeo ou Leroy Merlin en 2 secondes. L'IA extrait la TVA, calcule votre marge réelle par chantier et transmet le FEC normé à votre comptable.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
            <Link 
              href="/login" 
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base px-8 py-4 rounded-xl shadow-xl shadow-amber-500/25 transition-all hover:scale-105"
            >
              <Smartphone className="w-5 h-5" />
              Tester Gratuitement (Sans CB)
            </Link>
            <a 
              href="#simulateur" 
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-base px-6 py-4 rounded-xl transition-all"
            >
              <Calculator className="w-5 h-5 text-amber-400" />
              Calculer mes gains
            </a>
          </div>

          {/* Badges de réassurance */}
          <div className="mt-12 pt-8 border-t border-slate-800/80 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold text-slate-400">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Conforme DGFIP (Export FEC)</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Autoliquidation & Décennale</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Multi-Taux TVA (20%, 10%, 5.5%)</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Espace Expert-Comptable Inclus</span>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. SIMULATEUR INTERACTIF DE RENTABILITÉ                  */}
      {/* ======================================================== */}
      <section id="simulateur" className="py-20 bg-slate-900/60 border-y border-slate-800 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Combien perdez-vous chaque mois en <span className="text-amber-400">tickets oubliés</span> ?
            </h2>
            <p className="mt-4 text-slate-300">
              En moyenne, un artisan du BTP égare entre 4% et 8% de ses factures de matériaux et passe 4 soirées par mois à trier ses papiers.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-slate-950 p-8 sm:p-12 rounded-3xl border border-slate-800 shadow-2xl">
            
            {/* Sliders de réglage */}
            <div className="lg:col-span-7 space-y-8">
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-400" />
                    Chantiers menés en parallèle par mois :
                  </label>
                  <span className="text-xl font-extrabold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                    {nbChantiers} chantiers
                  </span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="15" 
                  step="1"
                  value={nbChantiers}
                  onChange={(e) => setNbChantiers(parseInt(e.target.value))}
                  className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>1 artisan solo</span>
                  <span>8 moyenne PME</span>
                  <span>15+ équipe</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-amber-400" />
                    Achats de matériaux & consommables / mois :
                  </label>
                  <span className="text-xl font-extrabold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                    {depensesMateriaux.toLocaleString('fr-FR')} € HT
                  </span>
                </div>
                <input 
                  type="range" 
                  min="1000" 
                  max="40000" 
                  step="500"
                  value={depensesMateriaux}
                  onChange={(e) => setDepensesMateriaux(parseInt(e.target.value))}
                  className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>1 000 €</span>
                  <span>20 000 €</span>
                  <span>40 000 €+</span>
                </div>
              </div>
            </div>

            {/* Carte de Résultat */}
            <div className="lg:col-span-5 bg-gradient-to-br from-amber-500/20 via-slate-900 to-slate-900 border border-amber-500/30 p-8 rounded-2xl text-center space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Vos économies directes avec Paperasse AI</span>
              
              <div className="space-y-4">
                <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400 block mb-1">TVA récupérée sur tickets sauvés</span>
                  <div className="text-3xl font-black text-emerald-400">
                    +{tvaRecupereeEstimee.toLocaleString('fr-FR')} € <span className="text-sm font-medium text-slate-400">/ mois</span>
                  </div>
                </div>

                <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400 block mb-1">Temps de saisie administrative gagné</span>
                  <div className="text-3xl font-black text-amber-400">
                    +{heuresGagnees} heures <span className="text-sm font-medium text-slate-400">/ mois</span>
                  </div>
                </div>
              </div>

              <Link 
                href="/login"
                className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-amber-500/20"
              >
                Récupérer mon argent maintenant
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. LES 4 PILIERS DU LOGICIEL BTP                         */}
      {/* ======================================================== */}
      <section id="fonctionnalites" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-amber-400 text-sm font-bold uppercase tracking-widest">Fonctionnalités Clés</span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white mt-2">
            Taillé pour la camionnette, pas pour un bureau poussiéreux
          </h2>
          <p className="mt-4 text-slate-400">
            Tout est pensé pour être validé d'un pouce entre deux passes d'enduit ou au volant chez le fournisseur.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Feature 1 */}
          <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-2xl relative group hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Scan IA Instantané</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Photographiez vos tickets (Point.P, Rexel, Leroy Merlin, essence, péage). L'IA extrait le montant HT, TTC, SIRET et ventile les taux de TVA.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-2xl relative group hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Marge Chantier en Direct</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Rattachez chaque achat à son chantier. La jauge de budget s'ajuste en temps réel pour savoir immédiatement si vous gagnez de l'argent.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-2xl relative group hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Devis & Factures Décennale</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Générez des devis aux normes avec TVA 10%, 5.5% rénovation énergétique, autoliquidation sous-traitance et vos mentions d'assurance décennale.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-2xl relative group hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Portail Expert-Comptable</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Donnez un lien d'accès en lecture seule à votre comptable. Il télécharge le fichier FEC DGFIP et les justificatifs classés sans vous déranger.
            </p>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. TABLEAU COMPARATIF : BOÎTE À CHAUSSURES VS PAPERASSE  */}
      {/* ======================================================== */}
      <section className="py-20 bg-slate-900/40 border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-white">Pourquoi les artisans abandonnent Excel et le papier</h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
            <div className="grid grid-cols-12 bg-slate-900 p-4 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <div className="col-span-6">Situation de terrain</div>
              <div className="col-span-3 text-center text-red-400">À l'ancienne</div>
              <div className="col-span-3 text-center text-amber-400">Avec Paperasse AI</div>
            </div>

            <div className="divide-y divide-slate-800 text-sm">
              <div className="grid grid-cols-12 p-4 items-center">
                <div className="col-span-6 font-medium text-slate-200">Ticket thermique Point.P ou essence</div>
                <div className="col-span-3 text-center text-red-400 text-xs">S'efface dans la boîte à gants</div>
                <div className="col-span-3 text-center text-emerald-400 font-bold text-xs">Photo en 2s, archivé 10 ans</div>
              </div>

              <div className="grid grid-cols-12 p-4 items-center">
                <div className="col-span-6 font-medium text-slate-200">Calcul de la marge réelle par chantier</div>
                <div className="col-span-3 text-center text-red-400 text-xs">Au pifomètre à la fin du mois</div>
                <div className="col-span-3 text-center text-emerald-400 font-bold text-xs">Jauge de budget en direct</div>
              </div>

              <div className="grid grid-cols-12 p-4 items-center">
                <div className="col-span-6 font-medium text-slate-200">Transmission à l'expert-comptable</div>
                <div className="col-span-3 text-center text-red-400 text-xs">Soirée stress du dimanche</div>
                <div className="col-span-3 text-center text-emerald-400 font-bold text-xs">Export FEC 1-clic automatisé</div>
              </div>

              <div className="grid grid-cols-12 p-4 items-center">
                <div className="col-span-6 font-medium text-slate-200">Facture sous-traitance autoliquidée</div>
                <div className="col-span-3 text-center text-red-400 text-xs">Risque de redressement fiscal</div>
                <div className="col-span-3 text-center text-emerald-400 font-bold text-xs">Mention Art. 283-2 nonies auto</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. AVIS & TÉMOIGNAGES                                    */}
      {/* ======================================================== */}
      <section id="temoignages" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-amber-400 text-sm font-bold uppercase tracking-widest">Témoignages</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
            Adopté par plus de 450 artisans en France
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex gap-1 text-amber-400 mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400" />)}
              </div>
              <p className="text-slate-300 text-sm italic leading-relaxed">
                "Avant, je perdais au moins 300€ de TVA par mois parce que les tickets de Brico Dépôt devenaient illisibles dans ma boîte à gants. Maintenant je prends la photo direct sur le parking du fournisseur !"
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800">
              <span className="font-bold text-white text-sm block">Sébastien V.</span>
              <span className="text-xs text-slate-400">Électricien (EURL) - Lyon (69)</span>
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex gap-1 text-amber-400 mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400" />)}
              </div>
              <p className="text-slate-300 text-sm italic leading-relaxed">
                "Mon comptable était fou de rage à chaque fin de trimestre. Depuis qu'il a son accès Paperasse AI, il récupère son fichier FEC tout propre et ne m'appelle plus le week-end."
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800">
              <span className="font-bold text-white text-sm block">Marc D.</span>
              <span className="text-xs text-slate-400">Maçonnerie Générale - Bordeaux (33)</span>
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex gap-1 text-amber-400 mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400" />)}
              </div>
              <p className="text-slate-300 text-sm italic leading-relaxed">
                "Le suivi de rentabilité par chantier m'a sauvé. Sur une rénovation complète, j'ai vu au bout de 2 semaines que les matériaux explosaient le devis. J'ai pu recadrer avant la fin."
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800">
              <span className="font-bold text-white text-sm block">Julien B.</span>
              <span className="text-xs text-slate-400">Plomberie & Chauffage - Nantes (44)</span>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. SECTION TARIFS                                         */}
      {/* ======================================================== */}
      <section id="tarifs" className="py-24 bg-slate-900/60 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-amber-400 text-sm font-bold uppercase tracking-widest">Tarifs Clairs</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white mt-2">
              Rentabilisé dès le premier ticket scanné
            </h2>
            <p className="mt-4 text-slate-400">Sans engagement, résiliable en 1 clic. 14 jours d'essai sans carte bancaire.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8 items-stretch">
            
            {/* Plan Solo */}
            <div className="bg-slate-950 p-8 sm:p-10 rounded-3xl border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-2xl font-bold text-white">Artisan Solo</h3>
                  <span className="text-xs font-semibold bg-slate-800 text-slate-300 px-3 py-1 rounded-full">Auto-entrepreneur / EURL</span>
                </div>
                <p className="text-sm text-slate-400 mb-6">Idéal pour l'artisan indépendant qui veut en finir avec la paperasse du soir.</p>
                <div className="flex items-baseline gap-2 mb-8">
                  <span className="text-4xl sm:text-5xl font-extrabold text-white">29€</span>
                  <span className="text-slate-400 text-sm">HT / mois</span>
                </div>
                <ul className="space-y-4 text-sm text-slate-300">
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Scan IA de tickets illimité</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Suivi de rentabilité par chantier</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Devis & Factures (Décennale + Autoliquidation)</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Rapprochement bancaire anti-tickets perdus</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Export FEC & Espace Expert-Comptable</li>
                </ul>
              </div>

              <Link 
                href="/login"
                className="mt-8 w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold py-3.5 rounded-xl transition-all"
              >
                Démarrer l'essai 14j
              </Link>
            </div>

            {/* Plan Équipe */}
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 p-8 sm:p-10 rounded-3xl border-2 border-amber-500 relative flex flex-col justify-between shadow-2xl shadow-amber-500/10">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 font-black text-xs uppercase px-4 py-1 rounded-full shadow-lg">
                Recommandé PME BTP
              </div>

              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-2xl font-bold text-white">Équipe & PME</h3>
                  <span className="text-xs font-semibold bg-amber-500/20 text-amber-400 px-3 py-1 rounded-full">SARL / SAS / SCI</span>
                </div>
                <p className="text-sm text-slate-400 mb-6">Pour les entreprises avec salariés, sous-traitants et parc de camionnettes.</p>
                <div className="flex items-baseline gap-2 mb-8">
                  <span className="text-4xl sm:text-5xl font-extrabold text-white">59€</span>
                  <span className="text-slate-400 text-sm">HT / mois</span>
                </div>
                <ul className="space-y-4 text-sm text-slate-300">
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> <strong>Tout le plan Solo inclus</strong></li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Jusqu'à 5 accès ouvriers / chefs de chantier</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Gestion avancée des sous-traitants</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Historique et stockage cloud illimité</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Support téléphonique prioritaire 6j/7</li>
                </ul>
              </div>

              <Link 
                href="/login"
                className="mt-8 w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 rounded-xl transition-all shadow-lg shadow-amber-500/20"
              >
                Tester avec mon équipe
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. FOOTER                                                */}
      {/* ======================================================== */}
      <footer className="border-t border-slate-800 bg-slate-950 py-12 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black">
              <Flame className="w-5 h-5" />
            </div>
            <span className="text-base font-bold text-white">Paperasse.ai</span>
            <span>— Le logiciel de gestion de chantier 100% français</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-white transition-colors">Espace Client</Link>
            <Link href="/login" className="hover:text-white transition-colors">Accès Comptable</Link>
            <span>Conforme RGPD & DGFIP</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
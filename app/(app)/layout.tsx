'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Building2, 
  Camera, 
  FileText, 
  Landmark, 
  Receipt, 
  Users, 
  Download, 
  Settings, 
  LogOut,
  Flame,
  Plus
} from 'lucide-react';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    { label: 'Cockpit', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Chantiers', href: '/chantiers', icon: Building2 },
    { label: 'Scanner Facture', href: '/documents/upload', icon: Camera },
    { label: 'Documents', href: '/documents', icon: Receipt },
    { label: 'Devis & Factures', href: '/factures', icon: FileText },
    { label: 'Clients BTP', href: '/clients', icon: Users },
    { label: 'Banque & Rapprochement', href: '/banque', icon: Landmark },
    { label: 'Export Expert-Comptable', href: '/exports', icon: Download },
    { label: 'Paramètres & Décennale', href: '/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row pb-20 md:pb-0">
      
      {/* ======================================================== */}
      {/* 1. SIDEBAR DESKTOP                                       */}
      {/* ======================================================== */}
      <aside className="hidden md:flex w-72 flex-col justify-between border-r border-slate-800/80 bg-slate-900/40 p-6 shrink-0">
        <div className="space-y-8">
          
          {/* Logo BTP */}
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">Paperasse<span className="text-amber-400">.ai</span></span>
              <span className="block text-[11px] font-semibold text-amber-400/80 uppercase tracking-wider">Espace Artisan BTP</span>
            </div>
          </Link>

          {/* Bouton Action Rapide Chantier */}
          <Link
            href="/documents/upload"
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold px-4 py-3 rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]"
          >
            <Camera className="w-5 h-5" />
            <span>Scanner un ticket</span>
          </Link>

          {/* Navigation Principale */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Profil / Déconnexion Bas de Sidebar */}
        <div className="pt-6 border-t border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-amber-400 shrink-0">
              BT
            </div>
            <div className="truncate">
              <span className="text-xs font-bold text-white block truncate">BTP Rénovation SARL</span>
              <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Compte Actif
              </span>
            </div>
          </div>
          <Link
            href="/login"
            title="Se déconnecter"
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. ZONE DE CONTENU PRINCIPALE                            */}
      {/* ======================================================== */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>

      {/* ======================================================== */}
      {/* 3. BARRE DE NAVIGATION MOBILE INFÉRIEURE (BOTTOM BAR)     */}
      {/* ======================================================== */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-2 py-2 flex items-center justify-around">
        
        <Link 
          href="/dashboard" 
          className={`flex flex-col items-center gap-1 p-2 text-[10px] font-bold ${
            pathname === '/dashboard' ? 'text-amber-400' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Cockpit</span>
        </Link>

        <Link 
          href="/chantiers" 
          className={`flex flex-col items-center gap-1 p-2 text-[10px] font-bold ${
            pathname?.startsWith('/chantiers') ? 'text-amber-400' : 'text-slate-400'
          }`}
        >
          <Building2 className="w-5 h-5" />
          <span>Chantiers</span>
        </Link>

        {/* GROS BOUTON CENTRAL CAMERA DE TERRAIN */}
        <Link 
          href="/documents/upload" 
          className="flex flex-col items-center justify-center -mt-6"
        >
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/30 border-4 border-slate-950 active:scale-95 transition-transform">
            <Camera className="w-7 h-7" />
          </div>
          <span className="text-[10px] font-extrabold text-amber-400 mt-1">Scan Photo</span>
        </Link>

        <Link 
          href="/factures" 
          className={`flex flex-col items-center gap-1 p-2 text-[10px] font-bold ${
            pathname?.startsWith('/factures') ? 'text-amber-400' : 'text-slate-400'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span>Factures</span>
        </Link>

        <Link 
          href="/settings" 
          className={`flex flex-col items-center gap-1 p-2 text-[10px] font-bold ${
            pathname === '/settings' ? 'text-amber-400' : 'text-slate-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span>Menu</span>
        </Link>

      </div>

    </div>
  );
}
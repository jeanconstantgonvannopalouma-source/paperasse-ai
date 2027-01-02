import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Paperasse AI - BTP & Gestion de Chantier',
    short_name: 'Paperasse AI',
    description: 'Scan IA de tickets de matériaux, marge de chantier en direct et facturation décennale BTP',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#020617',
    theme_color: '#f59e0b',
    icons: [
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    shortcuts: [
      {
        name: '📷 Scanner un ticket',
        url: '/documents/upload',
        description: 'Photo instantanée d’une facture de matériaux',
      },
      {
        name: '🏗️ Mes Chantiers',
        url: '/chantiers',
        description: 'Suivi de la rentabilité',
      },
      {
        name: '📄 Nouveau Devis / Facture',
        url: '/factures/nouvelle',
        description: 'Créer un devis BTP',
      },
    ],
  };
}
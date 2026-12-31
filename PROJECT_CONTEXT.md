# 📋 PROJECT_CONTEXT.md - Paperasse-AI

Généré le : 2026-12-31

---

## 1. 🎯 Objectif et Produit

### 1.1 But du projet
**Paperasse-AI** est une application SaaS complète destinée aux artisans du BTP (auto-entrepreneurs, EURL, SARL, SCI, etc.) et aux experts-comptables. L'objectif est de numériser et d'automatiser la gestion administrative, financière et technique des chantiers et des entreprises du bâtiment.

L'application permet de :
- Gérer les clients, chantiers, transactions et documents
- Extraire automatiquement les données des factures et reçus via IA (Gemini/OpenAI)
- Suivre la rentabilité par chantier et par catégorie
- Générer des exports comptables (FEC, CSV, PDF)
- Traiter les paiements Stripe et les webhooks
- Authentification sécurisée multi-tenant (chaque entreprise isole ses données)

### 1.2 Fonctionnalités principales implémentées

| Catégorie | Fonctionnalités |
|-----------|----------------|
| **Authentification & Onboarding** | Connexion/Sinsup via Supabase (email/mot de passe), onboarding complet (business name, type, SIRET, TVA), gestion des profils utilisateur (owner/admin/member) |
| **Gestion des Clients** | CRUD clients, détection automatique de nouveaux clients depuis les transactions et chantiers, assimilation en BDD |
| **Chantiers** | CRUD chantiers avec nom, client, adresse, statut (active/completed/paused), budget, dates |
| **Transactions** | Enregistrements des incomes/expenses, tier_party_name, catégories, chantiers associés, paiement_method (cb/virement/cheque) |
| **Documents & IA** | Upload factures/tickets/reçus, extraction de données via IA Gemini, optimisation d'image (sharp), notation de confiance, besoin_revue |
| **Facturation** | Création d'invoices linked to chantier, export CSV/PDF/FEC |
| **Paiements** | Intégration Stripe (payments, webhooks, checkout sessions, portals) |
| **Rapports & Statistiques** | Tableau de bord avec statistiques par période, graphiques de recettes/dépenses |
| **Export** | Export comptable FEC, CSV, PDF selon config |

### 1.3 Fonctionnalités en cours / À venir
- Tableau de bord avancé avec graphiques de rentabilité
- Intégration multi-devise (EUR/USD)
- API publique pour intégrations tierces
- Module de facturation récurrent (abonnements Stripe)
- Interface expert-comptable portail
- Fonctionnalités de collaboration à plusieurs utilisateurs par organisation

---

## 2. 🛠 Stack Technique

### 2.1 Framework & Versions
- **Next.js**: 16.2.10 (App Router, React 19)
- **React**: 19.2.4
- **React DOM**: 19.2.4
- **TypeScript**: 5.x
- **Node.js**: 18.x+ (vérifier compatibilité engines)

### 2.2 Style & UI
- **Tailwind CSS**: 4.x (version récente, configuration next/core)
- **Shadcn UI**: Composants accessibles (button, card, input, select, alert, etc.)
- **Class Variance Authority (cva)**: Pour les variantes de composants
- **Clsx**: Pour les classes conditionnelles

### 2.3 Base de données & Backend
- **Supabase**: Plateforme complète
  - **Auth**: Email/mot de passe, gestion des sessions JWT
  - **Database**: Postgres avec RLS (Row Level Security) obligatoire par organization_id
  - **Storage**: Pour les fichiers documents (factures, reçus)
  - **Server-Side**: `createServerClient` avec cookies de la requête
  - **Client Browser**: `createBrowserClient` pour les usages frontaux
- **RLS (Row Level Security)**: Politiques par `organization_id` dans le profil utilisateur

### 2.4 APIs & SDKs Tiers
- **OpenAI API**: Pour l'extraction de documents (fonction `extractDocumentFromBuffer`/`extractDocumentFromUrl`)
- **Stripe API**: Paiements, webhooks, checkout sessions, portals clients
- **Resend API**: Envoi d'emails transactionnels
- **date-fns**: Manipulation de dates formatage

### 2.5 Déploiement & DevOps
- **Vercel**: Plateforme d'hébergement cible (Next.js natif)
- **Vercel CLI**: Pour les déploiements (`vercel login`, `vercel --prod`)
- **Node.js**: Version non spécifiée mais compatible 18.x+

---

## 3. 📁 Structure du Projet

```
/paperasse-ai/                                          # Racine du projet
├── .env.example                                        # Modèle variables d'environnement
├── .gitignore                                          # Ignore .next, node_modules, .env*
├── .next/                                              # Build output (généré à la volée)
├── vercel.json                                         # Configuration Vercel (headers, redirects)
├── next.config.ts                                      # Config Next.js (turbopack/webpack)
├── package.json                                        # Dépendances npm
├── package-lock.json                                   # Lockfile exact
├── tsconfig.json                                       # TypeScript config (paths @/*)
├── next-env.d.ts                                       # Types Next.js (ne pas modifier)
├── PROJECT_CONTEXT.md                                  # Ce fichier (nouveau)
└── components/                                         # Composants UIシェードcn
│   ├── ui/                                             # Composants UI de base (button, card, input, etc.)
│   ├── auth/auth-guard.tsx                            # Guard d'authentification client
│   ├── dashboard/recent-documents.tsx                 # Composant de dashboard
│   ├── dashboard/stats-card.tsx                       # Composant stats
│   ├── layout/app-shell.tsx                           # Coque principale de l'app
│   ├── layout/sidebar.tsx                             # Menu latéral navigation
│   └── install-pwa-button.tsx                         # Bouton PWA
│
├── app/                                                # Routes Next.js App Router
│   ├── (auth)/                                         # Routes d'authentification (login, signup)
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (app)/                                          # Routes principales de l'app
│   │   ├── banque/page.tsx                           # Page banque/import
│   │   ├── clients/page.tsx                          # Liste des clients
│   │   ├── dashboard/page.tsx                        # Tableau de bord principal
│ │   │   ├── expert-comptable/[token]/page.tsx       # Portail expert-comptable
│ │   │   ├── settings/page.tsx                       # Paramètres utilisateur
│ │   │   ├── documents/                              # Gestion documents
│ │   │   │   └── upload/page.tsx
│ │   │   ├── factures/                               # Gestion factures
│ │   │   │   ├── nouvelle/page.tsx
│ │   │   │   └── [id]/page.tsx
│ │   │   ├── chantiers/                              # Gestion chantiers
│ │   │   │   ├── page.tsx
│ │   │   │   └── [id]/page.tsx
│ │   │   ├── exports/                                # Exportations (FEC, CSV, PDF)
│ │   │   │   └── page.tsx
│ │   │   ├── onboarding/page.tsx                     # Page onboarding
│ │   │   ├── pricing/page.tsx                        # Page tarification
│ │   │   ├── settings/page.tsx                       # Paramètres utilisateur
│ │   │   └── transactions/page.tsx                   # Liste des transactions
│ │   ├── layout.tsx                                    # Layout racine avec nav
│ │   ├── page.tsx                                    # Page d'accueil (/)
│ │   ├── pricing/page.tsx                            # Page tarification
│ │   └── onboarding/page.tsx                         # Onboarding post-connexion
│
├── app/(app)/banque/page.tsx                      ← Force dynamic (Supabase)
├── app/(app)/dashboard/page.tsx                   ← Force dynamic (Supabase)
├── app/(app)/settings/page.tsx                    ← Force dynamic (Supabase)
├── app/(auth)/login/page.tsx                      ← Force dynamic (Supabase)
├── app/(auth)/signup/page.tsx                     ← Force dynamic (Supabase)
│
├── lib/                                                # Logiques métiers & utilities
│   ├── supabase/                                       # Clients Supabase (SSR, browser, middleware)
│   │   ├── client.ts                                  # createBrowserClient
│   │   ├── clients.ts                                 # Ancien client
│   │   ├── middleware.ts                              # Session middleware (supabase auth guard)
│   │   └── server.ts                                  # createServerClient (utilisé par app router)
│   ├── security/                                       # Sécurité renforcée
│   │   ├── auth.ts                                    # getSecureOrgContext (zero-trust org isolation)
│ │   ├── headers.ts                                 # Security headers CSP, HSTS, etc.
│ │   └── rate-limiter.ts                            # Rate limiting tenant+IP
│   ├── validation/                                    # Schémas Zod + validateRequest + sanitize
│   │   └── schemas.ts                                 # login, signup, onboarding, document, user, webhook, export
│   ├── openai/extract-document.ts                   # Appel Gemini IA + parse JSON
│   └── utils.ts                                       # Utilitaires divers
│
├── lib/security/                                    # Ancien emplacement (à nettoyer)
│   ├── auth.ts                                      # Ancienne implémentation
│   └── rate-limiter.ts                               # Ancienne implémentation (with setInterval)
│
├── app/api/                                          # Routes API Next.js (handlers)
│   ├── auth/                                          # signup route
│   ├── accountant/                                    # portal/invite routes
│   ├── bank/                                          # import/match routes
│   ├── clients/                                       # CRUD clients (security org isolation)
│   ├── chantiers/                                     # CRUD chantiers (security org isolation)
│   ├── documents/                                     # upload/download/validate
│   ├── exports/                                       # csv/fec/pdf exports
│   ├── health/                                        # Health check
│   ├── invoices/                                      # Create invoices
│   ├── organization/                                  # Update organization
│   ├── transactions/                                # CRUD transactions (security org isolation)
│   ├── webhooks/                                      # Stripe webhooks
│   └── ... (plusieurs autres : create-checkout-session, create-portal-session, create-company, create-subscription, update-profile, email-send, exports-csv, exports-fec, validate, etc.)
│
├── components/                                        # Voir ci-dessus
├── lib/                                              # Voir ci-dessus
├── types/
│   └── database.ts                                   # Types TypeScript génériques (Organization, Profile, Chantier, Transaction, Document, Subscription)
│
├── middleware.ts                                    # Supabase auth middleware (redirection login si non authentifié)
├── vercel.json                                       # Configuration Vercel (headers de sécurité + redirects)
├── vercel-build.log                                  # Logs des derniers déploiements
└── eslint.config.mjs (ou .js)                       # Configuration ESLint
```

---

## 4. 🗄 Schéma de la Base de Données Supabase

### 4.1 Tables principales (via Supabase Dashboard SQL)

| Table | Colonnes clés | Commentaires |
|-------|--------------|------------|
| **organizations** | id, name, legal_form, siret, siren, vat_number, vat_regime, accountant_email, address, city, country, created_by, created_at, updated_at | Structure de chaque entreprise utilisatrice |
| **profiles** | id, organization_id (FK→organizations), email, full_name, role (owner/admin/member), created_at, updated_at | Lien 1-N vers organizations via organization_id. **C'est la clé d'isolation tenant** |
| **chantiers** | id, organization_id (FK), name, client_id (FK→clients?), status (active/paused/completed), budget, created_at, updated_at | Projets chantiers rattachés à une organisation |
| **clients** | id, organization_id (FK), name, email, phone, address, postal_code, siret, client_type ('particulier'|'entreprise'), notes | Gestion des clients de l'entreprise |
| **transactions** | id, organization_id (FK), date, description, amount_ht, amount_ttc, vat_amount, vat_rates (JSONB), transaction_type (income/expense/receipt/other), third_party_name, chantier_id, payment_method, status (valide/pending), created_at | Mouvements financiers liés à un chantier ou non |
| **documents** | id, organization_id (FK), user_id, file_url, file_name, file_type, status (uploaded/analyzing/analyzed/validated/error), document_type, extracted_data (JSONB), confidence_score, chantier_id, created_at | Fichiers uploadés + résultats IA |
| **subscriptions** | id, organization_id (FK), stripe_customer_id, stripe_subscription_id, plan (free/starter/pro/business), status (active/inactive/canceled/past_due), current_period_end, created_at | Intégration Stripe abonnements |
| **api_keys** ou **tokens** | (peut exister pour l'authentification tierce) | Non vu dans le diff récent |

### 4.2 Relations importantes

- **Organizations ← 1:N Profiles** → 1:N Transactions/Chantiers/Documents
- **Organizations ← 1:N Chantiers** → N:M Transactions (via chantier_id)
- **Organizations ← 1:N Transactions** 
- **Organizations ← 1:N Documents**
- **Profil.organization_id** est la **clé d'isolation** : chaque utilisateur appartient à exactement une organisation, et toutes les requêtes DB doivent filtrer par cet `organization_id`

### 4.2 Politiques RLS (Row Level Security) à configurer

Chaque table doit avoir des politiques RLS du type :
```sql
CREATE POLICY "Users can CRUD their own organization's data" 
ON table_name FOR ALL USING (organization_id = current_setting('app.organization_id'));
```
Ou via la fonctionnalité Supabase authentification où `organization_id` vient du profil de l'utilisateur connecté.

---

## 5. 🔐 Variables d'environnement requises

Toutes ces variables **doivent** être configurées sur le dashboard Vercel (ou dans `.env.local` en développement). **Ne jamais commiter les valeurs réelles dans Git.**

| Variable | Type | Obligatoire | Description |
|----------|------|-------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | string | ✅ | URL du projet Supabase (ex: `https://abcdefg.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | string | ✅ | Clé anonyme publique (depuis Supabase Dashboard > Settings > API) |
| `SUPABASE_SERVICE_ROLE_KEY` | string | ✅ | **Clé admin** - Nécessaire côté serveur pour contourner RLS. **Ne jamais exposer côté client** |
| `GEMINI_API_KEY` | string | ⚠️ | Clé Google AI pour l'extraction de documents (Gemini 1.5 Flash recommandé) |
| `OPENAI_API_KEY` | string | ⚠️ | Clé OpenAI (fallback si Gemini indisponible) |
| `STRIPE_SECRET_KEY` | string | ✅ | Clé secrète Stripe (commence par `sk_test_` en dev, `sk_live_` en prod) |
| `STRIPE_WEBHOOK_SECRET` | string | ✅ | Secret de validation des webhooks Stripe (ex: `whsec_...`) |
| `RESEND_API_KEY` | string | ⚠️ | Clé API Resend pour l'envoi d'emails transactionnels |
| `EMAIL_FROM` | string | ⚠️ | Adresse expéditeur par défaut (ex: `contact@papierasse-ai.fr`) |
| `NEXT_PUBLIC_APP_URL` | string | ⚠️ | URL de l'application en production (ex: `https://papierasse-ai.vercel.app`) |
| `NODE_ENV` | string | ✅ | Doit être `production` en déploiement (détecté automatiquement par Vercel) |
| `NEXT_PUBLIC_` préfixe | Toutes les variables commençant par ce préfixe sont accessibles côté client (`browser`) | |

> **Note importante** : Les variables sans le préfixe `NEXT_PUBLIC_` ne sont accessibles que côté serveur (Node.js). Le `SUPABASE_SERVICE_ROLE_KEY` en est un exemple classique.

---

## 6. 🚧 État Actuel & Points d'Attention

### 6.1 Ce qui fonctionne bien

- ✅ **Build production** : `npm run build` aboutit à 100 % (46 pages, 0 erreur TypeScript)
- ✅ **Sécurité cross-tenant** : Chaque route API vérifie rigoureusement `organization_id` avant toute lecture/écriture
- ✅ **Headers de sécurité** : CSP complet, HSTS 1an, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy, Permissions-Policy
- ✅ **Rate limiting** : 5 seuils (auth/8min, api/150min, heavy/30min, webhook/60min, create/50min) avec identification tenant+IP
- ✅ **Authentification** : Connexion Supabase fonctionnelle, détection automatique org depuis profil utilisateur
- ✅ **IA Document extraction** : Pipeline Gemini avec retry (5 modèles), optimisation image Sharp, parse JSON sécurisé
- ✅ **Gestion erreurs** : Messages d'erreur utilisateur-friendly, logs console structurés `[SECURITY ALERT]`, `[API XXX ERR]`
- ✅ **Déploiement Vercel** : Configuration `vercel.json` avec headers de sécurité + redirects corrigée
- ✅ **Rendering dynamique** : `export const dynamic = 'force-dynamic'` ajouté sur 5 pages Supabase-protected pour éviter les erreurs de génération statique

### 6.2 Bugs connus, dette technique et points bloquants

| Problème | Sévérité | Zone | Solution proposée |
|----------|----------|------|-------------------|
| **Ancien `rate-limiter.ts` avec `setInterval` module-level** | ⚠️ | `lib/security/rate-limiter.ts` | **Corrigé** : Supprimé, nettoyage manuel recommandé via cron job |
| **Ancien `vercel.json` avec `rewrites` + `permanent`** | ⚠️ | `vercel.json` | **Corrigé** : Transformé en `redirects` |
| **Erreur Turbopack backslash** | ⚠️ | `app/(auth)/signup/page.tsx` | **Corrigé** : `.replace(/\\/g, '')` sur `emailRedirectTo` |
| **Génération statique Supabase** | ⚠️ | 5 pages `app/(auth)/(app)` | **Corrigé** : `export const dynamic = 'force-dynamic'` ajouté |
| **Variables d'environnement manquantes** | ⚠️ | Vercel dashboard | **À faire** : Configurer les 14 vars sur dashboard Vercel |
| **Ancien fichier `next-env.d.ts`** | ℹ️ | Racine | Fichier généré par Next, ne pas modifier manuellement |
| **Fichiers en double dans `lib/security/`** | ℹ️ | `lib/security/auth.ts` vs `lib/security/auth.ts` (nouveau) | **À nettoyer** : L'ancien peut être supprimé après validation |
| **Chemin `@/*` dans tsconfig** | ℹ️ | `tsconfig.json` | Permet d'importer `@/lib/...` dans tout le projet |

### 6.3 Prochaines fonctionnalités prioritaires

1. **Tableau de bord avancé** : Graphiques de rentabilité par chantier, période, catégorie
2. **API publique** : Point de terminaison sécurisé pour intégrations externes (facturation, RH)
3. **Module d'abonnements récurrents** : Stripe Plans avancés, mises à niveau
4. **Interface expert-comptable complète** : Tableau de bord dédié, exports multiples
5. **Connecteur bancaire** : Import automatique transactions via API bancaire (optionnel)
6. **Application mobile PWA** : Amélioration du `install-pwa-button` et des notifications push

---

## 7. 📬 Contact & Support

Pour toute question sur ce contexte de projet, référencer le commit GitHub correspondant ou ouvrir une issue dans le dépôt GitHub.

**Dernière mise à jour** : 2026-12-31

---

*Ce fichier a été généré automatiquement dans le but de partager le contexte du projet avec un autre LLM ou développeur. Il reflète l'état actuel du codebase au moment de sa création.*
# 📦 Paperasse-AI - Checklist de déploiement Vercel

## 🛠️ Pré-requis

- [ ] Compte Vercel créé et connecté (`vercel login`)
- [ ] Dépôt GitHub lié au projet Vercel (optionnel mais recommandé)
- [ ] Variables d'environnement configurées sur le dashboard Vercel

## 🔐 Variables d'environnement obligatoires (sur dashboard Vercel ou .env.local)

| Variable | Description | Exemple |
| -------- | ----------- | ------- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase | `https://abcdefg.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé anonyme publique | `eyJhbGciOiJ...` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Clé admin** - NE jamais exposer côté client | `eyJhbGciOiJ...` |
| `GEMINI_API_KEY` | Clé Google AI pour l'extraction de documents | `AIza...` |
| `OPENAI_API_KEY` | Clé OpenAI (fallback) | `sk-...` |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Secret de verification des webhooks Stripe | `whsec_...` |
| `RESEND_API_KEY` | Clé API Resend pour les emails | `re_...` |
| `EMAIL_FROM` | Expéditeur par défaut des emails | `contact@papierasse-ai.fr` |
| `NEXT_PUBLIC_APP_URL` | URL publique de l'application | `https://papierasse-ai.vercel.app` |
| `NODE_ENV` | Doit être `production` en déploiement | `production` |

## 📁 Fichiers de configuration créés

- [x] `.env.example` - Modèle complet de toutes les variables requises
- [x] `.gitignore` - Ignore `.next`, `node_modules`, `.env.local`, etc.
- [x] `vercel.json` - Configuration de redirections, headers de sécurité et réécritures
- [x] `lib/security/headers.ts` - CSP complet, HSTS, X-Frame-Options, etc.
- [x] `lib/security/rate-limiter.ts` - Rate limiting avec isolation tenant + IP
- [x] `lib/security/auth.ts` - Contexte de sécurité Zero-Trust (pas de fallback)

## 🛡️ Sécurité vérifiée

- [x] **Isolation multi-tenant** : Chaque route API vérifie `organization_id` strict
- [x] **Aucun fallback aveugle** : Accès refusé (403) si org non rattachée au profil
- [x] **Headers de sécurité** : CSP, HSTS, X-Frame-Options, MIME-sniffing protection
- [x] **Rate limiting** : 5 seuils dont auth (8/min), api (150/min), heavy (30/min)
- [x] **Sanitization des inputs** : Zod schemas + sanitizeString/object fonctions
- [x] **Validation côté serveur** : Toutes les mutations vérifient l'appartenance org avant exécution

## ⚙️ Build & Test

- [x] `npm run build` → **Compiled successfully** (TypeScript 0 erreurs)
- [x] `npm start -p 3002` → Serveur production stable sur port 3002
- [ ] **Tester manuellement** chaque route API avec comptes différents
- [ ] Vérifier que les données d'Organisation A sont inaccessibles depuis le compte B

## 📡 Déploiement Vercel

### Option A : Via CLI (recommandé)

```bash
# 1. Vous connecter
vercel login

# 2. Déployer en preview (par défaut)
vercel

# 3. Déployer en production
vercel --prod
```

### Option B : Via tableau de bord Vercel

1. Nouveau projet → Importer depuis GitHub
2. Framework détecté : Next.js
3. Variables d'environnement → Ajouter toutes les vars du tableau ci-dessus
4. Clique "Deploy"

### Option C : Depuis ce fichier

```bash
# Depuis la racine du projet
vercel
# Puis
vercel --prod
```

## 🔍 Post-déploiement : Points de vérification

1. **URL du déploiement** : Se rendre sur l'URL fournie par Vercel
2. **Authentification** : Se connecter avec un compte Supabase créé
3. **Isolation données** : Se connecter avec 2 comptes différents → vérifier qu'ils ne voient pas les données les uns des autres
4. **API Clients** : Création/modification/suppression de clients → doit être restreint à son org
5. **API Chantiers** : Création de chantiers → organisation_id doit être celui de l'utilisateur
6. **API Transactions** : Ajout de transactions → doit être lié à une organisation valide
7. **Extraction IA** : Test avec une facture PDF → doit extraire les données correctement
8. **Webhooks Stripe** : Tester avec l'événement de test `test.webhook.stripe.com`
9. **Envoi d'emails** : Test du formulaire de contact / inscription → email reçu ?

## ⚠️ Dépannage courant

| Problème | Solution |
| -------- | ------- |
| "Invalid API key" | Vérifier `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| "Rate limit exceeded" | C'est normal en développement ; en prod, les limites sont plus hautes |
| "CSP error" | Vérifier la console navigateur -> Network -> CSP |
| "Module not found" | Re-exécuter `vercel --prod` après avoir commit tous les fichiers |
| "Build fails" | S'assurer qu'aucun fichier `.env.local` n'est commité dans Git |

## 📞 Support

En cas de blocage pendant le déploiement :
- Console Vercel → Logs pour voir les erreurs de build
- Variables d'environnement manquantes → Ajouter sur dashboard
- Problèmes d'isoleton tenant → Vérifier que `organization_id` est bien défini dans le profil Supabase de chaque utilisateur

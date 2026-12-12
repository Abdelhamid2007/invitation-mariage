# Invitation de mariage

Application web pour **créer**, **envoyer** (WhatsApp) et **suivre** les invitations d’un mariage.
Pas d’installation ni de compilation : des fichiers statiques servis par GitHub Pages, avec Supabase pour stocker les réponses.

- `index.html` : l’invitation vue par les invités (arabe / français / anglais), avec ouverture par portes en zellige, compte à rebours, programme, lieu et carte, ajout au calendrier et formulaire de réponse.
- `admin.html` : l’espace des mariés.
  - **Réponses** : tableau de bord (personnes confirmées, absents, sans réponse, total par soirée) et export CSV pour Excel.
  - **Invités** : ajout un par un ou import d’une liste collée depuis Excel, bouton **WhatsApp** qui ouvre la conversation avec le message et le lien personnel déjà prêts, suivi « à envoyer / envoyée / a répondu ».
  - **Invitation** : prénoms, textes dans les 3 langues, date, lieu, thème de couleurs, soirées (henné, mariage, ftour…), message WhatsApp.

Chaque invité reçoit un lien personnel (`?g=…`) : son nom est pré-rempli, le nombre de places réservées est limité et sa réponse apparaît à côté de son nom dans l’admin. Un lien général (sans nom) existe aussi pour les groupes WhatsApp.

## Mode démo

Tant que `config.js` est vide, tout fonctionne **dans ton navigateur uniquement**, ce qui est pratique pour tester l’app et préparer les textes. Les invités ne verraient pas tes réglages : il faut Supabase pour la vraie mise en ligne.

## Mise en ligne (environ 10 minutes, gratuit)

1. **Supabase** : crée un compte sur https://supabase.com, puis un nouveau projet (région Europe).
2. **Base de données** : SQL Editor → New query → colle le contenu de `supabase/schema.sql` → Run.
3. **Ton compte admin** :
   - Authentication → Users → Add user, avec ton e-mail, un mot de passe et « Auto confirm » coché.
   - Ajoute aussi ta future femme si elle veut accéder à l’admin.
   - Ensuite, Authentication → Sign In / Providers → désactive **Allow new users to sign up**, pour que personne d’autre ne puisse créer de compte.
4. **Clés** : Project Settings → API → copie *Project URL* et la clé *anon public* dans `config.js`. Cette clé est faite pour être publique, car ce sont les règles RLS qui protègent les données.
5. **GitHub Pages** : Settings → Pages → Source *Deploy from a branch* → `main` / `/ (root)`.
6. Ouvre `https://<ton-compte>.github.io/invitation-mariage/admin.html`, connecte-toi, puis remplis l’onglet **Invitation** et clique sur Enregistrer.

## Sécurité

- Les invités peuvent seulement **lire l’invitation** et **envoyer une réponse**.
- La liste des invités, les numéros et les réponses ne sont visibles qu’une fois connecté à l’admin.
- Le lien personnel ne révèle que le nom et le nombre de places de cet invité.

## Structure

```
index.html          invitation
admin.html          espace mariés
config.js           clés Supabase (vide = mode démo)
assets/
  invite.js         logique de l’invitation
  admin.js          logique de l’admin
  store.js          accès aux données (Supabase ou démo)
  defaults.js       contenu par défaut + thèmes
  i18n.js           textes fixes AR/FR/EN, formats de date
  theme.js          couleurs + motif zellige SVG
  style.css         style de l’invitation
  admin.css         style de l’admin
supabase/schema.sql tables + règles de sécurité
```

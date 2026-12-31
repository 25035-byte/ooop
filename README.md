# OptiPlan

Plateforme académique : tableau de bord, enseignants, étudiants, salles, matières, groupes, emplois du temps, devoirs et plages horaires.
Application React avec une API Node.js et une base MySQL. Tant qu'aucune base n'est configurée, l'application fonctionne seule et enregistre dans le navigateur (LocalStorage).

## Démarrer

Node.js 20.19 ou plus récent est nécessaire.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # version de production dans dist/
npm run preview  # tester la version de production
```

Déploiement (Vercel, Netlify, GitHub Pages…) : commande `npm run build`, dossier `dist`. `vercel.json` renvoie toutes les adresses vers `index.html`, pour que les liens directs (`/emplois-du-temps`) fonctionnent. Chez un autre hébergeur, ajoutez la même règle.

## Technologies

React, Vite, Tailwind CSS 4, React Router DOM, Lucide React, Recharts, React Hook Form.

## Organisation

```
src/
  components/
    layout/        Sidebar, BottomNav (téléphone), Header, MainLayout, recherche globale, nav.js (menu)
    dashboard/     Statistics (graphiques, chargés à la demande)
    timetable/     WeeklyGrid, ScheduleCell, SessionModal, ScheduleFilters
    homework/      devoirs : formulaire, dates et statuts
    common/        DataTable, Modal, SearchBar, ConfirmDialog, Toast, ResourcePage (CRUD), charts…
  context/         AuthContext : comptes et rôles ; DataContext : état global, CRUD, conflits, notifications
  data/            mockData.js (listes de choix), supnum/ (emplois du temps officiels, un fichier par semaine)
  hooks/           useLocalStorage, useActionParam
  pages/           une page par entrée du menu
  utils/           scheduling.js (créneaux, conflits), env.js
```

## Affichage

Conçu d'abord pour le téléphone (320 px et plus). Le design system est décrit en tête de `src/index.css` : bleu et vert du logo SupNum, noms sémantiques (`brand`, `accent-*`, `success`, `warning`, `danger`) et couleurs des types de séance (`type-CM`, `type-TD`, `type-TP`). Le mode sombre change seulement ces variables.

- Téléphone : barre du bas, bouton + à portée du pouce, fenêtres et filtres en feuille du bas (`Modal`), listes en fiches à déplier (`DataTable`, colonnes `brief` visibles repliées), emploi du temps jour par jour.
- Accueil : `Home` pour l'étudiant et l'enseignant (prochaine séance, journée, devoirs, séances à noter), `Dashboard` pour la gestion.
- Accès : `/` connexion, `/inscription`, `/configuration` (premier administrateur, fermée ensuite).

## Comptes et rôles

Au premier lancement, la page `/configuration` permet de créer le compte **administrateur**. Il crée ensuite les autres dans la page « Comptes ».

**Inscription** : un étudiant ou un enseignant peut demander un compte depuis l'écran de connexion. La demande reste inutilisable jusqu'à sa validation dans « Comptes ». Les rôles administrateur et scolarité ne peuvent pas être demandés.

| Rôle | Droits |
| --- | --- |
| Administrateur | Tout, y compris les comptes |
| Scolarité | Toutes les données et les emplois du temps |
| Enseignant | Son emploi du temps (consultation), ses disponibilités et ses séances réalisées |

Sans base MySQL, les comptes et les demandes restent dans le navigateur (mots de passe hachés, PBKDF2) : utile pour une démonstration, mais cela ne protège pas de vraies données. Avec MySQL, tout est vérifié par le serveur.

## Détection des conflits

`findConflicts` (utils/scheduling.js) contrôle : enseignant, groupe ou salle utilisés deux fois sur un créneau, capacité insuffisante, indisponibilité d'un enseignant ou d'une salle, salle en maintenance.

## Plages horaires

Les créneaux de la journée (P1 à P5 au départ) se gèrent dans la page « Plages horaires ». Ils sont utilisés par la grille et les formulaires. Une plage utilisée par des séances ne peut pas être supprimée, et deux plages ne peuvent pas se chevaucher.

## Groupes

Les groupes sont rangés par niveau (L1, L2, L3…). Chaque niveau est un tronc commun : ses groupes G1, G2, G3 ne dépendent d'aucune spécialité.

## Matières

Chaque matière a **un seul niveau** (`level`) et **une ou plusieurs spécialités** (`specialties`, codes de `data/specialties.js`). Toutes les spécialités cochées = tronc commun. Une matière n'est associée qu'aux groupes de son niveau, et une séance ne peut réunir qu'une matière et un groupe du même niveau.

`utils/upgrade.js` convertit une fois les anciennes données : une matière utilisée dans plusieurs niveaux devient une matière par niveau, ses séances suivent leur groupe.

## Semaines

L'emploi du temps et les matières s'affichent pour la semaine choisie (septembre à juillet). Une séance a lieu chaque semaine sauf celles de `skip` ; si `week` est renseigné (date du lundi), elle n'a lieu que cette semaine-là. `origin` désigne la séance habituelle qu'elle remplace. Les conflits ne sont signalés qu'entre séances d'une même semaine.

La semaine ouverte par défaut est celle en cours si elle a des séances, sinon la dernière planifiée. Les numéros (« Semaine 12 ») sont ceux de SupNum.

## Emplois du temps officiels

`data/supnum/semaine-12.js` recopie le PDF « L2 — IDS — Semaine 12 (21/12/2026 au 27/12/2026) » : 62 séances. Ce que le PDF ne donne pas (capacité, effectif, grade, e-mail, heures prévues) reste vide.

Pour ajouter une semaine : créer `semaine-13.js` sur le même modèle et l'ajouter à `OFFICIAL_WEEKS` dans `data/supnum/index.js`. Elle s'installe au chargement suivant, sans toucher aux données déjà enregistrées. Les anciennes données fictives sont retirées une fois ; une copie reste dans `optiplan:sauvegarde`.

Une séance peut réunir plusieurs groupes (`groupIds`), par exemple un cours en ligne pour G1 à G4.

## Devoirs

Champs : matière, titre, description et consignes, type, niveau (celui de la matière), spécialités, groupes, date de publication, date limite, heures pour un devoir surveillé.

- **Droits** (`src/utils/access.js`, partagé avec le serveur) : administrateur et scolarité gèrent tout ; l'enseignant, les devoirs de ses matières ; l'étudiant voit ceux de sa spécialité et gère seulement ses devoirs personnels, invisibles pour les autres.
- **Statut** : À faire, En cours, Terminé, propre à chaque utilisateur (`devoir_statuts`). « En retard » est calculé. Un devoir surveillé est « Prévu » ou « Passé ».
- **Calendrier officiel** : `src/data/supnum/devoirs-l2-s3.js`, copie du document DOC-EX-02. Une matière au même code est réutilisée, jamais recréée.

## Base de données MySQL

Variable `DATABASE_URL` (ou `MYSQL_*`, ou `TIDB_*`). Les tables sont créées au premier appel ; le script complet est dans `database/schema.sql`.

En local : `DATABASE_URL=mysql://utilisateur:motdepasse@localhost:3306/optiplan npm run api`, puis `npm run dev`.

Sur Vercel : ajouter `DATABASE_URL` dans Settings > Environment Variables, puis redéployer. La base en ligne doit accepter les connexions chiffrées (TLS). Le premier administrateur est créé à la première ouverture, et les données de son navigateur sont copiées dans la base.

`server/` : `schema.js` tables, `db.js` connexion, `auth.js` comptes et sessions, `store.js` lecture, contrôles et enregistrement, `app.js` routes. `api/index.js` est la fonction Vercel. Côté interface, `src/utils/remote.js` envoie seulement les lignes modifiées.

## Séances réalisées

Dans « Matières », le professeur note chacune de ses séances de la semaine : 1 s'il a enseigné, 0 sinon. L'administrateur et la scolarité consultent le résultat. Les notes sont enregistrées par semaine ; une semaine future ne peut pas être notée.

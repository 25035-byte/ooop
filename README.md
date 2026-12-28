# OptiPlan – Frontend

Plateforme académique : tableau de bord, enseignants, étudiants, salles, matières, groupes, emplois du temps et plages horaires.
Application React complète, sans backend : les données sont fictives et enregistrées dans le navigateur (LocalStorage).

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
    dashboard/     StatCard
    timetable/     WeeklyGrid, ScheduleCell, SessionModal, ScheduleFilters
    common/        DataTable, Modal, SearchBar, ConfirmDialog, Toast, ResourcePage (CRUD), charts…
  context/         AuthContext : comptes et rôles ; DataContext : état global, CRUD, conflits, notifications
  data/            mockData.js
  hooks/           useLocalStorage, useActionParam
  pages/           une page par entrée du menu
  utils/           scheduling.js (créneaux, conflits), env.js
```

## Affichage

L'application est blanche par défaut. Le bouton lune / soleil active le mode sombre. Les couleurs sont des variables dans `src/index.css` (`@theme` et `.dark`).

## Comptes et rôles

Au premier lancement, l'application demande de créer le compte **administrateur**. Il crée ensuite les autres dans la page « Comptes ».

| Rôle | Droits |
| --- | --- |
| Administrateur | Tout, y compris les comptes |
| Scolarité | Toutes les données et les emplois du temps |
| Enseignant | Son emploi du temps (consultation), ses disponibilités et ses séances réalisées |

Les comptes sont enregistrés dans le navigateur (mots de passe hachés, PBKDF2). C'est une version de démonstration : sans serveur, elle ne protège pas de vraies données et les comptes ne passent pas d'un appareil à l'autre. Pour la production, remplacer `context/AuthContext.jsx` par un service comme Supabase Auth.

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

## Séances réalisées

Dans « Matières », le professeur note chacune de ses séances de la semaine : 1 s'il a enseigné, 0 sinon. L'administrateur et la scolarité consultent le résultat. Les notes sont enregistrées par semaine ; une semaine future ne peut pas être notée.

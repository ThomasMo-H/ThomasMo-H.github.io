# ProjectFlow — Version publique GitHub Pages

Application web statique de gestion de projets et de diagrammes de Gantt. Aucun fichier JSON initial ni aucune donnée métier n’est fourni avec le dépôt. Un modèle de démonstration entièrement synthétique reste disponible à la demande dans l’application.

## Fonctionnalités

- **Démarrage vide** : Aucun fichier JSON initial et aucune donnée métier intégrée.
- **Stockage local** : Sauvegarde automatique dans IndexedDB, avec repli vers LocalStorage si nécessaire.
- **Projets multiples** : Chaque projet possède une instance isolée, identifiée dans l’URL avec `?project=...`.
- **Onglets multiples** : Création, duplication et ouverture de projets dans plusieurs onglets.
- **Synchronisation locale** : Deux onglets ouverts sur la même instance se synchronisent via `BroadcastChannel` lorsque le navigateur le permet.
- **Import et export** : JSON complet ou CSV compatible avec Excel.
- **Utilisation hors connexion** : Le service worker met en cache l’application et ses ressources après la première visite réussie.
- **GitHub Pages** : Aucun serveur applicatif ni secret requis.

## Confidentialité

- Les projets restent dans le navigateur de l’utilisateur.
- Aucun projet n’est envoyé à GitHub ou à un serveur.
- L’URL ne contient que l’identifiant local de l’instance, pas les données du projet.
- La suppression des données du site dans le navigateur supprime les projets locaux.
- Un export JSON régulier est recommandé pour les sauvegardes.

## Publication sur GitHub Pages

1. Créer un dépôt GitHub public, par exemple `projectflow-public`.
2. Copier tous les fichiers de ce dossier à la racine du dépôt.
3. Dans GitHub, ouvrir **Settings → Pages**.
4. Dans **Build and deployment**, choisir **Deploy from a branch**.
5. Sélectionner la branche `main`, le dossier `/ (root)`, puis enregistrer.
6. Ouvrir l’URL indiquée par GitHub Pages.

Exemple en ligne de commande :

```bash
git init
git add .
git commit -m "Publication initiale de ProjectFlow"
git branch -M main
git remote add origin https://github.com/COMPTE/projectflow-public.git
git push -u origin main
```

## Utilisation

### Créer plusieurs projets

- Cliquer sur **Mes projets** dans l’en-tête ou sur le menu `⋮`.
- Choisir **Nouveau projet dans un onglet** pour ouvrir une instance vide.
- Utiliser **Dupliquer** pour créer une copie indépendante du projet courant.

### Importer

Ouvrir le menu `⋮`, puis choisir **Importer un fichier JSON / CSV**.

Le JSON peut être :

- Un export complet de ProjectFlow ;
- Un objet contenant un tableau `tasks` ;
- Un tableau de tâches directement.

Le CSV utilise `;` ou `,`. L’import reconnaît notamment les colonnes suivantes :

```text
ID;Type;ParentID;Nom;Début_Révisé;Fin_Révisée;Début_Initial;Fin_Initiale;Avancement_%;Statut;Rôle;Dépendance;Couleur;Masqué;Champs_personnalisés_JSON
```

Les types pris en charge sont `stream`, `phase`, `task`, `subtask` et `milestone`.

### Exporter

- **JSON** : Sauvegarde complète du projet, des colonnes, des listes et des préférences principales.
- **CSV** : Tableau des éléments du projet, lisible dans Excel.
- **PNG** : Image du diagramme de Gantt.

## Développement local

Le service worker nécessite HTTP. Lancer un serveur local dans le dossier :

```bash
python -m http.server 8080
```

Puis ouvrir <http://localhost:8080/>.

## Compatibilité

Versions récentes de Microsoft Edge, Google Chrome, Firefox et Safari. IndexedDB est utilisé en priorité. La synchronisation instantanée entre onglets dépend de la prise en charge de `BroadcastChannel`.

## Licence

MIT — voir [LICENSE](LICENSE).

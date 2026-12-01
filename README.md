# GanttFlow

Planificateur Gantt **privé, bilingue (FR/EN), installable et hors ligne**, conçu pour être publié gratuitement sur GitHub Pages.

## Points forts

- **Interface compacte et optimisée** : grille et diagramme synchronisés, séparateur redimensionnable, recherche et barre d’outils.
- **Planification** : tâches, phases, jalons, dépendances fin-début et début-début, décalages, dates contraintes, échéances, marge et chemin critique.
- **Mise à jour directe** : formulaire complet, déplacement des barres, redimensionnement de la durée, indentation, réorganisation, annulation et rétablissement.
- **Suivi** : avancement, référence initiale, ligne du jour, tâches en retard, rapport de statut et plan de charge.
- **Ressources** : effectifs par tâche, capacités configurables et détection des surcharges.
- **Calendrier** : week-ends ignorés en option, jours non travaillés personnalisés et échelles jour, semaine, mois et trimestre.
- **Fichiers** : import/export JSON, CSV et Microsoft Project XML ; impression ou PDF depuis le navigateur.
- **Multi-projets** : création, modèles, duplication, suppression et projets indépendants.
- **Persistance locale** : IndexedDB, repli LocalStorage, sauvegardes automatiques et synchronisation entre onglets.
- **Confidentialité** : aucune donnée envoyée à un serveur ; aucun compte, suivi ou bibliothèque externe.
- **PWA** : cache hors ligne, installation sur l’écran d’accueil, thème clair/sombre et interface mobile.
- **Bilingue** : changement instantané français/anglais, mémorisé par projet.

## Publication sur GitHub Pages

1. Créez un dépôt GitHub public ou privé compatible avec Pages.
2. Placez tout le contenu de ce dossier à la racine du dépôt.
3. Envoyez les fichiers sur la branche `main`.
4. Dans **Settings → Pages**, choisissez **GitHub Actions** comme source.
5. Le workflow `.github/workflows/pages.yml` publie automatiquement l’application.

Commandes possibles :

```bash
git init
git add .
git commit -m "Publish GanttFlow"
git branch -M main
git remote add origin https://github.com/USER/REPOSITORY.git
git push -u origin main
```

## Test local

Les modules JavaScript et le service worker nécessitent une origine HTTP. Ne double-cliquez pas directement sur `index.html`.

```bash
python3 -m http.server 8080
```

Ouvrez ensuite `http://localhost:8080`.

## Formats de données

### JSON

Le JSON GanttFlow contient les paramètres et les tâches. L’import accepte aussi l’ancien format `title`, `referenceDate`, `tasks` utilisé par PGM ; les types `stream` sont convertis en phases.

### CSV

Colonnes reconnues : `ID`, `Type`, `Name`/`Nom`, `Parent`, `Start`/`Début`, `Duration`/`Durée`, `Progress`/`Avancement`, `Resource`/`Ressource`, `Units`/`Effectif`, `Predecessors`/`Prédécesseurs`, `Deadline`/`Échéance`, `Notes`.

Exemples de prédécesseurs :

- `T1FS` : fin-début sans décalage.
- `T2FS+2` : fin-début avec deux jours ouvrés de délai.
- `T3SS` : début-début.

### Microsoft Project XML

L’import et l’export couvrent les champs utiles à ce planificateur : nom, dates, durée, jalons, phases, avancement et liens. Les champs avancés de Microsoft Project ne sont pas tous reproduits.

## Confidentialité et sauvegarde

Les projets sont enregistrés dans le stockage du navigateur de l’appareil. Effacer les données du site peut les supprimer. Exportez régulièrement un fichier JSON et conservez-le dans l’emplacement de votre choix. Une sauvegarde interne est créée toutes les cinq minutes lorsqu’un projet a changé, et les vingt versions les plus récentes sont conservées.

GitHub Pages héberge uniquement le code statique. Il ne reçoit pas les projets enregistrés dans le navigateur.

## Limites connues

- Pas d’import natif `.xlsx` : exportez Excel en CSV.
- Pas de suivi des coûts ni de nivellement automatique complexe des ressources.
- La synchronisation multi-onglets concerne le même navigateur ; il n’y a pas de synchronisation cloud.
- Les calculs de chemin critique couvrent les liens fin-début et début-début du modèle simplifié.

## Raccourcis

- `Ctrl/Cmd + O` : importer.
- `Ctrl/Cmd + S` : exporter le JSON.
- `Ctrl/Cmd + Z` : annuler.
- `Ctrl/Cmd + Y` ou `Ctrl/Cmd + Maj + Z` : rétablir.
- `Entrée` : modifier la tâche sélectionnée.
- `Suppr` : supprimer la sélection.

---

# English summary

GanttFlow is a private, bilingual and offline-first Gantt planner for GitHub Pages. It stores projects only in the browser, supports multiple projects, dependencies, automatic dates, critical path, baselines, progress, resource workload, templates, backups, printing/PDF, and JSON/CSV/Microsoft Project XML exchange. Publish the repository with the included GitHub Actions workflow and open the generated Pages URL once to make the app available offline.

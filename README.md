# L’Atelier Café

Application de gestion et de caisse tactile pour coffee shop, avec React, TypeScript et Tailwind CSS. Le catalogue initial contient des produits de démonstration ; aucune vente n’est préremplie.

## Démarrer

Avec Node.js 22.18+ (ou Node.js 24 LTS) :

```powershell
npm ci
npm run dev
```

Ouvrir l’adresse affichée par Vite. Pour un essai depuis une tablette sur un réseau local de confiance, utiliser `npm run dev -- --host` et ouvrir l’adresse réseau affichée.

```powershell
npm test
npm run build
```

## Déploiement Azure App Service

Le workflow construit l'application puis la déploie sur App Service. Sur un App Service Linux avec Node.js 22.18+ ou 24 LTS, laisser la commande de démarrage vide pour utiliser `npm start`, ou la définir explicitement sur `npm start`. Cette commande sert le dossier `dist` et utilise le port fourni par Azure. Après avoir poussé les changements sur `main`, vérifier la nouvelle exécution GitHub Actions et ouvrir l'URL de l'application.

En cas d'erreur 503, consulter **Log stream** dans Azure App Service pour identifier une erreur de démarrage et vérifier la version de Node.js et la commande de démarrage configurées.

## Utilisation

- **Caisse** : chercher des produits, préparer un panier sur place ou à emporter et enregistrer un paiement déjà reçu (carte ou espèces).
- **Produits et stock** : ajouter ou modifier les produits, ajuster les quantités et repérer les stocks faibles. Une vente déduit les quantités du stock.
- **Clients et employés** : associer une vente à un employé et/ou à un client ; la fidélité ajoute un point par euro entier dépensé.
- **Tableau de bord et rapports** : suivre les ventes, retrouver les tickets et exporter les ventes en CSV par jour ou toutes dates.

Cette première version est locale : les données sont conservées dans le navigateur, séparément pour chaque URL d’origine. Elles ne sont ni synchronisées ni sauvegardées automatiquement, et l’effacement des données du navigateur les supprime. Les rôles employés sont indicatifs, sans authentification ni contrôle d’accès. La caisse ne déclenche aucun débit sur un terminal de paiement. Ouvrir une seule instance de caisse à la fois.

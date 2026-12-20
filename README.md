<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1K-ZYWeKjBBuVlE4MoZckIQoTUbd3r33V

## Configuration de la Base de Données (Local & MySQL)

Ce projet dispose d'une gestion hybride intelligente pour la persistance des articles, photos et communiqués :

### 1. En Local (Sur votre machine)
- Le fichier `.env-local` (ou `.env.local`) utilise :
  ```env
  DB_TYPE=local
  ```
- Les données sont automatiquement stockées dans le dossier local `data/village_data.json`. Vous n'avez pas besoin d'installer MySQL sur votre machine pour développer.

### 2. Sur votre Serveur de Production (MySQL)
Quand vous mettez le site sur votre serveur d'hébergement (cPanel, Plesk, VPS, etc.) :
1. Créez une base de données MySQL et un utilisateur sur votre serveur.
2. (Optionnel) Exécutez le script d'initialisation fourni dans `scripts/init_mysql.sql` (ou laissez le serveur créer automatiquement les tables lors du premier démarrage).
3. Renseignez vos accès MySQL dans le fichier `.env` sur le serveur :
   ```env
   DB_TYPE=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=votre_utilisateur
   DB_PASSWORD=votre_mot_de_passe
   DB_NAME=iguersafene_db
   ```
4. Lancez le serveur avec `npm start` (ou `pm2 start server.ts`). Le portail bascule automatiquement sur MySQL avec réplication de secours locale.

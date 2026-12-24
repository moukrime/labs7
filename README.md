# LAB7 - API Produits avec JWT

API REST Node.js/Express pour gérer des catégories et des produits dans une base MySQL. Elle utilise bcrypt pour les mots de passe, JWT pour l'authentification et des contrôles de rôle pour les opérations d'administration.

## Fonctionnalités

- Inscription et connexion utilisateur
- Authentification JWT avec rôles `USER` et `ADMIN`
- CRUD des catégories
- CRUD des produits
- Recherche et pagination des produits
- Création transactionnelle d'un produit avec sa catégorie
- Validation des données et gestion centralisée des erreurs

## Technologies

- Node.js 20+
- Express
- MySQL 8+
- mysql2
- JWT
- bcrypt
- express-validator

## Installation

### 1. Cloner le projet

```bash
git clone <url-du-depot>
cd labs7
npm install
```

### 2. Configurer MySQL

Créez la base et les tables :

```bash
mysql -u root -p < sql/create_database.sql
```

Vous pouvez ensuite charger des données de démonstration :

```bash
mysql -u root -p < sql/seed_data.sql
```

Le script d'initialisation peut être exécuté plusieurs fois sans supprimer les données existantes. Le script de démonstration est destiné à une base sans données.

### 3. Configurer l'environnement

Créez un fichier `.env` à la racine :

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=lab7_products

JWT_SECRET=remplacez-ce-secret-par-au-moins-32-caracteres
JWT_EXPIRES_IN=1h

PORT=3000
CORS_ORIGIN=http://localhost:5173
```

`CORS_ORIGIN` est optionnel. Lorsque vous ne le définissez pas, Express n'ajoute pas de restriction CORS personnalisée.

## Démarrage

```bash
npm start
```

Pour le rechargement automatique pendant le développement :

```bash
npm run dev
```

L'API écoute par défaut sur `http://127.0.0.1:3000`.

## Tests

```bash
npm test
```

## Comptes et rôles

Inscrivez un utilisateur avec `POST /api/auth/register`. Tous les nouveaux utilisateurs ont le rôle `USER`.

Pour obtenir un compte administrateur, créez d'abord l'utilisateur, puis modifiez son rôle dans MySQL :

```sql
USE lab7_products;
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';
```

Les mots de passe sont stockés sous forme de hash bcrypt. Le champ `role` envoyé à l'inscription est ignoré.

## Authentification

Après connexion, envoyez le jeton dans l'en-tête des routes protégées :

```http
Authorization: Bearer <token>
```

## Routes

### Authentification

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Inscrire un utilisateur |
| `POST` | `/api/auth/login` | Public | Retourner un jeton JWT |
| `GET` | `/api/auth/me` | Authentifié | Obtenir le profil courant |

Exemple d'inscription :

```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "password123"
}
```

Exemple de connexion :

```json
{
  "email": "alice@example.com",
  "password": "password123"
}
```

### Produits

Toutes les routes produits nécessitent un jeton JWT. Les opérations d'écriture nécessitent le rôle `ADMIN`.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/products` | Lister tous les produits |
| `GET` | `/api/products/search` | Rechercher et paginer les produits |
| `GET` | `/api/products/:id` | Obtenir un produit |
| `POST` | `/api/products` | Créer un produit |
| `PUT` | `/api/products/:id` | Modifier un produit |
| `DELETE` | `/api/products/:id` | Supprimer un produit |
| `POST` | `/api/products/with-category` | Créer transactionnellement un produit et une catégorie |

Paramètres de recherche :

- `name`
- `minPrice`
- `maxPrice`
- `categoryId`
- `limit` (1 à 100)
- `offset`
- `sort` : `id`, `name` ou `price`

Exemple de création :

```json
{
  "name": "Clavier",
  "price": 49.99,
  "category_id": 1
}
```

Exemple de création avec catégorie :

```json
{
  "name": "Casque",
  "price": 79.99,
  "categoryName": "Audio"
}
```

### Catégories

Toutes les routes catégories nécessitent un jeton JWT. Les opérations d'écriture nécessitent le rôle `ADMIN`.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/categories` | Lister toutes les catégories |
| `GET` | `/api/categories/:id` | Obtenir une catégorie |
| `POST` | `/api/categories` | Créer une catégorie |
| `PUT` | `/api/categories/:id` | Modifier une catégorie |
| `DELETE` | `/api/categories/:id` | Supprimer une catégorie |

Exemple de création :

```json
{
  "name": "Audio"
}
```

## Collection Postman

Importez [`LAB7-JWT.postman_collection.json`](./LAB7-JWT.postman_collection.json) dans Postman :

1. Ouvrez Postman.
2. Cliquez sur **Import**.
3. Sélectionnez le fichier de collection du projet.
4. Vérifiez la variable `baseUrl` (valeur par défaut : `http://127.0.0.1:3000`).
5. Définissez `userEmail`, `userPassword`, `adminEmail` et `adminPassword`.
6. Exécutez les requêtes de connexion pour enregistrer automatiquement les jetons dans `userToken` et `adminToken`.

## Codes d'erreur courants

| Code | Signification |
|---|---|
| `400` | Validation des données échouée |
| `401` | Jeton absent ou identifiants invalides |
| `403` | Jeton invalide/expiré ou rôle insuffisant |
| `404` | Ressource ou route introuvable |
| `409` | Conflit, généralement une valeur unique déjà utilisée |

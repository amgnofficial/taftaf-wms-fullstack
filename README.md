# TAF-TAF WMS — Gestion d'Entrepôt & Traçabilité FEFO

Application Full-Stack de gestion d'entrepôt (**Warehouse Management System**) avec gestion des lots par règle **FEFO (First Expired, First Out)**, authentification par rôle (**JWT**) et suivi des opérations en temps réel (**Socket.io**).

---

## 1. Architecture du projet

```text
taftaf-wms-final/
├── backend/                     # API Node.js + Express + Prisma + MySQL + Socket.io
│   ├── prisma/
│   │   ├── schema.prisma        # Modèles MySQL (User, Chambre, Produit, Lot, Tache)
│   │   └── seed.js              # Données de test (3 comptes, 2 chambres, 3 produits, 4 lots)
│   ├── src/
│   │   ├── config/prisma.js     # Instance unique PrismaClient
│   │   ├── controllers/         # authController, stockController, tacheController
│   │   ├── middlewares/         # verifyToken & authorizeRoles (JWT)
│   │   ├── routes/              # authRoutes, stockRoutes, tacheRoutes
│   │   └── server.js            # Serveur HTTP Express + Socket.io
│   ├── .env                     # Configuration locale (DATABASE_URL, JWT_SECRET)
│   └── package.json
├── frontend/                    # Application React + Vite + Tailwind CSS v4 + Socket.io-client
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthPage.jsx         # Connexion / Inscription / Mot de passe oublié
│   │   │   ├── Navbar.jsx           # Barre supérieure & statut temps réel
│   │   │   ├── ManagerDashboard.jsx # Produits, chambres, lots & alertes stock bas
│   │   │   ├── CoachDashboard.jsx   # Agents, assignation FEFO & suivi en direct
│   │   │   └── AgentDashboard.jsx   # Mission active en direct & validation de retrait
│   │   ├── services/
│   │   │   ├── api.js               # Client Fetch avec en-tête Authorization Bearer
│   │   │   └── socket.js            # Connexion Socket.io-client
│   │   ├── App.jsx
│   │   ├── index.css                # Tailwind CSS v4 (charte #E30613, noir, gris clair)
│   │   └── main.jsx
│   └── package.json
└── README.md
```

---

## 2. Schéma de base de données (MySQL + Prisma)

| Modèle | Champs principaux | Relations |
| :--- | :--- | :--- |
| **User** | `id`, `nom`, `email` (unique), `password` (bcryptjs), `role` (`AGENT` \| `COACH` \| `MANAGER`), `statut` (`DISPONIBLE` / `OCCUPE`) | `taches` → `Tache[]` |
| **Chambre** | `id`, `nom` (unique) | `lots` → `Lot[]` |
| **Produit** | `id`, `nom`, `categorie`, `seuilAlerte` (défaut `5`) | `lots` → `Lot[]` |
| **Lot** | `id`, `quantite`, `dlc` (`DateTime`), `produitId`, `chambreId` | `produit` → `Produit`, `chambre` → `Chambre`, `taches` → `Tache[]` |
| **Tache** | `id`, `description`, `quantite`, `statut` (`EN_COURS` \| `TERMINE`), `agentId`, `lotId`, `createdAt` | `agent` → `User`, `lot` → `Lot` |

### Logique métier FEFO & Temps réel
1. **Assignation (`POST /api/taches` — Coach uniquement)** : sélectionne automatiquement le `Lot` du produit demandé ayant la `dlc` la plus proche (`ORDER BY dlc ASC`) et un stock suffisant (`quantite >= quantiteDemandee`), crée la tâche, passe l'agent à `OCCUPE` dans une transaction Prisma, et émet `nouvelle_tache` via Socket.io.
2. **Validation (`PATCH /api/taches/:id/valider` — Agent uniquement)** : dans une transaction Prisma (`$transaction`), décrémente `Lot.quantite`, passe `Tache.statut` à `TERMINE`, remet `User.statut` à `DISPONIBLE`, et émet `tache_terminee` via Socket.io.

---

## 3. Endpoints API principaux

| Méthode | Route | Rôles autorisés | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Inscription + génération JWT |
| `POST` | `/api/auth/login` | Public | Connexion + génération JWT (`id`, `nom`, `role`) |
| `POST` | `/api/auth/forgot-password` | Public | Réinitialisation simple du mot de passe par email |
| `GET` | `/api/produits` | Authentifié | Liste des produits, lots FEFO et alertes stock bas |
| `POST` | `/api/produits` | `MANAGER` | Créer un nouveau produit |
| `GET` | `/api/chambres` | `MANAGER`, `COACH` | Liste des chambres de stockage |
| `POST` | `/api/chambres` | `MANAGER` | Créer une nouvelle chambre |
| `GET` | `/api/lots` | `MANAGER`, `COACH` | Liste des lots triés par DLC |
| `POST` | `/api/lots` | `MANAGER` | Enregistrer un arrivage de stock |
| `GET` | `/api/agents` | `COACH`, `MANAGER` | Liste des utilisateurs `AGENT` et leur disponibilité |
| `GET` | `/api/taches` | Authentifié | Tâches de l'agent connecté (`AGENT`) ou toutes (`COACH`/`MANAGER`) |
| `POST` | `/api/taches` | `COACH` | Créer une mission avec sélection automatique FEFO |
| `PATCH` | `/api/taches/:id/valider` | `AGENT` | Valider le retrait et décrémenter le lot (transaction Prisma) |

---

## 4. Comptes de test (générés par `seed.js`)

Mot de passe commun : **`123456`**

| Rôle | Email | Nom |
| :--- | :--- | :--- |
| **Manager** | `manager@taftaf.com` | Awa Diop (Manager) |
| **Coach** | `coach@taftaf.com` | Moussa Ndiaye (Coach) |
| **Agent** | `agent@taftaf.com` | Ibrahima Fall (Agent) |

---

## 5. Installation et lancement

### Prérequis
- Node.js 18+
- MySQL démarré (ex. `localhost:3306`)

### Étape 1 — Backend
```bash
cd backend
npm install
```
Vérifiez `backend/.env` :
```env
PORT=5000
DATABASE_URL="mysql://root:VOTRE_MOT_DE_PASSE@localhost:3306/taftaf_wms"
JWT_SECRET="taftaf_wms_secret_key_2026"
CLIENT_URL="http://localhost:5173"
```
Lancez la migration Prisma, le seed et le serveur :
```bash
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

### Étape 2 — Frontend
```bash
cd frontend
npm install
npm run dev
```
Ouvrez `http://localhost:5173` dans votre navigateur.

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Début du seed TAF-TAF WMS...');

  // Nettoyage dans l'ordre des clés étrangères pour un seed idempotent
  await prisma.tache.deleteMany();
  await prisma.lot.deleteMany();
  await prisma.produit.deleteMany();
  await prisma.chambre.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('123456', 10);

  // 1. 3 utilisateurs de test (1 Manager, 1 Coach, 1 Agent)
  const manager = await prisma.user.create({
    data: {
      nom: 'Awa Diop (Manager)',
      email: 'manager@taftaf.com',
      password: hashedPassword,
      role: 'MANAGER',
      statut: 'DISPONIBLE',
    },
  });

  const coach = await prisma.user.create({
    data: {
      nom: 'Moussa Ndiaye (Coach)',
      email: 'coach@taftaf.com',
      password: hashedPassword,
      role: 'COACH',
      statut: 'DISPONIBLE',
    },
  });

  const agent = await prisma.user.create({
    data: {
      nom: 'Ibrahima Fall (Agent)',
      email: 'agent@taftaf.com',
      password: hashedPassword,
      role: 'AGENT',
      statut: 'DISPONIBLE',
    },
  });

  // 2. 2 chambres
  const chambreFroide = await prisma.chambre.create({
    data: { nom: 'Chambre Froide 1' },
  });

  const reserveSeche = await prisma.chambre.create({
    data: { nom: 'Réserve Sèche' },
  });

  // 3. 3 produits
  const yaourt = await prisma.produit.create({
    data: {
      nom: 'Yaourt Nature 125g',
      categorie: 'Produits Laitiers',
      seuilAlerte: 20,
    },
  });

  const poulet = await prisma.produit.create({
    data: {
      nom: 'Filet de Poulet 1kg',
      categorie: 'Viandes & Volailles',
      seuilAlerte: 10,
    },
  });

  const riz = await prisma.produit.create({
    data: {
      nom: 'Riz Parfumé 5kg',
      categorie: 'Épicerie Sèche',
      seuilAlerte: 8,
    },
  });

  // 4. 4 lots avec des DLC différentes pour tester le FEFO immédiatement
  const now = new Date();
  const addDays = (days) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d;
  };

  await prisma.lot.createMany({
    data: [
      {
        produitId: yaourt.id,
        chambreId: chambreFroide.id,
        quantite: 25,
        dlc: addDays(3), // DLC la plus proche (FEFO prioritaire pour Yaourt)
      },
      {
        produitId: yaourt.id,
        chambreId: chambreFroide.id,
        quantite: 60,
        dlc: addDays(18), // DLC plus lointaine pour Yaourt
      },
      {
        produitId: poulet.id,
        chambreId: chambreFroide.id,
        quantite: 15,
        dlc: addDays(5),
      },
      {
        produitId: riz.id,
        chambreId: reserveSeche.id,
        quantite: 6, // En dessous du seuil d'alerte (8) pour tester l'alerte stock bas
        dlc: addDays(90),
      },
    ],
  });

  console.log('Seed terminé avec succès :', {
    users: [manager.email, coach.email, agent.email],
    chambres: [chambreFroide.nom, reserveSeche.nom],
    produits: [yaourt.nom, poulet.nom, riz.nom],
    lots: 4,
  });
}

main()
  .catch((e) => {
    console.error('Erreur lors du seed :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

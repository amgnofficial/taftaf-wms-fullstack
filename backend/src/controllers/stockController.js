const prisma = require('../config/prisma');

/**
 * GET /api/produits
 * Retourne les produits avec leurs lots triés par DLC (FEFO) et le stock total calculé.
 */
async function getProduits(req, res) {
  try {
    const produits = await prisma.produit.findMany({
      include: {
        lots: {
          orderBy: { dlc: 'asc' },
          include: { chambre: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    const formatted = produits.map((p) => {
      const stockTotal = p.lots.reduce((sum, lot) => sum + lot.quantite, 0);
      return {
        ...p,
        stockTotal,
        alerteStockBas: stockTotal <= p.seuilAlerte,
      };
    });

    return res.json(formatted);
  } catch (error) {
    console.error('Erreur getProduits :', error);
    return res.status(500).json({ message: 'Erreur lors de la récupération des produits.' });
  }
}

/**
 * POST /api/produits (Manager uniquement)
 */
async function createProduit(req, res) {
  try {
    const { nom, categorie, seuilAlerte } = req.body;

    if (!nom || !categorie) {
      return res.status(400).json({ message: 'Nom et catégorie du produit requis.' });
    }

    const produit = await prisma.produit.create({
      data: {
        nom: nom.trim(),
        categorie: categorie.trim(),
        seuilAlerte: seuilAlerte !== undefined ? Number(seuilAlerte) : 5,
      },
    });

    return res.status(201).json(produit);
  } catch (error) {
    console.error('Erreur createProduit :', error);
    return res.status(500).json({ message: 'Erreur lors de la création du produit.' });
  }
}

/**
 * GET /api/chambres
 */
async function getChambres(req, res) {
  try {
    const chambres = await prisma.chambre.findMany({
      orderBy: { id: 'asc' },
    });
    return res.json(chambres);
  } catch (error) {
    console.error('Erreur getChambres :', error);
    return res.status(500).json({ message: 'Erreur lors de la récupération des chambres.' });
  }
}

/**
 * POST /api/chambres (Manager uniquement)
 */
async function createChambre(req, res) {
  try {
    const { nom } = req.body;

    if (!nom || !nom.trim()) {
      return res.status(400).json({ message: 'Nom de chambre requis.' });
    }

    const existing = await prisma.chambre.findUnique({
      where: { nom: nom.trim() },
    });

    if (existing) {
      return res.status(409).json({ message: 'Cette chambre existe déjà.' });
    }

    const chambre = await prisma.chambre.create({
      data: { nom: nom.trim() },
    });

    return res.status(201).json(chambre);
  } catch (error) {
    console.error('Erreur createChambre :', error);
    return res.status(500).json({ message: 'Erreur lors de la création de la chambre.' });
  }
}

/**
 * GET /api/lots
 */
async function getLots(req, res) {
  try {
    const lots = await prisma.lot.findMany({
      include: {
        produit: true,
        chambre: true,
      },
      orderBy: { dlc: 'asc' },
    });
    return res.json(lots);
  } catch (error) {
    console.error('Erreur getLots :', error);
    return res.status(500).json({ message: 'Erreur lors de la récupération des lots.' });
  }
}

/**
 * POST /api/lots (Manager uniquement)
 * Enregistre un arrivage de stock avec produit, chambre, quantité et DLC.
 */
async function createLot(req, res) {
  try {
    const { produitId, chambreId, quantite, dlc } = req.body;

    if (!produitId || !chambreId || !quantite || !dlc) {
      return res.status(400).json({
        message: 'Produit, chambre, quantité et DLC sont obligatoires.',
      });
    }

    const qty = Number(quantite);
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ message: 'La quantité doit être un entier positif.' });
    }

    const parsedDlc = new Date(dlc);
    if (Number.isNaN(parsedDlc.getTime())) {
      return res.status(400).json({ message: 'Date limite de consommation (DLC) invalide.' });
    }

    const lot = await prisma.lot.create({
      data: {
        produitId: Number(produitId),
        chambreId: Number(chambreId),
        quantite: qty,
        dlc: parsedDlc,
      },
      include: {
        produit: true,
        chambre: true,
      },
    });

    return res.status(201).json(lot);
  } catch (error) {
    console.error('Erreur createLot :', error);
    return res.status(500).json({ message: 'Erreur lors de l’ajout du lot.' });
  }
}

module.exports = {
  getProduits,
  createProduit,
  getChambres,
  createChambre,
  getLots,
  createLot,
};

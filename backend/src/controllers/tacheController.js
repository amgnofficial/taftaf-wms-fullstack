const prisma = require('../config/prisma');

const TACHE_INCLUDE = {
  agent: {
    select: { id: true, nom: true, email: true, role: true, statut: true },
  },
  lot: {
    include: {
      produit: true,
      chambre: true,
    },
  },
};

/**
 * GET /api/agents
 * Liste les utilisateurs ayant le rôle AGENT.
 */
async function getAgents(req, res) {
  try {
    const agents = await prisma.user.findMany({
      where: { role: 'AGENT' },
      select: {
        id: true,
        nom: true,
        email: true,
        role: true,
        statut: true,
      },
      orderBy: { id: 'asc' },
    });
    return res.json(agents);
  } catch (error) {
    console.error('Erreur getAgents :', error);
    return res.status(500).json({ message: 'Erreur lors de la récupération des agents.' });
  }
}

/**
 * GET /api/taches
 * Filtrées par agent si rôle AGENT, toutes les tâches si COACH ou MANAGER.
 */
async function getTaches(req, res) {
  try {
    const where = req.user.role === 'AGENT' ? { agentId: req.user.id } : {};

    const taches = await prisma.tache.findMany({
      where,
      include: TACHE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return res.json(taches);
  } catch (error) {
    console.error('Erreur getTaches :', error);
    return res.status(500).json({ message: 'Erreur lors de la récupération des tâches.' });
  }
}

/**
 * POST /api/taches (Coach uniquement)
 * Applique la règle FEFO : sélectionne automatiquement le Lot de ce produit
 * ayant la DLC la plus proche et une quantité >= quantite demandée.
 */
async function createTache(req, res) {
  try {
    const { agentId, produitId, quantite } = req.body;

    if (!agentId || !produitId || !quantite) {
      return res.status(400).json({
        message: 'Agent, produit et quantité sont obligatoires.',
      });
    }

    const qty = Number(quantite);
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ message: 'La quantité doit être un entier positif.' });
    }

    const agent = await prisma.user.findUnique({
      where: { id: Number(agentId) },
    });

    if (!agent || agent.role !== 'AGENT') {
      return res.status(404).json({ message: 'Agent introuvable.' });
    }

    if (agent.statut === 'OCCUPE') {
      return res.status(400).json({
        message: `${agent.nom} est déjà occupé sur une autre mission.`,
      });
    }

    // Règle FEFO (First Expired, First Out) : DLC la plus proche avec stock suffisant
    const lotFefo = await prisma.lot.findFirst({
      where: {
        produitId: Number(produitId),
        quantite: { gte: qty },
      },
      orderBy: { dlc: 'asc' },
      include: {
        produit: true,
        chambre: true,
      },
    });

    if (!lotFefo) {
      return res.status(400).json({
        message: 'Aucun lot avec stock suffisant disponible pour ce produit (FEFO).',
      });
    }

    const dlcFormatee = new Date(lotFefo.dlc).toLocaleDateString('fr-FR');
    const description = `Prélever ${qty} × ${lotFefo.produit.nom} — Lot #${lotFefo.id} (${lotFefo.chambre.nom}, DLC ${dlcFormatee})`;

    const tache = await prisma.$transaction(async (tx) => {
      const created = await tx.tache.create({
        data: {
          description,
          quantite: qty,
          statut: 'EN_COURS',
          agentId: agent.id,
          lotId: lotFefo.id,
        },
        include: TACHE_INCLUDE,
      });

      await tx.user.update({
        where: { id: agent.id },
        data: { statut: 'OCCUPE' },
      });

      return created;
    });

    // Mise à jour de l'objet retourné pour refléter le nouveau statut OCCUPE
    tache.agent.statut = 'OCCUPE';

    const io = req.app.get('io');
    if (io) {
      io.emit('nouvelle_tache', tache);
    }

    return res.status(201).json(tache);
  } catch (error) {
    console.error('Erreur createTache :', error);
    return res.status(500).json({ message: 'Erreur lors de la création de la tâche.' });
  }
}

/**
 * PATCH /api/taches/:id/valider (Agent uniquement)
 * Décrémente le stock du lot dans une transaction Prisma, passe la tâche à TERMINE
 * et remet l'agent à DISPONIBLE.
 */
async function validerTache(req, res) {
  try {
    const tacheId = Number(req.params.id);

    const existing = await prisma.tache.findUnique({
      where: { id: tacheId },
      include: { lot: true },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Tâche introuvable.' });
    }

    if (existing.agentId !== req.user.id) {
      return res.status(403).json({
        message: 'Vous ne pouvez valider que vos propres missions.',
      });
    }

    if (existing.statut === 'TERMINE') {
      return res.status(400).json({ message: 'Cette tâche est déjà terminée.' });
    }

    if (existing.lot.quantite < existing.quantite) {
      return res.status(400).json({
        message: 'Stock du lot insuffisant pour valider ce retrait.',
      });
    }

    const updatedTache = await prisma.$transaction(async (tx) => {
      await tx.lot.update({
        where: { id: existing.lotId },
        data: {
          quantite: { decrement: existing.quantite },
        },
      });

      await tx.user.update({
        where: { id: req.user.id },
        data: { statut: 'DISPONIBLE' },
      });

      return tx.tache.update({
        where: { id: tacheId },
        data: { statut: 'TERMINE' },
        include: TACHE_INCLUDE,
      });
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('tache_terminee', updatedTache);
    }

    return res.json(updatedTache);
  } catch (error) {
    console.error('Erreur validerTache :', error);
    return res.status(500).json({ message: 'Erreur lors de la validation de la tâche.' });
  }
}

module.exports = {
  getAgents,
  getTaches,
  createTache,
  validerTache,
};

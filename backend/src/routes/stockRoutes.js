const express = require('express');
const {
  getProduits,
  createProduit,
  getChambres,
  createChambre,
  getLots,
  createLot,
} = require('../controllers/stockController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/produits', verifyToken, authorizeRoles('MANAGER', 'COACH', 'AGENT'), getProduits);
router.post('/produits', verifyToken, authorizeRoles('MANAGER'), createProduit);

router.get('/chambres', verifyToken, authorizeRoles('MANAGER', 'COACH'), getChambres);
router.post('/chambres', verifyToken, authorizeRoles('MANAGER'), createChambre);

router.get('/lots', verifyToken, authorizeRoles('MANAGER', 'COACH'), getLots);
router.post('/lots', verifyToken, authorizeRoles('MANAGER'), createLot);

module.exports = router;

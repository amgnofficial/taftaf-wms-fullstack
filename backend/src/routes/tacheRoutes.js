const express = require('express');
const {
  getAgents,
  getTaches,
  createTache,
  validerTache,
} = require('../controllers/tacheController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/agents', verifyToken, authorizeRoles('COACH', 'MANAGER'), getAgents);
router.get('/taches', verifyToken, authorizeRoles('AGENT', 'COACH', 'MANAGER'), getTaches);
router.post('/taches', verifyToken, authorizeRoles('COACH'), createTache);
router.patch('/taches/:id/valider', verifyToken, authorizeRoles('AGENT'), validerTache);

module.exports = router;

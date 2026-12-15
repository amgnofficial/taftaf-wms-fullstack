const jwt = require('jsonwebtoken');

/**
 * Vérifie la présence et la validité du token JWT dans Authorization: Bearer <token>.
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Accès refusé : token manquant.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, nom, role }
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide ou expiré.' });
  }
}

/**
 * Restreint l'accès aux rôles autorisés.
 */
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Accès interdit : droits insuffisants pour cette action.',
      });
    }
    return next();
  };
}

module.exports = { verifyToken, authorizeRoles };

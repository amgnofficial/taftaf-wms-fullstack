const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const VALID_ROLES = ['AGENT', 'COACH', 'MANAGER'];

function generateToken(user) {
  return jwt.sign(
    { id: user.id, nom: user.nom, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    nom: user.nom,
    email: user.email,
    role: user.role,
    statut: user.statut,
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    const { nom, email, password, role } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({ message: 'Nom, email et mot de passe requis.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userRole = role && VALID_ROLES.includes(role.toUpperCase())
      ? role.toUpperCase()
      : 'AGENT';

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return res.status(409).json({ message: 'Un compte existe déjà avec cet email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        nom: nom.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: userRole,
        statut: 'DISPONIBLE',
      },
    });

    const token = generateToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error('Erreur register :', error);
    return res.status(500).json({ message: 'Erreur serveur lors de l’inscription.' });
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const token = generateToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error('Erreur login :', error);
    return res.status(500).json({ message: 'Erreur serveur lors de la connexion.' });
  }
}

/**
 * POST /api/auth/forgot-password
 * Réinitialisation simple du mot de passe par email (route bonus examen).
 */
async function forgotPassword(req, res) {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        message: 'Email et nouveau mot de passe requis.',
      });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({
        message: 'Le nouveau mot de passe doit contenir au moins 4 caractères.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(404).json({ message: 'Aucun utilisateur trouvé avec cet email.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return res.json({
      message: 'Mot de passe réinitialisé avec succès. Vous pouvez vous connecter.',
    });
  } catch (error) {
    console.error('Erreur forgotPassword :', error);
    return res.status(500).json({ message: 'Erreur serveur lors de la réinitialisation.' });
  }
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    return res.json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error('Erreur getMe :', error);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
}

module.exports = { register, login, forgotPassword, getMe };

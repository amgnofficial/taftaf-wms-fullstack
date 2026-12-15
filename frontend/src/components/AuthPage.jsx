import { useState } from 'react';
import { KeyRound, LogIn, Package, UserPlus } from 'lucide-react';
import { apiRequest } from '../services/api';

const TEST_ACCOUNTS = [
  { label: 'Manager', email: 'manager@taftaf.com' },
  { label: 'Coach', email: 'coach@taftaf.com' },
  { label: 'Agent', email: 'agent@taftaf.com' },
];

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [role, setRole] = useState('AGENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
  };

  const handleQuickFill = (accountEmail) => {
    setMode('login');
    setEmail(accountEmail);
    setPassword('123456');
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const data = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthSuccess(data.token, data.user);
      } else if (mode === 'register') {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ nom, email, password, role }),
        });
        onAuthSuccess(data.token, data.user);
      } else if (mode === 'forgot') {
        const data = await apiRequest('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email, newPassword }),
        });
        setSuccessMsg(data.message);
        setNewPassword('');
        setPassword('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-zinc-200 overflow-hidden">
        {/* Bandeau Marque */}
        <div className="bg-zinc-950 text-white px-6 py-6 border-b-4 border-[#E30613]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#E30613] flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">TAF-TAF WMS</h1>
              <p className="text-xs text-zinc-400">
                Plateforme Logistique — Entrepôt &amp; FEFO
              </p>
            </div>
          </div>
        </div>

        {/* Onglets */}
        <div className="grid grid-cols-3 border-b border-zinc-200 bg-zinc-50 text-sm font-medium">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-3 flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#E30613] border-b-2 border-[#E30613] font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Connexion
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-3 flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#E30613] border-b-2 border-[#E30613] font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Inscription
          </button>
          <button
            type="button"
            onClick={() => switchMode('forgot')}
            className={`py-3 flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'forgot'
                ? 'bg-white text-[#E30613] border-b-2 border-[#E30613] font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Oublié ?
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-[#E30613] font-medium">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-medium">
              {successMsg}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Nom complet
              </label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex: Fatou Sarr"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Adresse email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom@taftaf.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent"
            />
          </div>

          {mode !== 'forgot' ? (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Nouveau mot de passe
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Rôle attribué
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              >
                <option value="AGENT">Agent (Exécution retraits)</option>
                <option value="COACH">Coach (Assignation FEFO)</option>
                <option value="MANAGER">Manager (Stock &amp; Lots)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#E30613] hover:bg-[#B8050F] text-white font-semibold transition disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Traitement...'
              : mode === 'login'
                ? 'Se connecter'
                : mode === 'register'
                  ? 'Créer mon compte'
                  : 'Réinitialiser le mot de passe'}
          </button>

          {/* Raccourcis comptes de test */}
          <div className="pt-4 border-t border-zinc-200">
            <p className="text-xs font-medium text-zinc-500 mb-2">
              Comptes de test (mot de passe : <code className="text-zinc-800">123456</code>) :
            </p>
            <div className="grid grid-cols-3 gap-2">
              {TEST_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleQuickFill(acc.email)}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-zinc-100 hover:bg-zinc-900 hover:text-white text-zinc-800 border border-zinc-200 transition cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

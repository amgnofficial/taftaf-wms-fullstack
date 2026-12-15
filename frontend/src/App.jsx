import { useEffect, useState } from 'react';
import {
  apiRequest,
  clearAuthStorage,
  getStoredUser,
  getToken,
  setAuthStorage,
} from './services/api';
import { createSocket } from './services/socket';
import AuthPage from './components/AuthPage';
import Navbar from './components/Navbar';
import ManagerDashboard from './components/ManagerDashboard';
import CoachDashboard from './components/CoachDashboard';
import AgentDashboard from './components/AgentDashboard';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  // Vérifie la validité du token au chargement si présent
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return;
    }

    apiRequest('/auth/me')
      .then((data) => {
        setUser(data.user);
        setAuthStorage(token, data.user);
      })
      .catch(() => {
        clearAuthStorage();
        setUser(null);
      });
  }, []);

  // Initialise Socket.io uniquement lorsqu'un utilisateur est connecté
  useEffect(() => {
    if (!user) {
      setSocket(null);
      setSocketConnected(false);
      return;
    }

    const s = createSocket();
    setSocket(s);

    s.on('connect', () => setSocketConnected(true));
    s.on('disconnect', () => setSocketConnected(false));

    return () => {
      s.disconnect();
    };
  }, [user?.id]);

  const handleAuthSuccess = (token, authenticatedUser) => {
    setAuthStorage(token, authenticatedUser);
    setUser(authenticatedUser);
  };

  const handleLogout = () => {
    clearAuthStorage();
    setUser(null);
  };

  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <Navbar user={user} socketConnected={socketConnected} onLogout={handleLogout} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user.role === 'MANAGER' && <ManagerDashboard socket={socket} />}
        {user.role === 'COACH' && <CoachDashboard socket={socket} />}
        {user.role === 'AGENT' && <AgentDashboard user={user} socket={socket} />}
      </main>
    </div>
  );
}

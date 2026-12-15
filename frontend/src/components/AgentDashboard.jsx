import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, MapPin, PackageCheck } from 'lucide-react';
import { apiRequest } from '../services/api';

export default function AgentDashboard({ user, socket }) {
  const [taches, setTaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [validatingId, setValidatingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchTaches = async () => {
    try {
      const data = await apiRequest('/taches');
      setTaches(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaches();
  }, []);

  // Mise à jour en direct via Socket.io sans rafraîchir
  useEffect(() => {
    if (!socket) return;

    const handleNouvelleTache = (newTache) => {
      if (newTache.agentId === user.id) {
        setTaches((prev) => {
          if (prev.some((t) => t.id === newTache.id)) return prev;
          return [newTache, ...prev];
        });
        setSuccess('Nouvelle mission reçue en direct !');
      }
    };

    const handleTacheTerminee = (doneTache) => {
      if (doneTache.agentId === user.id) {
        setTaches((prev) => prev.map((t) => (t.id === doneTache.id ? doneTache : t)));
      }
    };

    socket.on('nouvelle_tache', handleNouvelleTache);
    socket.on('tache_terminee', handleTacheTerminee);

    return () => {
      socket.off('nouvelle_tache', handleNouvelleTache);
      socket.off('tache_terminee', handleTacheTerminee);
    };
  }, [socket, user.id]);

  const handleValider = async (tacheId) => {
    setError('');
    setSuccess('');
    setValidatingId(tacheId);

    try {
      const updated = await apiRequest(`/taches/${tacheId}/valider`, {
        method: 'PATCH',
      });
      setTaches((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSuccess('Retrait validé ! Le stock du lot a été mis à jour.');
    } catch (err) {
      setError(err.message);
    } finally {
      setValidatingId(null);
    }
  };

  const missionActive = taches.find((t) => t.statut === 'EN_COURS');
  const historique = taches.filter((t) => t.statut === 'TERMINE');

  if (loading) {
    return (
      <div className="p-8 text-center text-zinc-500">
        Chargement de vos missions...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900">Espace Agent</h2>
          <p className="text-sm text-zinc-500">
            Réception des ordres de retrait en direct et validation sur le terrain.
          </p>
        </div>
        <span
          className={`self-start px-3.5 py-1.5 rounded-full text-xs font-bold ${
            missionActive
              ? 'bg-red-100 text-[#E30613]'
              : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          Statut : {missionActive ? 'OCCUPE' : 'DISPONIBLE'}
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-[#E30613] font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-medium">
          {success}
        </div>
      )}

      {/* Mission active */}
      {missionActive ? (
        <div className="bg-zinc-950 text-white rounded-2xl border-l-8 border-[#E30613] p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E30613] text-white">
              <Clock className="w-3.5 h-3.5" />
              MISSION EN COURS
            </span>
            <span className="text-xs text-zinc-400">
              Reçue le {new Date(missionActive.createdAt).toLocaleString('fr-FR')}
            </span>
          </div>

          <div>
            <h3 className="text-xl font-bold">{missionActive.lot?.produit?.nom}</h3>
            <p className="text-zinc-300 text-sm mt-1">{missionActive.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-zinc-900 p-3.5 rounded-xl border border-zinc-800">
              <p className="text-xs text-zinc-400">Quantité à prélever</p>
              <p className="text-2xl font-extrabold text-white mt-0.5">
                {missionActive.quantite}
              </p>
            </div>
            <div className="bg-zinc-900 p-3.5 rounded-xl border border-zinc-800">
              <p className="text-xs text-zinc-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#E30613]" />
                Emplacement
              </p>
              <p className="text-base font-bold text-white mt-1">
                {missionActive.lot?.chambre?.nom}
              </p>
            </div>
            <div className="bg-zinc-900 p-3.5 rounded-xl border border-zinc-800">
              <p className="text-xs text-zinc-400">Lot FEFO &amp; DLC</p>
              <p className="text-base font-bold text-white mt-1">
                Lot #{missionActive.lotId} •{' '}
                {new Date(missionActive.lot?.dlc).toLocaleDateString('fr-FR')}
              </p>
            </div>
          </div>

          <button
            onClick={() => handleValider(missionActive.id)}
            disabled={validatingId === missionActive.id}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E30613] hover:bg-[#B8050F] text-white font-bold transition disabled:opacity-60 cursor-pointer"
          >
            <PackageCheck className="w-5 h-5" />
            {validatingId === missionActive.id
              ? 'Validation en cours...'
              : 'Valider le retrait'}
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center shadow-sm">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <h3 className="text-lg font-bold text-zinc-900">Aucune mission en attente</h3>
          <p className="text-sm text-zinc-500 mt-1">
            Restez sur cette page : toute nouvelle mission assignée par le Coach apparaîtra automatiquement ici.
          </p>
        </div>
      )}

      {/* Historique */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="font-bold text-zinc-900">Missions terminées</h3>
          <span className="text-xs text-zinc-500">{historique.length} terminées</span>
        </div>
        <div className="divide-y divide-zinc-200">
          {historique.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-500">
              Aucun retrait validé pour le moment.
            </p>
          ) : (
            historique.map((t) => (
              <div
                key={t.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-sm text-zinc-900">{t.description}</p>
                  <p className="text-xs text-zinc-500">
                    Quantité : {t.quantite} • Lot #{t.lotId}
                  </p>
                </div>
                <span className="self-start sm:self-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  TERMINE
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

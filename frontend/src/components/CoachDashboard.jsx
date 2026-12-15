import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Info,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function CoachDashboard({ socket }) {
  const [agents, setAgents] = useState([]);
  const [produits, setProduits] = useState([]);
  const [taches, setTaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [selectedProduitId, setSelectedProduitId] = useState('');
  const [quantite, setQuantite] = useState(5);

  const fetchData = async () => {
    try {
      const [agentsData, prodsData, tachesData] = await Promise.all([
        apiRequest('/agents'),
        apiRequest('/produits'),
        apiRequest('/taches'),
      ]);
      setAgents(agentsData);
      setProduits(prodsData);
      setTaches(tachesData);

      if (agentsData.length > 0 && !selectedAgentId) {
        const dispo = agentsData.find((a) => a.statut === 'DISPONIBLE') || agentsData[0];
        setSelectedAgentId(String(dispo.id));
      }
      if (prodsData.length > 0 && !selectedProduitId) {
        setSelectedProduitId(String(prodsData[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Écoute temps réel Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleNouvelleTache = (newTache) => {
      setTaches((prev) => {
        if (prev.some((t) => t.id === newTache.id)) return prev;
        return [newTache, ...prev];
      });
      setAgents((prev) =>
        prev.map((a) => (a.id === newTache.agentId ? { ...a, statut: 'OCCUPE' } : a))
      );
    };

    const handleTacheTerminee = (doneTache) => {
      setTaches((prev) => prev.map((t) => (t.id === doneTache.id ? doneTache : t)));
      setAgents((prev) =>
        prev.map((a) => (a.id === doneTache.agentId ? { ...a, statut: 'DISPONIBLE' } : a))
      );
      // Rafraîchir produits/lots pour afficher les quantités mises à jour
      apiRequest('/produits').then(setProduits).catch(() => {});
    };

    socket.on('nouvelle_tache', handleNouvelleTache);
    socket.on('tache_terminee', handleTacheTerminee);

    return () => {
      socket.off('nouvelle_tache', handleNouvelleTache);
      socket.off('tache_terminee', handleTacheTerminee);
    };
  }, [socket]);

  // Calcul d'aperçu FEFO côté interface (miroir exact de la logique backend)
  const previewLotFefo = useMemo(() => {
    const prod = produits.find((p) => p.id === Number(selectedProduitId));
    if (!prod || !prod.lots) return null;
    const qty = Number(quantite) || 0;
    return (
      [...prod.lots]
        .sort((a, b) => new Date(a.dlc) - new Date(b.dlc))
        .find((lot) => lot.quantite >= qty && qty > 0) || null
    );
  }, [produits, selectedProduitId, quantite]);

  const handleAssigner = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const created = await apiRequest('/taches', {
        method: 'POST',
        body: JSON.stringify({
          agentId: Number(selectedAgentId),
          produitId: Number(selectedProduitId),
          quantite: Number(quantite),
        }),
      });
      setSuccess(`Mission #${created.id} assignée via FEFO (Lot #${created.lotId}).`);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-zinc-500">
        Chargement de l’espace Coach...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-zinc-900">Espace Coach</h2>
        <p className="text-sm text-zinc-500">
          Supervision des agents, assignation automatique FEFO et suivi des tâches en direct.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Liste des agents */}
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#E30613]" />
            Équipe Agents ({agents.length})
          </h3>
          <div className="space-y-2">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 border border-zinc-200"
              >
                <div>
                  <p className="font-semibold text-sm text-zinc-900">{agent.nom}</p>
                  <p className="text-xs text-zinc-500">{agent.email}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    agent.statut === 'DISPONIBLE'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-[#E30613]'
                  }`}
                >
                  {agent.statut}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Formulaire Assignation FEFO */}
        <form
          onSubmit={handleAssigner}
          className="lg:col-span-2 bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-4"
        >
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <Send className="w-4 h-4 text-[#E30613]" />
            Assigner une mission de retrait (FEFO automatique)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Agent</label>
              <select
                required
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom} ({a.statut})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Produit</label>
              <select
                required
                value={selectedProduitId}
                onChange={(e) => setSelectedProduitId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              >
                {produits.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nom} (total: {p.stockTotal})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Quantité à retirer
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantite}
                onChange={(e) => setQuantite(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              />
            </div>
          </div>

          {/* Aperçu du Lot FEFO sélectionné */}
          <div
            className={`p-3.5 rounded-lg border text-sm flex items-start gap-2.5 ${
              previewLotFefo
                ? 'bg-zinc-950 text-white border-zinc-800'
                : 'bg-red-50 text-[#E30613] border-red-200'
            }`}
          >
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#E30613]" />
            {previewLotFefo ? (
              <div>
                <p className="font-semibold">
                  Lot FEFO sélectionné automatiquement : Lot #{previewLotFefo.id}
                </p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Chambre : <strong>{previewLotFefo.chambre?.nom}</strong> • DLC la plus proche :{' '}
                  <strong>{new Date(previewLotFefo.dlc).toLocaleDateString('fr-FR')}</strong> •
                  Stock du lot : <strong>{previewLotFefo.quantite}</strong>
                </p>
              </div>
            ) : (
              <p className="font-medium">
                Aucun lot ne contient une quantité suffisante pour ce produit.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!previewLotFefo}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E30613] hover:bg-[#B8050F] text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            Envoyer la mission à l’agent
          </button>
        </form>
      </div>

      {/* Suivi des tâches en temps réel */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#E30613]" />
            Suivi des missions en direct
          </h3>
          <span className="text-xs text-zinc-500">{taches.length} tâches</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 text-zinc-600 uppercase text-xs">
              <tr>
                <th className="px-5 py-3">Mission</th>
                <th className="px-5 py-3">Agent</th>
                <th className="px-5 py-3">Lot / Chambre</th>
                <th className="px-5 py-3">Quantité</th>
                <th className="px-5 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {taches.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-zinc-500">
                    Aucune mission enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                taches.map((t) => (
                  <tr key={t.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3 font-medium text-zinc-900">{t.description}</td>
                    <td className="px-5 py-3 text-zinc-700">{t.agent?.nom}</td>
                    <td className="px-5 py-3 text-zinc-600">
                      Lot #{t.lotId} • {t.lot?.chambre?.nom}
                    </td>
                    <td className="px-5 py-3 font-bold text-zinc-900">{t.quantite}</td>
                    <td className="px-5 py-3">
                      {t.statut === 'EN_COURS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3" />
                          EN_COURS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          TERMINE
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

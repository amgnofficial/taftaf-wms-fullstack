import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Building2,
  CalendarClock,
  Layers,
  PlusCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function ManagerDashboard({ socket }) {
  const [produits, setProduits] = useState([]);
  const [chambres, setChambres] = useState([]);
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulaire nouveau produit
  const [prodNom, setProdNom] = useState('');
  const [prodCategorie, setProdCategorie] = useState('');
  const [prodSeuil, setProdSeuil] = useState(5);

  // Formulaire nouvelle chambre
  const [chambreNom, setChambreNom] = useState('');

  // Formulaire nouveau lot
  const [lotProduitId, setLotProduitId] = useState('');
  const [lotChambreId, setLotChambreId] = useState('');
  const [lotQuantite, setLotQuantite] = useState(10);
  const [lotDlc, setLotDlc] = useState('');

  const fetchData = async () => {
    try {
      const [prodsData, chambresData, lotsData] = await Promise.all([
        apiRequest('/produits'),
        apiRequest('/chambres'),
        apiRequest('/lots'),
      ]);
      setProduits(prodsData);
      setChambres(chambresData);
      setLots(lotsData);

      if (prodsData.length > 0 && !lotProduitId) {
        setLotProduitId(String(prodsData[0].id));
      }
      if (chambresData.length > 0 && !lotChambreId) {
        setLotChambreId(String(chambresData[0].id));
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

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => fetchData();
    socket.on('tache_terminee', handleRefresh);
    return () => {
      socket.off('tache_terminee', handleRefresh);
    };
  }, [socket]);

  const handleCreateProduit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/produits', {
        method: 'POST',
        body: JSON.stringify({
          nom: prodNom,
          categorie: prodCategorie,
          seuilAlerte: Number(prodSeuil),
        }),
      });
      setProdNom('');
      setProdCategorie('');
      setProdSeuil(5);
      setSuccess('Produit créé avec succès.');
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateChambre = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/chambres', {
        method: 'POST',
        body: JSON.stringify({ nom: chambreNom }),
      });
      setChambreNom('');
      setSuccess('Chambre créée avec succès.');
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateLot = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/lots', {
        method: 'POST',
        body: JSON.stringify({
          produitId: Number(lotProduitId),
          chambreId: Number(lotChambreId),
          quantite: Number(lotQuantite),
          dlc: lotDlc,
        }),
      });
      setLotQuantite(10);
      setLotDlc('');
      setSuccess('Entrée de stock (Lot) enregistrée.');
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const totalStock = produits.reduce((sum, p) => sum + p.stockTotal, 0);
  const alertesStockBas = produits.filter((p) => p.alerteStockBas);

  if (loading) {
    return (
      <div className="p-8 text-center text-zinc-500">
        Chargement de l’espace Manager...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Titre + Notifications */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900">Espace Manager</h2>
          <p className="text-sm text-zinc-500">
            Pilotage du catalogue produits, des chambres, des arrivages de lots et des alertes de stock.
          </p>
        </div>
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

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-sm">
            <span>Produits</span>
            <Boxes className="w-5 h-5 text-zinc-800" />
          </div>
          <p className="text-3xl font-extrabold text-zinc-900 mt-2">{produits.length}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-sm">
            <span>Unités en stock</span>
            <Layers className="w-5 h-5 text-zinc-800" />
          </div>
          <p className="text-3xl font-extrabold text-zinc-900 mt-2">{totalStock}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-sm">
            <span>Lots actifs</span>
            <CalendarClock className="w-5 h-5 text-zinc-800" />
          </div>
          <p className="text-3xl font-extrabold text-zinc-900 mt-2">{lots.length}</p>
        </div>

        <div
          className={`p-5 rounded-xl border shadow-sm ${
            alertesStockBas.length > 0
              ? 'bg-red-50 border-[#E30613]'
              : 'bg-white border-zinc-200'
          }`}
        >
          <div className="flex items-center justify-between text-sm">
            <span className={alertesStockBas.length > 0 ? 'text-[#E30613] font-semibold' : 'text-zinc-500'}>
              Alertes stock bas
            </span>
            <AlertTriangle
              className={`w-5 h-5 ${
                alertesStockBas.length > 0 ? 'text-[#E30613]' : 'text-zinc-400'
              }`}
            />
          </div>
          <p
            className={`text-3xl font-extrabold mt-2 ${
              alertesStockBas.length > 0 ? 'text-[#E30613]' : 'text-zinc-900'
            }`}
          >
            {alertesStockBas.length}
          </p>
        </div>
      </div>

      {/* Bannière alertes stock bas */}
      {alertesStockBas.length > 0 && (
        <div className="bg-white border-l-4 border-[#E30613] rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#E30613] font-bold text-sm mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Attention : Produits sous le seuil d’alerte</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alertesStockBas.map((p) => (
              <span
                key={p.id}
                className="text-xs font-semibold px-3 py-1 rounded-full bg-red-50 text-[#E30613] border border-red-200"
              >
                {p.nom} : {p.stockTotal} restants (seuil : {p.seuilAlerte})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Formulaires de création */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Créer un produit */}
        <form
          onSubmit={handleCreateProduit}
          className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3"
        >
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-[#E30613]" />
            Créer un produit
          </h3>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Nom</label>
            <input
              type="text"
              required
              value={prodNom}
              onChange={(e) => setProdNom(e.target.value)}
              placeholder="Ex: Lait Entier 1L"
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Catégorie</label>
            <input
              type="text"
              required
              value={prodCategorie}
              onChange={(e) => setProdCategorie(e.target.value)}
              placeholder="Ex: Produits Laitiers"
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Seuil d’alerte</label>
            <input
              type="number"
              min="1"
              required
              value={prodSeuil}
              onChange={(e) => setProdSeuil(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg bg-zinc-900 hover:bg-[#E30613] text-white text-sm font-semibold transition cursor-pointer"
          >
            Ajouter le produit
          </button>
        </form>

        {/* Enregistrer une entrée en stock (Lot) */}
        <form
          onSubmit={handleCreateLot}
          className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3"
        >
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#E30613]" />
            Enregistrer un arrivage (Lot)
          </h3>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Produit</label>
            <select
              required
              value={lotProduitId}
              onChange={(e) => setLotProduitId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#E30613]"
            >
              {produits.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Chambre</label>
            <select
              required
              value={lotChambreId}
              onChange={(e) => setLotChambreId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#E30613]"
            >
              {chambres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Quantité</label>
              <input
                type="number"
                min="1"
                required
                value={lotQuantite}
                onChange={(e) => setLotQuantite(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">DLC</label>
              <input
                type="date"
                required
                value={lotDlc}
                onChange={(e) => setLotDlc(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg bg-[#E30613] hover:bg-[#B8050F] text-white text-sm font-semibold transition cursor-pointer"
          >
            Enregistrer l’arrivage
          </button>
        </form>

        {/* Créer une chambre */}
        <form
          onSubmit={handleCreateChambre}
          className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <h3 className="font-bold text-zinc-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E30613]" />
              Zones / Chambres ({chambres.length})
            </h3>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Nouvelle chambre
              </label>
              <input
                type="text"
                required
                value={chambreNom}
                onChange={(e) => setChambreNom(e.target.value)}
                placeholder="Ex: Chambre Surgelée 2"
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-[#E30613]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {chambres.map((c) => (
                <span
                  key={c.id}
                  className="text-xs px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200"
                >
                  {c.nom}
                </span>
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg bg-zinc-900 hover:bg-[#E30613] text-white text-sm font-semibold transition cursor-pointer"
          >
            Ajouter la chambre
          </button>
        </form>
      </div>

      {/* Tableau État des Stocks par Produit */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="font-bold text-zinc-900">État des stocks par produit</h3>
          <span className="text-xs text-zinc-500">{produits.length} références</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 text-zinc-600 uppercase text-xs">
              <tr>
                <th className="px-5 py-3">Produit</th>
                <th className="px-5 py-3">Catégorie</th>
                <th className="px-5 py-3">Stock total</th>
                <th className="px-5 py-3">Seuil d’alerte</th>
                <th className="px-5 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {produits.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="px-5 py-3 font-semibold text-zinc-900">{p.nom}</td>
                  <td className="px-5 py-3 text-zinc-600">{p.categorie}</td>
                  <td className="px-5 py-3 font-bold text-zinc-900">{p.stockTotal}</td>
                  <td className="px-5 py-3 text-zinc-600">{p.seuilAlerte}</td>
                  <td className="px-5 py-3">
                    {p.alerteStockBas ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-[#E30613]">
                        Stock bas
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                        OK
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tableau Lots triés FEFO */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h3 className="font-bold text-zinc-900">
            Inventaire détaillé des lots (ordre FEFO par DLC croissante)
          </h3>
          <span className="text-xs text-zinc-500">{lots.length} lots</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 text-zinc-600 uppercase text-xs">
              <tr>
                <th className="px-5 py-3">Lot</th>
                <th className="px-5 py-3">Produit</th>
                <th className="px-5 py-3">Chambre</th>
                <th className="px-5 py-3">Quantité</th>
                <th className="px-5 py-3">DLC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {lots.map((lot) => (
                <tr key={lot.id} className="hover:bg-zinc-50">
                  <td className="px-5 py-3 font-mono text-xs text-zinc-600">#{lot.id}</td>
                  <td className="px-5 py-3 font-semibold text-zinc-900">{lot.produit?.nom}</td>
                  <td className="px-5 py-3 text-zinc-600">{lot.chambre?.nom}</td>
                  <td className="px-5 py-3 font-bold text-zinc-900">{lot.quantite}</td>
                  <td className="px-5 py-3 text-zinc-700">
                    {new Date(lot.dlc).toLocaleDateString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

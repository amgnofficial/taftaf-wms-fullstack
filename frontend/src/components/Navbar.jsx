import { LogOut, Package, Radio, ShieldCheck, Truck, Users } from 'lucide-react';

const ROLE_LABELS = {
  MANAGER: { label: 'Manager', icon: ShieldCheck, badge: 'bg-zinc-900 text-white' },
  COACH: { label: 'Coach', icon: Users, badge: 'bg-[#E30613] text-white' },
  AGENT: { label: 'Agent', icon: Truck, badge: 'bg-zinc-200 text-zinc-900' },
};

export default function Navbar({ user, socketConnected, onLogout }) {
  const roleInfo = ROLE_LABELS[user.role] || ROLE_LABELS.AGENT;
  const RoleIcon = roleInfo.icon;

  return (
    <header className="bg-zinc-950 text-white border-b-4 border-[#E30613] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#E30613] flex items-center justify-center shadow">
            <Package className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-tight text-lg">TAF-TAF</span>
              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-[#E30613] text-white">
                WMS
              </span>
            </div>
            <p className="text-xs text-zinc-400 hidden sm:block">
              Gestion d’entrepôt &amp; Traçabilité FEFO
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className={`hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
              socketConnected
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-zinc-700 bg-zinc-900 text-zinc-400'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{socketConnected ? 'Temps réel actif' : 'Hors ligne'}</span>
          </div>

          <div className="flex items-center gap-2 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <RoleIcon className="w-4 h-4 text-[#E30613]" />
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold text-white">{user.nom}</p>
              <p className="text-[11px] text-zinc-400 uppercase tracking-wider">
                {roleInfo.label}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-zinc-800 hover:bg-[#E30613] text-white transition cursor-pointer"
            title="Se déconnecter"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, BarChart3, ShieldCheck, LogOut } from 'lucide-react';
import { Loja, Perfil } from '../types';
import { StatusBadge } from './StatusBadge';

interface Props {
  perfil: Perfil;
  loja?: Loja | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export function Layout({ perfil, loja, onLogout, children }: Props) {
  const { pathname } = useLocation();
  const isSuper = perfil.role === 'super_admin';
  const isAdmin = perfil.role === 'admin' || isSuper;

  const navItems = isSuper
    ? [{ to: '/master', label: 'Master SaaS', icon: ShieldCheck }]
    : [
        { to: '/pdv', label: 'PDV', icon: ShoppingCart },
        { to: '/estoque', label: 'Estoque', icon: Package },
        ...(isAdmin
          ? [
              { to: '/despesas', label: 'Despesas', icon: Wallet },
              { to: '/dashboard', label: 'Relatórios', icon: BarChart3 },
            ]
          : []),
      ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0D0D0F] text-white">
      <aside className="hidden md:flex md:w-56 flex-col justify-between bg-[#16161A] border-r border-zinc-800 p-4">
        <div>
          <div className="mb-6">
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--cor-destaque)' }}>
              {isSuper ? 'Painel Master' : loja?.nome || 'Adega PDV'}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">{perfil.nome} ({perfil.role})</p>
          </div>
          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  pathname === to ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="space-y-3 pt-4 border-t border-zinc-800">
          <StatusBadge />
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-red-400 rounded-lg hover:bg-red-500/10"
          >
            <LogOut className="w-4 h-4" /> Sair
          </button>
        </div>
      </aside>

      <main className="flex-1 pb-20 md:pb-6 overflow-y-auto">
        <div className="md:hidden flex items-center justify-between bg-[#16161A] border-b border-zinc-800 px-4 py-3">
          <span className="font-bold text-sm" style={{ color: 'var(--cor-destaque)' }}>
            {isSuper ? 'Painel Master' : loja?.nome || 'Adega PDV'}
          </span>
          <StatusBadge />
        </div>
        <div className="p-4 md:p-6 max-w-7xl mx-auto">{children}</div>
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[#16161A] border-t border-zinc-800 flex justify-around py-2 z-40">
        {navItems.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`flex flex-col items-center gap-1 text-[11px] ${
              pathname === to ? 'text-white font-semibold' : 'text-zinc-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

import { useState } from 'react';
import { supabase } from '../../core/supabase';

interface Props {
  onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      onLoginSuccess();
    } catch (err) {
      setErro((err as Error).message || 'Erro ao entrar. Verifique email e senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D0D0F] p-4">
      <div className="w-full max-w-sm bg-[#16161A] border border-zinc-800 rounded-2xl p-6 shadow-xl">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--cor-destaque)' }}>
            Adega PDV
          </h1>
          <p className="text-xs text-zinc-400 mt-1">Acesso ao sistema de gestão e caixa</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-pink-500"
              placeholder="seu@email.com"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Senha</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-pink-500"
              placeholder="••••••••"
            />
          </div>
          {erro && <p className="text-xs text-red-400 bg-red-500/10 p-2 rounded-lg">{erro}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg font-semibold text-sm text-white transition opacity-95 hover:opacity-100"
            style={{ backgroundColor: 'var(--cor-destaque)' }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}

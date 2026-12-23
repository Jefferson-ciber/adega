import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './core/supabase';
import { localDb } from './core/db';
import { aplicarTemaLoja } from './core/theme';
import { Loja, Perfil } from './types';
import { Layout } from './components/Layout';
import { LoginPage } from './modules/auth/LoginPage';
import { PdvPage } from './modules/pdv/PdvPage';
import { EstoquePage } from './modules/estoque/EstoquePage';
import { DespesasPage } from './modules/financeiro/DespesasPage';
import { DashboardPage } from './modules/relatorios/DashboardPage';
import { MasterDashboard } from './modules/super-admin/MasterDashboard';

export default function App() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loja, setLoja] = useState<Loja | null>(null);
  const [loading, setLoading] = useState(true);

  const carregarSessao = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setPerfil(null);
        setLoja(null);
        setLoading(false);
        return;
      }

      if (navigator.onLine) {
        const { data: pData } = await supabase
          .from('perfis')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (pData) {
          setPerfil(pData as Perfil);
          await localDb.perfis.put(pData as Perfil);

          if (pData.loja_id) {
            const { data: lData } = await supabase
              .from('lojas')
              .select('*')
              .eq('id', pData.loja_id)
              .single();

            if (lData) {
              setLoja(lData as Loja);
              await localDb.lojas.put(lData as Loja);
              aplicarTemaLoja(lData.cor_destaque);
            }
          }
        }
      } else {
        const localPerfil = await localDb.perfis.get(session.user.id);
        if (localPerfil) {
          setPerfil(localPerfil);
          if (localPerfil.loja_id) {
            const localLoja = await localDb.lojas.get(localPerfil.loja_id);
            if (localLoja) {
              setLoja(localLoja);
              aplicarTemaLoja(localLoja.cor_destaque);
            }
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarSessao();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setPerfil(null);
    setLoja(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0D0D0F] text-zinc-400 text-sm">
        Carregando sistema...
      </div>
    );
  }

  if (!perfil) {
    return <LoginPage onLoginSuccess={carregarSessao} />;
  }

  return (
    <Layout perfil={perfil} loja={loja} onLogout={handleLogout}>
      <Routes>
        {perfil.role === 'super_admin' ? (
          <>
            <Route path="/master" element={<MasterDashboard />} />
            <Route path="*" element={<Navigate to="/master" replace />} />
          </>
        ) : loja ? (
          <>
            <Route path="/pdv" element={<PdvPage loja={loja} perfil={perfil} />} />
            <Route path="/estoque" element={<EstoquePage loja={loja} />} />
            {perfil.role === 'admin' && (
              <>
                <Route path="/despesas" element={<DespesasPage loja={loja} />} />
                <Route path="/dashboard" element={<DashboardPage loja={loja} />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/pdv" replace />} />
          </>
        ) : (
          <Route path="*" element={<p className="text-red-400">Usuário sem loja vinculada.</p>} />
        )}
      </Routes>
    </Layout>
  );
}

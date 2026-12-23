import { useEffect, useState } from 'react';
import { supabase } from '../../core/supabase';
import { Loja } from '../../types';
import { formatarMoeda } from '../../utils/currency';

export function MasterDashboard() {
  const [lojas, setLojas] = useState<Loja[]>([]);
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cor, setCor] = useState('#E94D7C');
  const [mensalidade, setMensalidade] = useState(99.9);

  const carregar = async () => {
    const { data } = await supabase.from('lojas').select('*').order('created_at', { ascending: false });
    if (data) setLojas(data as Loja[]);
  };

  useEffect(() => {
    carregar();
  }, []);

  const criarLoja = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('lojas').insert({
      nome,
      whatsapp,
      cor_destaque: cor,
      valor_mensalidade: mensalidade,
      status_assinatura: 'ativo',
    });
    setNome('');
    setWhatsapp('');
    carregar();
  };

  const alterarStatus = async (id: string, status: Loja['status_assinatura']) => {
    await supabase.from('lojas').update({ status_assinatura: status }).eq('id', id);
    carregar();
  };

  const mrr = lojas.filter((l) => l.status_assinatura === 'ativo').reduce((a, b) => a + Number(b.valor_mensalidade || 0), 0);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Painel Master — Gestão SaaS</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">MRR (Ativas)</p>
          <p className="text-2xl font-bold text-green-400">{formatarMoeda(mrr)}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Total de Lojas</p>
          <p className="text-2xl font-bold">{lojas.length}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Atrasadas / Bloqueadas</p>
          <p className="text-2xl font-bold text-red-400">
            {lojas.filter((l) => l.status_assinatura === 'atrasado' || l.status_assinatura === 'bloqueado').length}
          </p>
        </div>
      </div>

      <form onSubmit={criarLoja} className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-5 gap-3">
        <input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da nova loja" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input type="color" value={cor} onChange={(e) => setCor(e.target.value)} className="w-full h-10 bg-[#0D0D0F] border border-zinc-700 rounded-lg" />
        <input type="number" step="0.01" value={mensalidade} onChange={(e) => setMensalidade(Number(e.target.value))} className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg font-semibold text-sm py-2 bg-pink-600 hover:bg-pink-500">
          + Nova Loja
        </button>
      </form>

      <div className="bg-[#16161A] border border-zinc-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-white/5 text-zinc-400 text-xs">
            <tr>
              <th className="p-3">Loja</th>
              <th className="p-3">Mensalidade</th>
              <th className="p-3">Status</th>
              <th className="p-3">Último Acesso</th>
              <th className="p-3">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {lojas.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-medium">{l.nome}</td>
                <td className="p-3">{formatarMoeda(Number(l.valor_mensalidade || 0))}</td>
                <td className="p-3 uppercase text-xs font-bold">{l.status_assinatura}</td>
                <td className="p-3 text-xs text-zinc-400">
                  {l.ultimo_acesso ? new Date(l.ultimo_acesso).toLocaleString('pt-BR') : 'Nunca'}
                </td>
                <td className="p-3 space-x-2 text-xs">
                  <button onClick={() => alterarStatus(l.id, 'ativo')} className="text-green-400 hover:underline">Ativar</button>
                  <button onClick={() => alterarStatus(l.id, 'atrasado')} className="text-yellow-400 hover:underline">Atrasado</button>
                  <button onClick={() => alterarStatus(l.id, 'bloqueado')} className="text-red-400 hover:underline">Bloquear</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

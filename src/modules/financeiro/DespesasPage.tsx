import { useEffect, useState } from 'react';
import { localDb } from '../../core/db';
import { sincronizarFila } from '../../core/syncEngine';
import { Despesa, Loja } from '../../types';
import { formatarMoeda } from '../../utils/currency';
import { gerarUUID } from '../../utils/uuid';

interface Props {
  loja: Loja;
}

export function DespesasPage({ loja }: Props) {
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState('Reposição');
  const [valor, setValor] = useState(0);

  const carregar = async () => {
    setDespesas(await localDb.despesas.where('loja_id').equals(loja.id).toArray());
  };

  useEffect(() => {
    carregar();
  }, [loja.id]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const nova: Despesa = {
      id: gerarUUID(),
      loja_id: loja.id,
      descricao,
      categoria,
      valor,
      data_despesa: new Date().toISOString().split('T')[0],
    };
    await localDb.despesas.put(nova);
    await localDb.sync_queue.add({ tipo: 'despesa', payload: nova as unknown as Record<string, unknown>, criado_em: new Date().toISOString(), tentativas: 0 });
    if (navigator.onLine) sincronizarFila(loja.id);
    setDescricao('');
    setValor(0);
    carregar();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Despesas da Loja</h2>
      <form onSubmit={salvar} className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input required value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descrição (ex: Gelo, Luz)" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm">
          <option>Reposição</option>
          <option>Aluguel/Contas</option>
          <option>Gelo/Conveniência</option>
          <option>Outros</option>
        </select>
        <input type="number" step="0.01" required value={valor} onChange={(e) => setValor(Number(e.target.value))} placeholder="Valor R$" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg font-semibold text-sm py-2" style={{ backgroundColor: 'var(--cor-destaque)' }}>
          Registrar Despesa
        </button>
      </form>

      <div className="bg-[#16161A] border border-zinc-800 rounded-xl divide-y divide-zinc-800">
        {despesas.map((d) => (
          <div key={d.id} className="p-3 flex justify-between items-center text-sm">
            <div>
              <p className="font-medium">{d.descricao}</p>
              <p className="text-xs text-zinc-400">{d.categoria} • {d.data_despesa}</p>
            </div>
            <span className="font-bold text-red-400">- {formatarMoeda(d.valor)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

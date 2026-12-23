import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { supabase } from '../../core/supabase';
import { localDb } from '../../core/db';
import { Loja, Produto } from '../../types';
import { formatarMoeda } from '../../utils/currency';
import { gerarUUID } from '../../utils/uuid';

interface Props {
  loja: Loja;
}

export function EstoquePage({ loja }: Props) {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('Cervejas');
  const [codigo, setCodigo] = useState('');
  const [custo, setCusto] = useState(0);
  const [venda, setVenda] = useState(0);
  const [estoque, setEstoque] = useState(0);

  const carregar = async () => {
    const locais = await localDb.produtos.where('loja_id').equals(loja.id).toArray();
    setProdutos(locais);
  };

  useEffect(() => {
    carregar();
  }, [loja.id]);

  const salvarProduto = async (e: React.FormEvent) => {
    e.preventDefault();
    const novo: Produto = {
      id: gerarUUID(),
      loja_id: loja.id,
      nome,
      categoria,
      codigo_barras: codigo || undefined,
      preco_custo: custo,
      preco_venda: venda,
      estoque_atual: estoque,
      estoque_minimo: 5,
      ativo: true,
    };

    await localDb.produtos.put(novo);
    if (navigator.onLine) {
      await supabase.from('produtos').upsert(novo);
    }
    setNome('');
    setCodigo('');
    setCusto(0);
    setVenda(0);
    setEstoque(0);
    carregar();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Controle de Estoque</h2>

      <form onSubmit={salvarProduto} className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-3">
        <input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do produto" className="sm:col-span-2 bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Cód. Barras" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input type="number" step="0.01" required value={custo} onChange={(e) => setCusto(Number(e.target.value))} placeholder="Custo R$" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input type="number" step="0.01" required value={venda} onChange={(e) => setVenda(Number(e.target.value))} placeholder="Venda R$" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <input type="number" required value={estoque} onChange={(e) => setEstoque(Number(e.target.value))} placeholder="Qtd" className="bg-[#0D0D0F] border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="sm:col-span-6 flex items-center justify-center gap-2 py-2 rounded-lg font-semibold text-sm" style={{ backgroundColor: 'var(--cor-destaque)' }}>
          <Plus className="w-4 h-4" /> Adicionar Produto
        </button>
      </form>

      <div className="bg-[#16161A] border border-zinc-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-white/5 text-zinc-400 text-xs">
            <tr>
              <th className="p-3">Produto</th>
              <th className="p-3">Categoria</th>
              <th className="p-3">Custo</th>
              <th className="p-3">Venda</th>
              <th className="p-3">Estoque</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {produtos.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.nome}</td>
                <td className="p-3 text-zinc-400">{p.categoria}</td>
                <td className="p-3">{formatarMoeda(p.preco_custo)}</td>
                <td className="p-3 text-green-400 font-semibold">{formatarMoeda(p.preco_venda)}</td>
                <td className={`p-3 font-bold ${p.estoque_atual <= p.estoque_minimo ? 'text-red-400' : 'text-white'}`}>
                  {p.estoque_atual}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

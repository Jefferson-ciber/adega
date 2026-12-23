import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { localDb } from '../../core/db';
import { Despesa, Loja, Venda } from '../../types';
import { formatarMoeda } from '../../utils/currency';

interface Props {
  loja: Loja;
}

export function DashboardPage({ loja }: Props) {
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [despesas, setDespesas] = useState<Despesa[]>([]);

  useEffect(() => {
    localDb.vendas.where('loja_id').equals(loja.id).toArray().then(setVendas);
    localDb.despesas.where('loja_id').equals(loja.id).toArray().then(setDespesas);
  }, [loja.id]);

  const faturamento = vendas.reduce((a, b) => a + b.total, 0);
  const totalDespesas = despesas.reduce((a, b) => a + b.valor, 0);
  const lucroLiquido = faturamento - totalDespesas;

  const exportarCsv = () => {
    const linhas = ['ID,Data,Total,Pagamento'];
    vendas.forEach((v) => linhas.push(`${v.id},${v.criado_em},${v.total},${v.forma_pagamento}`));
    const blob = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${loja.nome.replace(/\s+/g, '-')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Resumo Executivo</h2>
        <button onClick={exportarCsv} className="flex items-center gap-2 text-xs px-3 py-2 bg-[#16161A] border border-zinc-700 rounded-lg">
          <Download className="w-4 h-4" /> Exportar CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Faturamento</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{formatarMoeda(faturamento)}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Despesas</p>
          <p className="text-2xl font-bold text-red-400 mt-1">{formatarMoeda(totalDespesas)}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Saldo (Lucro Estimado)</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--cor-destaque)' }}>{formatarMoeda(lucroLiquido)}</p>
        </div>
      </div>
    </div>
  );
}

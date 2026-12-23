import { useEffect, useMemo, useState } from 'react';
import { Download, Calendar, TrendingUp, ShoppingBag, CreditCard } from 'lucide-react';
import { localDb } from '../../core/db';
import { Despesa, FormaPagamento, Loja, Venda } from '../../types';
import { formatarMoeda } from '../../utils/currency';

interface Props {
  loja: Loja;
}

type FiltroRapido = 'hoje' | 'ontem' | '7dias' | 'mes' | 'mes_passado' | 'tudo' | 'custom';

function formatarInputData(date: Date): string {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function DashboardPage({ loja }: Props) {
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [despesas, setDespesas] = useState<Despesa[]>([]);

  const hojeStr = formatarInputData(new Date());
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('mes');
  const [dataInicio, setDataInicio] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return formatarInputData(d);
  });
  const [dataFim, setDataFim] = useState(hojeStr);
  const [filtroPagamento, setFiltroPagamento] = useState<'todos' | FormaPagamento>('todos');

  useEffect(() => {
    localDb.vendas.where('loja_id').equals(loja.id).toArray().then(setVendas);
    localDb.despesas.where('loja_id').equals(loja.id).toArray().then(setDespesas);
  }, [loja.id]);

  const aplicarFiltroRapido = (tipo: FiltroRapido) => {
    setFiltroRapido(tipo);
    const agora = new Date();
    if (tipo === 'hoje') {
      const h = formatarInputData(agora);
      setDataInicio(h);
      setDataFim(h);
    } else if (tipo === 'ontem') {
      const o = new Date(agora);
      o.setDate(o.getDate() - 1);
      const oStr = formatarInputData(o);
      setDataInicio(oStr);
      setDataFim(oStr);
    } else if (tipo === '7dias') {
      const s = new Date(agora);
      s.setDate(s.getDate() - 6);
      setDataInicio(formatarInputData(s));
      setDataFim(formatarInputData(agora));
    } else if (tipo === 'mes') {
      const m = new Date(agora.getFullYear(), agora.getMonth(), 1);
      setDataInicio(formatarInputData(m));
      setDataFim(formatarInputData(agora));
    } else if (tipo === 'mes_passado') {
      const ini = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
      const fim = new Date(agora.getFullYear(), agora.getMonth(), 0);
      setDataInicio(formatarInputData(ini));
      setDataFim(formatarInputData(fim));
    }
  };

  const vendasFiltradas = useMemo(() => {
    return vendas
      .filter((v) => {
        if (filtroPagamento !== 'todos' && v.forma_pagamento !== filtroPagamento) {
          return false;
        }
        if (filtroRapido === 'tudo') return true;
        const dataVenda = v.criado_em.slice(0, 10);
        if (dataInicio && dataVenda < dataInicio) return false;
        if (dataFim && dataVenda > dataFim) return false;
        return true;
      })
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }, [vendas, filtroRapido, dataInicio, dataFim, filtroPagamento]);

  const despesasFiltradas = useMemo(() => {
    return despesas.filter((d) => {
      if (filtroRapido === 'tudo') return true;
      const rawData = (d as Despesa & { criado_em?: string; data?: string }).criado_em ||
        (d as Despesa & { criado_em?: string; data?: string }).data ||
        '';
      if (!rawData) return true;
      const dataDespesa = rawData.slice(0, 10);
      if (dataInicio && dataDespesa < dataInicio) return false;
      if (dataFim && dataDespesa > dataFim) return false;
      return true;
    });
  }, [despesas, filtroRapido, dataInicio, dataFim]);

  const faturamento = vendasFiltradas.reduce((a, b) => a + b.total, 0);
  const totalDespesas = despesasFiltradas.reduce((a, b) => a + b.valor, 0);
  const lucroLiquido = faturamento - totalDespesas;
  const qtdVendas = vendasFiltradas.length;
  const ticketMedio = qtdVendas > 0 ? faturamento / qtdVendas : 0;

  const porPagamento = useMemo(() => {
    const mapa: Record<FormaPagamento, { total: number; qtd: number }> = {
      pix: { total: 0, qtd: 0 },
      dinheiro: { total: 0, qtd: 0 },
      debito: { total: 0, qtd: 0 },
      credito: { total: 0, qtd: 0 },
    };
    vendasFiltradas.forEach((v) => {
      if (mapa[v.forma_pagamento]) {
        mapa[v.forma_pagamento].total += v.total;
        mapa[v.forma_pagamento].qtd += 1;
      }
    });
    return mapa;
  }, [vendasFiltradas]);

  const exportarCsv = () => {
    const linhas = ['ID,Data,Subtotal,Desconto,Total,Pagamento'];
    vendasFiltradas.forEach((v) => {
      const dataFormatada = new Date(v.criado_em).toLocaleString('pt-BR').replace(',', '');
      linhas.push(`${v.id},${dataFormatada},${v.subtotal},${v.desconto},${v.total},${v.forma_pagamento}`);
    });
    const blob = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${loja.nome.replace(/\s+/g, '-')}-${dataInicio}_a_${dataFim}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const labelForma: Record<FormaPagamento, string> = {
    pix: 'Pix',
    dinheiro: 'Dinheiro',
    debito: 'Débito',
    credito: 'Crédito',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Resumo Executivo</h2>
          <p className="text-xs text-zinc-400">
            {filtroRapido === 'tudo'
              ? 'Exibindo todo o histórico'
              : `Período: ${dataInicio.split('-').reverse().join('/')} até ${dataFim.split('-').reverse().join('/')}`}
          </p>
        </div>
        <button
          onClick={exportarCsv}
          className="flex items-center justify-center gap-2 text-xs px-3 py-2 bg-[#16161A] border border-zinc-700 hover:border-pink-500 rounded-lg transition"
        >
          <Download className="w-4 h-4" /> Exportar CSV ({qtdVendas})
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-[#16161A] border border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['hoje', 'Hoje'],
              ['ontem', 'Ontem'],
              ['7dias', 'Últimos 7 dias'],
              ['mes', 'Este mês'],
              ['mes_passado', 'Mês passado'],
              ['tudo', 'Tudo'],
            ] as [FiltroRapido, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => aplicarFiltroRapido(id)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                filtroRapido === id
                  ? 'border-pink-500 bg-pink-500/20 text-white font-semibold'
                  : 'border-zinc-700 bg-[#0D0D0F] text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
          <label className="text-zinc-400">
            <span className="flex items-center gap-1 mb-1">
              <Calendar className="w-3.5 h-3.5" /> Data inicial
            </span>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => {
                setDataInicio(e.target.value);
                setFiltroRapido('custom');
              }}
              className="w-full bg-[#0D0D0F] border border-zinc-700 rounded-lg px-2.5 py-2 text-white"
            />
          </label>
          <label className="text-zinc-400">
            <span className="flex items-center gap-1 mb-1">
              <Calendar className="w-3.5 h-3.5" /> Data final
            </span>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => {
                setDataFim(e.target.value);
                setFiltroRapido('custom');
              }}
              className="w-full bg-[#0D0D0F] border border-zinc-700 rounded-lg px-2.5 py-2 text-white"
            />
          </label>
          <label className="text-zinc-400">
            <span className="flex items-center gap-1 mb-1">
              <CreditCard className="w-3.5 h-3.5" /> Forma de pagamento
            </span>
            <select
              value={filtroPagamento}
              onChange={(e) => setFiltroPagamento(e.target.value as 'todos' | FormaPagamento)}
              className="w-full bg-[#0D0D0F] border border-zinc-700 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="todos">Todas</option>
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="debito">Débito</option>
              <option value="credito">Crédito</option>
            </select>
          </label>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Faturamento</p>
          <p className="text-xl font-bold text-green-400 mt-1">{formatarMoeda(faturamento)}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Despesas</p>
          <p className="text-xl font-bold text-red-400 mt-1">{formatarMoeda(totalDespesas)}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400">Saldo (Lucro Estimado)</p>
          <p className="text-xl font-bold mt-1" style={{ color: 'var(--cor-destaque)' }}>
            {formatarMoeda(lucroLiquido)}
          </p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <ShoppingBag className="w-3.5 h-3.5" /> Qtd. de Vendas
          </p>
          <p className="text-xl font-bold text-white mt-1">{qtdVendas}</p>
        </div>
        <div className="bg-[#16161A] border border-zinc-800 p-4 rounded-xl">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Ticket Médio
          </p>
          <p className="text-xl font-bold text-cyan-400 mt-1">{formatarMoeda(ticketMedio)}</p>
        </div>
      </div>

      {/* Quebra por Forma de Pagamento */}
      <div className="bg-[#16161A] border border-zinc-800 rounded-xl p-4">
        <h3 className="text-sm font-bold mb-3">Recebimentos por Forma de Pagamento</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['pix', 'dinheiro', 'debito', 'credito'] as FormaPagamento[]).map((fp) => {
            const info = porPagamento[fp];
            const pct = faturamento > 0 ? Math.round((info.total / faturamento) * 100) : 0;
            return (
              <div key={fp} className="bg-[#0D0D0F] border border-zinc-800 rounded-lg p-3">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{labelForma[fp]}</span>
                  <span>{pct}%</span>
                </div>
                <p className="text-base font-bold text-white mt-1">{formatarMoeda(info.total)}</p>
                <p className="text-[11px] text-zinc-500">{info.qtd} venda(s)</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Histórico de Vendas */}
      <div className="bg-[#16161A] border border-zinc-800 rounded-xl p-4">
        <h3 className="text-sm font-bold mb-3">Histórico de Vendas ({qtdVendas})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-2 pr-4">Data / Hora</th>
                <th className="py-2 pr-4">Pagamento</th>
                <th className="py-2 pr-4 text-right">Subtotal</th>
                <th className="py-2 pr-4 text-right">Desconto</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {vendasFiltradas.map((v) => (
                <tr key={v.id} className="hover:bg-[#0D0D0F]/60">
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    {new Date(v.criado_em).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-2.5 pr-4 uppercase">{labelForma[v.forma_pagamento]}</td>
                  <td className="py-2.5 pr-4 text-right text-zinc-400">{formatarMoeda(v.subtotal)}</td>
                  <td className="py-2.5 pr-4 text-right text-red-400">{formatarMoeda(v.desconto)}</td>
                  <td className="py-2.5 text-right font-bold text-green-400">{formatarMoeda(v.total)}</td>
                </tr>
              ))}
              {vendasFiltradas.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    Nenhuma venda encontrada para o período selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
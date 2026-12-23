import { useEffect, useRef, useState } from 'react';
import { Search, Trash2, Printer } from 'lucide-react';
import { localDb } from '../../core/db';
import { sincronizarFila } from '../../core/syncEngine';
import { FormaPagamento, ItemVenda, Loja, Perfil, Produto, Venda } from '../../types';
import { formatarMoeda } from '../../utils/currency';
import { gerarUUID } from '../../utils/uuid';
import { ReceiptPrint } from './ReceiptPrint';

interface Props {
  loja: Loja;
  perfil: Perfil;
}

export function PdvPage({ loja, perfil }: Props) {
  const [busca, setBusca] = useState('');
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carrinho, setCarrinho] = useState<{ produto: Produto; qtd: number }[]>([]);
  const [desconto, setDesconto] = useState(0);
  const [forma, setForma] = useState<FormaPagamento>('pix');
  const [recebido, setRecebido] = useState<number>(0);
  const [ultimaVenda, setUltimaVenda] = useState<{ venda: Venda; itens: ItemVenda[] } | null>(null);

  // Controle de navegação por teclado
  const [indiceSelecionado, setIndiceSelecionado] = useState(0);
  const buscaInputRef = useRef<HTMLInputElement>(null);
  const formaSelectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    localDb.produtos.where('loja_id').equals(loja.id).toArray().then(setProdutos);
  }, [loja.id]);

  // Sempre que a busca mudar, volta o destaque para o primeiro produto
  useEffect(() => {
    setIndiceSelecionado(0);
  }, [busca]);

  const filtrados = produtos.filter(
    (p) =>
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (p.codigo_barras && p.codigo_barras.includes(busca))
  );

  const adicionar = (produto: Produto) => {
    setCarrinho((prev) => {
      const idx = prev.findIndex((i) => i.produto.id === produto.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qtd: copy[idx].qtd + 1 };
        return copy;
      }
      return [...prev, { produto, qtd: 1 }];
    });
  };

  const subtotal = carrinho.reduce((acc, i) => acc + i.produto.preco_venda * i.qtd, 0);
  const total = Math.max(0, subtotal - desconto);
  const troco = forma === 'dinheiro' ? Math.max(0, recebido - total) : 0;

  const finalizarVenda = async () => {
    if (carrinho.length === 0) return;
    const vendaId = gerarUUID();
    const agora = new Date().toISOString();

    const venda: Venda = {
      id: vendaId,
      loja_id: loja.id,
      usuario_id: perfil.id,
      subtotal,
      desconto,
      total,
      forma_pagamento: forma,
      valor_recebido: forma === 'dinheiro' ? recebido : total,
      troco,
      criado_em: agora,
    };

    const itens: ItemVenda[] = carrinho.map((i) => ({
      id: gerarUUID(),
      loja_id: loja.id,
      venda_id: vendaId,
      produto_id: i.produto.id,
      nome_produto: i.produto.nome,
      quantidade: i.qtd,
      custo_unitario: i.produto.preco_custo,
      preco_unitario: i.produto.preco_venda,
      subtotal: i.produto.preco_venda * i.qtd,
    }));

    await localDb.vendas.put(venda);
    await localDb.sync_queue.add({ tipo: 'venda', payload: { venda, itens }, criado_em: agora, tentativas: 0 });

    for (const i of carrinho) {
      await localDb.produtos.update(i.produto.id, {
        estoque_atual: Math.max(0, i.produto.estoque_atual - i.qtd),
      });
    }

    setProdutos(await localDb.produtos.where('loja_id').equals(loja.id).toArray());
    setUltimaVenda({ venda, itens });
    setCarrinho([]);
    setDesconto(0);
    setRecebido(0);
    buscaInputRef.current?.focus();

    if (navigator.onLine) {
      sincronizarFila(loja.id);
    }
    setTimeout(() => window.print(), 200);
  };

  // Navegação por teclado dentro do campo de busca (setas + Enter + Esc)
  const handleBuscaKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setBusca('');
      setIndiceSelecionado(0);
      return;
    }

    if (filtrados.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev + 1) % filtrados.length);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev === 0 ? filtrados.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const codigoMatch = filtrados.find(
        (p) => p.codigo_barras && p.codigo_barras.trim() === busca.trim()
      );
      const produtoAlvo = codigoMatch || filtrados[indiceSelecionado];

      if (produtoAlvo) {
        adicionar(produtoAlvo);
        setBusca('');
        setIndiceSelecionado(0);
        buscaInputRef.current?.focus();
      }
    }
  };

  // Atalhos globais de balcão (F2, F4, F9 / Ctrl+Enter)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        buscaInputRef.current?.focus();
        buscaInputRef.current?.select();
      } else if (e.key === 'F4') {
        e.preventDefault();
        formaSelectRef.current?.focus();
      } else if (e.key === 'F9' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        if (carrinho.length > 0) {
          finalizarVenda();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [carrinho, desconto, forma, recebido, loja.id, perfil.id]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
          <input
            ref={buscaInputRef}
            type="text"
            autoFocus
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={handleBuscaKeyDown}
            placeholder="Buscar produto por nome ou código de barras... (F2)"
            className="w-full bg-[#16161A] border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:border-pink-500"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filtrados.map((p, index) => (
            <button
              key={p.id}
              onClick={() => {
                adicionar(p);
                buscaInputRef.current?.focus();
              }}
              className={`text-left bg-[#16161A] border p-3 rounded-xl transition ${
                index === indiceSelecionado
                  ? 'border-pink-500 bg-pink-500/10 ring-1 ring-pink-500'
                  : 'border-zinc-800 hover:border-pink-500/60'
              }`}
            >
              <p className="text-sm font-medium truncate">{p.nome}</p>
              <p className="text-xs text-zinc-400">{p.categoria}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="font-bold text-sm text-green-400">{formatarMoeda(p.preco_venda)}</span>
                <span className={`text-[11px] ${p.estoque_atual <= p.estoque_minimo ? 'text-red-400' : 'text-zinc-400'}`}>
                  Est: {p.estoque_atual}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#16161A] border border-zinc-800 rounded-2xl p-4 flex flex-col justify-between h-fit sticky top-4">
        <div>
          <h2 className="font-bold text-base mb-3">Carrinho</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {carrinho.map((item) => (
              <div key={item.produto.id} className="flex items-center justify-between text-xs bg-[#0D0D0F] p-2 rounded-lg">
                <div>
                  <p className="font-medium">{item.qtd}x {item.produto.nome}</p>
                  <p className="text-zinc-400">{formatarMoeda(item.produto.preco_venda * item.qtd)}</p>
                </div>
                <button
                  onClick={() => setCarrinho((prev) => prev.filter((i) => i.produto.id !== item.produto.id))}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {carrinho.length === 0 && <p className="text-xs text-zinc-500 text-center py-6">Nenhum item no carrinho</p>}
          </div>
        </div>

        <div className="space-y-3 mt-4 pt-4 border-t border-zinc-800">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>
              Desconto (R$)
              <input
                type="number"
                min={0}
                value={desconto}
                onChange={(e) => setDesconto(Number(e.target.value))}
                className="w-full mt-1 bg-[#0D0D0F] border border-zinc-700 rounded px-2 py-1.5"
              />
            </label>
            <label>
              Pagamento (F4)
              <select
                ref={formaSelectRef}
                value={forma}
                onChange={(e) => setForma(e.target.value as FormaPagamento)}
                className="w-full mt-1 bg-[#0D0D0F] border border-zinc-700 rounded px-2 py-1.5"
              >
                <option value="pix">Pix</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="debito">Débito</option>
                <option value="credito">Crédito</option>
              </select>
            </label>
          </div>

          {forma === 'dinheiro' && (
            <label className="block text-xs">
              Valor Recebido (Troco: {formatarMoeda(troco)})
              <input
                type="number"
                min={0}
                value={recebido}
                onChange={(e) => setRecebido(Number(e.target.value))}
                className="w-full mt-1 bg-[#0D0D0F] border border-zinc-700 rounded px-2 py-1.5"
              />
            </label>
          )}

          <div className="flex justify-between text-base font-bold pt-1">
            <span>Total</span>
            <span className="text-green-400">{formatarMoeda(total)}</span>
          </div>

          <button
            onClick={finalizarVenda}
            disabled={carrinho.length === 0}
            className="w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ backgroundColor: 'var(--cor-destaque)' }}
          >
            <Printer className="w-4 h-4" /> Finalizar e Imprimir (F9)
          </button>
        </div>
      </div>

      {ultimaVenda && (
        <div className="hidden print:block">
          <ReceiptPrint loja={loja} venda={ultimaVenda.venda} itens={ultimaVenda.itens} />
        </div>
      )}
    </div>
  );
}
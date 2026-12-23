import { Loja, Venda, ItemVenda } from '../../types';

interface Props {
  loja: Loja;
  venda: Venda;
  itens: ItemVenda[];
}

export function ReceiptPrint({ loja, venda, itens }: Props) {
  return (
    <div id="cupom-termico" className={loja.largura_bobina === 58 ? 'max-w-[58mm]' : 'max-w-[80mm]'}>
      <div className="text-center border-b border-dashed border-black pb-2 mb-2">
        <h2 className="font-bold text-sm uppercase">{loja.nome}</h2>
        {loja.whatsapp && <p>WhatsApp: {loja.whatsapp}</p>}
        {loja.endereco && <p>{loja.endereco}</p>}
        <p className="mt-1 text-[11px]">{new Date(venda.criado_em).toLocaleString('pt-BR')}</p>
      </div>
      <div className="border-b border-dashed border-black pb-2 mb-2">
        {itens.map((item) => (
          <div key={item.id} className="flex justify-between text-[11px] mb-1">
            <span>{item.quantidade}x {item.nome_produto}</span>
            <span>R$ {item.subtotal.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <div className="text-[11px] space-y-1">
        <div className="flex justify-between"><span>Subtotal:</span><span>R$ {venda.subtotal.toFixed(2)}</span></div>
        {venda.desconto > 0 && (
          <div className="flex justify-between"><span>Desconto:</span><span>- R$ {venda.desconto.toFixed(2)}</span></div>
        )}
        <div className="flex justify-between font-bold text-xs pt-1 border-t border-black">
          <span>TOTAL:</span><span>R$ {venda.total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between pt-1">
          <span>Pagamento:</span><span className="uppercase">{venda.forma_pagamento}</span>
        </div>
        {venda.troco ? (
          <div className="flex justify-between"><span>Troco:</span><span>R$ {venda.troco.toFixed(2)}</span></div>
        ) : null}
      </div>
      <p className="text-center text-[10px] mt-3 border-t border-dashed border-black pt-2">{loja.mensagem_cupom}</p>
    </div>
  );
}

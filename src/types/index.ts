export type UserRole = 'super_admin' | 'admin' | 'caixa';
export type StatusAssinatura = 'trial' | 'ativo' | 'atrasado' | 'bloqueado';
export type FormaPagamento = 'dinheiro' | 'pix' | 'debito' | 'credito';

export interface Loja {
  id: string;
  nome: string;
  whatsapp?: string;
  endereco?: string;
  cor_destaque: string;
  largura_bobina: 58 | 80;
  mensagem_cupom: string;
  status_assinatura: StatusAssinatura;
  plano: string;
  valor_mensalidade: number;
  dia_vencimento: number;
  proximo_vencimento: string;
  ultimo_acesso?: string;
  versao_app?: string;
}

export interface Perfil {
  id: string;
  loja_id?: string;
  nome: string;
  role: UserRole;
  pin_hash?: string;
}

export interface Produto {
  id: string;
  loja_id: string;
  codigo_barras?: string;
  nome: string;
  categoria: string;
  preco_custo: number;
  preco_venda: number;
  estoque_atual: number;
  estoque_minimo: number;
  ativo: boolean;
}

export interface ItemVenda {
  id: string;
  loja_id: string;
  venda_id: string;
  produto_id?: string;
  nome_produto: string;
  quantidade: number;
  custo_unitario: number;
  preco_unitario: number;
  subtotal: number;
}

export interface Venda {
  id: string;
  loja_id: string;
  usuario_id?: string;
  numero_venda?: number;
  subtotal: number;
  desconto: number;
  total: number;
  forma_pagamento: FormaPagamento;
  valor_recebido?: number;
  troco?: number;
  criado_em: string;
}

export interface Despesa {
  id: string;
  loja_id: string;
  descricao: string;
  categoria: string;
  valor: number;
  data_despesa: string;
}

export interface SyncQueueItem {
  id?: number;
  tipo: 'venda' | 'despesa' | 'produto_update';
  payload: Record<string, unknown>;
  criado_em: string;
  tentativas: number;
}

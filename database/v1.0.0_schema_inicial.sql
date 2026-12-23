create extension if not exists "pgcrypto";

create table if not exists public.lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text,
  endereco text,
  cor_destaque text default '#E94D7C',
  largura_bobina integer default 80 check (largura_bobina in (58, 80)),
  mensagem_cupom text default 'Cupom não fiscal - Obrigado pela preferência!',
  ativo boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  loja_id uuid references public.lojas(id) on delete cascade,
  nome text not null,
  role text not null check (role in ('super_admin', 'admin', 'caixa')),
  pin_hash text,
  created_at timestamptz default now()
);

create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas(id) on delete cascade,
  codigo_barras text,
  nome text not null,
  categoria text not null default 'Geral',
  preco_custo numeric(10,2) not null default 0,
  preco_venda numeric(10,2) not null,
  estoque_atual integer not null default 0,
  estoque_minimo integer not null default 5,
  ativo boolean default true,
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

create table if not exists public.vendas (
  id uuid primary key,
  loja_id uuid not null references public.lojas(id) on delete cascade,
  usuario_id uuid references public.perfis(id),
  numero_venda serial,
  subtotal numeric(10,2) not null,
  desconto numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  forma_pagamento text not null check (forma_pagamento in ('dinheiro', 'pix', 'debito', 'credito')),
  valor_recebido numeric(10,2),
  troco numeric(10,2) default 0,
  criado_em timestamptz not null default now(),
  sincronizado_em timestamptz default now()
);

create table if not exists public.itens_venda (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas(id) on delete cascade,
  venda_id uuid not null references public.vendas(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  nome_produto text not null,
  quantidade integer not null,
  custo_unitario numeric(10,2) not null,
  preco_unitario numeric(10,2) not null,
  subtotal numeric(10,2) not null
);

create table if not exists public.despesas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas(id) on delete cascade,
  descricao text not null,
  categoria text not null,
  valor numeric(10,2) not null,
  data_despesa date not null default current_date,
  created_at timestamptz default now()
);

create index if not exists idx_produtos_loja on public.produtos(loja_id);
create index if not exists idx_produtos_barcode on public.produtos(loja_id, codigo_barras);
create index if not exists idx_vendas_loja_data on public.vendas(loja_id, criado_em);
create index if not exists idx_despesas_loja_data on public.despesas(loja_id, data_despesa);

alter table public.lojas enable row level security;
alter table public.perfis enable row level security;
alter table public.produtos enable row level security;
alter table public.vendas enable row level security;
alter table public.itens_venda enable row level security;
alter table public.despesas enable row level security;

create or replace function public.minha_loja_id()
returns uuid language sql stable security definer as $$
  select loja_id from public.perfis where id = auth.uid() limit 1;
$$;

create policy "Ver propria loja" on public.lojas for select using (id = public.minha_loja_id());
create policy "Atualizar propria loja" on public.lojas for update using (id = public.minha_loja_id());
create policy "Ver proprio perfil e colegas" on public.perfis for select using (loja_id = public.minha_loja_id() or id = auth.uid());
create policy "Acesso produtos da loja" on public.produtos for all using (loja_id = public.minha_loja_id());
create policy "Acesso vendas da loja" on public.vendas for all using (loja_id = public.minha_loja_id());
create policy "Acesso itens_venda da loja" on public.itens_venda for all using (loja_id = public.minha_loja_id());
create policy "Acesso despesas da loja" on public.despesas for all using (loja_id = public.minha_loja_id());

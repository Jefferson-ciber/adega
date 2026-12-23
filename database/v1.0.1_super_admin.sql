alter table public.lojas
  add column if not exists status_assinatura text not null default 'trial'
    check (status_assinatura in ('trial', 'ativo', 'atrasado', 'bloqueado')),
  add column if not exists plano text not null default 'mensal',
  add column if not exists valor_mensalidade numeric(10,2) not null default 99.90,
  add column if not exists dia_vencimento integer not null default 10 check (dia_vencimento between 1 and 28),
  add column if not exists proximo_vencimento date default (current_date + interval '7 days'),
  add column if not exists ultimo_acesso timestamptz,
  add column if not exists versao_app text default '1.2.0';

create table if not exists public.mensalidades (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas(id) on delete cascade,
  referencia text not null,
  valor numeric(10,2) not null,
  vencimento date not null,
  pago_em timestamptz,
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'atrasado', 'cancelado')),
  metodo_pagamento text,
  observacao text,
  created_at timestamptz default now()
);

alter table public.mensalidades enable row level security;

create or replace function public.sou_super_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.perfis where id = auth.uid() and role = 'super_admin'
  );
$$;

create policy "Super Admin gerencia todas as lojas" on public.lojas for all using (public.sou_super_admin());
create policy "Super Admin gerencia todos os perfis" on public.perfis for all using (public.sou_super_admin());
create policy "Super Admin gerencia mensalidades" on public.mensalidades for all using (public.sou_super_admin());
create policy "Loja ve suas proprias mensalidades" on public.mensalidades for select using (loja_id = public.minha_loja_id());

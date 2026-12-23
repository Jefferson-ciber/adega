-- Trigger para baixa automática de estoque ao inserir item_venda
create or replace function public.baixar_estoque_venda()
returns trigger language plpgsql security definer as $$
begin
  if new.produto_id is not null then
    update public.produtos
    set estoque_atual = greatest(0, estoque_atual - new.quantidade),
        updated_at = now()
    where id = new.produto_id and loja_id = new.loja_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_baixar_estoque_venda on public.itens_venda;
create trigger trg_baixar_estoque_venda
after insert on public.itens_venda
for each row execute function public.baixar_estoque_venda();

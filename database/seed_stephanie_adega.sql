insert into public.lojas (
  nome, whatsapp, cor_destaque, largura_bobina,
  status_assinatura, plano, valor_mensalidade, dia_vencimento, proximo_vencimento
) values (
  'Stephanie Adega', '11933540000', '#E94D7C', 80,
  'ativo', 'mensal', 99.90, 10, current_date + interval '30 days'
);

import { supabase } from './supabase';
import { localDb } from './db';

export async function sincronizarFila(lojaId: string): Promise<{ enviadas: number; erro?: string }> {
  if (!navigator.onLine) return { enviadas: 0 };

  const pendentes = await localDb.sync_queue.orderBy('id').toArray();
  let enviadas = 0;

  for (const item of pendentes) {
    try {
      if (item.tipo === 'venda') {
        const { venda, itens } = item.payload as { venda: Record<string, unknown>; itens: Record<string, unknown>[] };
        const { error: vErr } = await supabase.from('vendas').upsert(venda, { onConflict: 'id' });
        if (vErr) throw vErr;
        const { error: iErr } = await supabase.from('itens_venda').upsert(itens, { onConflict: 'id' });
        if (iErr) throw iErr;
      }

      if (item.tipo === 'despesa') {
        const { error } = await supabase.from('despesas').upsert(item.payload, { onConflict: 'id' });
        if (error) throw error;
      }

      if (item.id !== undefined) {
        await localDb.sync_queue.delete(item.id);
      }
      enviadas++;
    } catch (err) {
      return { enviadas, erro: (err as Error).message };
    }
  }

  await supabase
    .from('lojas')
    .update({ ultimo_acesso: new Date().toISOString(), versao_app: '1.2.0' })
    .eq('id', lojaId);

  const { data: produtosRemotos } = await supabase
    .from('produtos')
    .select('*')
    .eq('loja_id', lojaId)
    .eq('ativo', true);

  if (produtosRemotos) {
    await localDb.produtos.bulkPut(produtosRemotos);
  }

  return { enviadas };
}

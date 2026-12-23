import Dexie, { Table } from 'dexie';
import { Despesa, Loja, Perfil, Produto, SyncQueueItem, Venda } from '../types';

export class AdegaLocalDB extends Dexie {
  produtos!: Table<Produto, string>;
  vendas!: Table<Venda, string>;
  despesas!: Table<Despesa, string>;
  perfis!: Table<Perfil, string>;
  lojas!: Table<Loja, string>;
  sync_queue!: Table<SyncQueueItem, number>;

  constructor() {
    super('adega_pdv_local_db');
    this.version(2).stores({
      produtos: 'id, loja_id, codigo_barras, nome, categoria',
      vendas: 'id, loja_id, criado_em',
      despesas: 'id, loja_id, data_despesa',
      perfis: 'id, loja_id, role',
      lojas: 'id',
      sync_queue: '++id, tipo, criado_em'
    });
  }
}

export const localDb = new AdegaLocalDB();

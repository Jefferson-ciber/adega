# 🍾 Adega PDV SaaS — v1.2.0 (Completo Ponta a Ponta)

Sistema web (PWA) Multi-Tenant e **Offline-First** de Frente de Caixa (PDV), Controle de Estoque, Impressão Térmica Não Fiscal (58mm/80mm), Gestão Financeira, Relatórios Mobile e Painel Master (**Super Admin**).

---

## 🛠️ Correções Aplicadas na Auditoria v1.2.0
1. **Trigger de Baixa de Estoque Automática no Supabase:** Criado `v1.2.0_triggers.sql` para garantir que toda venda inserida (online ou via fila offline) dê baixa automática no estoque remoto sem duplicidade.
2. **Todos os Módulos e Telas Criados:** `LoginPage`, `PdvPage` (com leitor de código de barras e atalhos), `EstoquePage`, `DespesasPage`, `DashboardPage` (com exportação CSV) e `MasterDashboard` (`/master`).
3. **Motor Offline-First Integrado:** Vendas e despesas funcionam sem internet (IndexedDB via Dexie.js) e sincronizam automaticamente quando a rede volta.
4. **White-Label Dinâmico:** Cores, nome, WhatsApp e largura da bobina (58mm ou 80mm) carregam automaticamente da loja logada (Stephanie Adega em `#E94D7C`).

---

## 🚀 Passo a Passo de Implantação

### 1. Banco de Dados (Supabase)
No **SQL Editor** do Supabase, execute na ordem:
1. `database/v1.0.0_schema_inicial.sql`
2. `database/v1.0.1_super_admin.sql`
3. `database/v1.2.0_triggers.sql`
4. `database/seed_stephanie_adega.sql`

### 2. Criar Usuários (Supabase Auth)
1. Vá em **Authentication > Users > Add User**.
2. Crie o **seu usuário** (dono do SaaS) e rode no SQL Editor:
   ```sql
   insert into public.perfis (id, nome, role)
   values ('UUID_DO_SEU_USUARIO', 'Jefferson Admin', 'super_admin');
   ```
3. Crie o **usuário da Stephanie** e vincule à loja:
   ```sql
   insert into public.perfis (id, loja_id, nome, role)
   select 'UUID_DA_STEPHANIE', id, 'Stephanie', 'admin'
   from public.lojas where nome = 'Stephanie Adega' limit 1;
   ```

### 3. Rodar Localmente
```bash
npm install
cp .env.example .env
# Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env
npm run dev
```

### 4. Deploy no Netlify
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- Adicione as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

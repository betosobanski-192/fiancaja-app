# FiançaJá — Plataforma (app.fiancaja.com.br)

Plataforma de garantia locatícia: imobiliárias enviam propostas, a equipe FiançaJá analisa (regras automáticas + revisão manual) e o inquilino envia documentos e dá o aceite por um link.

- **Stack:** Next.js (App Router, JavaScript) + Supabase (Postgres, Auth, Storage) + Vercel.
- **Banco:** `supabase/migrations/0001_init.sql` (tabelas, RLS, funções e bucket `documentos`).
- **Variáveis:** veja `.env.example`.

## Perfis
- `imobiliaria` — cadastro em `/cadastro`, liberado pela equipe em Backoffice › Imobiliárias.
- `analista` / `admin` — equipe FiançaJá. Promover um usuário (SQL): `update perfis set papel = 'admin' where email = '...';`
- Inquilino — sem login, pelo link `/p/<token>` gerado em cada proposta aprovada.

## Ainda não integrado (próximas etapas)
Gateway de pagamento (cobrança e split da comissão), assinatura eletrônica, bureau de crédito e área do proprietário.

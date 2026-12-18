import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Cliente sem sessão, usado por rotas de servidor (webhooks e finalização do inquilino).
// As operações sensíveis passam pelas funções integ_* do banco, que exigem o segredo de integração.
export function clienteServico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const SEGREDO = () => process.env.INTEGRACAO_SEGREDO || '';

/** Duelverse — inscrição e cobrança atômica de torneio. */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.74.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ success: false, message: "Não autorizado" });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return json({ success: false, message: "Não autorizado" });

    const { tournament_id } = await req.json();
    if (!tournament_id) return json({ success: false, message: "Torneio não informado" });

    // A única escritora é a RPC transacional: inscrição duplicada ou qualquer
    // falha cancela débito, prêmio, lançamento e participação juntos.
    const { data, error } = await supabase.rpc("register_tournament_participant", {
      p_tournament_id: tournament_id,
    });
    if (error) {
      console.error("Falha na inscrição atômica:", error);
      return json({ success: false, message: "Não foi possível concluir a inscrição. Nenhum valor foi cobrado." });
    }
    return json(data ?? { success: false, message: "Resposta inválida do servidor" });
  } catch (error) {
    console.error("Error in charge-tournament-entry-fee:", error);
    return json({
      success: false,
      message: error instanceof Error ? error.message : "Erro ao processar inscrição. Nenhum valor foi cobrado.",
    });
  }
});

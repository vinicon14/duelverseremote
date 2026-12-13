// Duelverse — marketplace encerrado; histórico e reconciliação permanecem nas rotas próprias.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  return new Response(JSON.stringify({
    success: false,
    error: "As vendas do marketplace foram encerradas. O Duelverse agora oferece somente assinatura Pro e inscrições em torneios.",
  }), { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } });
});

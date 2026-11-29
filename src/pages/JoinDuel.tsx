import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { detectPlatform } from "@/utils/platformDetection";
import { decideJoinRoute, type JoinDecision } from "@/utils/joinRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Swords, AlertTriangle, SearchX } from "lucide-react";

/**
 * /join/:duelId — roteador para entrar numa sala.
 * App nativo ou usuário logado com sala existente → /duel/:id.
 * Visitante (ou Discord) → opções de login (voltando para a sala) ou assistir.
 */
const JoinDuel = () => {
  const { duelId } = useParams<{ duelId: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<JoinDecision | "checking">("checking");

  const route = useCallback(async () => {
    setStatus("checking");
    const platform = detectPlatform();
    const isDiscord = /Discord/i.test(navigator.userAgent || "");
    const { data: { session } } = await supabase.auth.getSession();

    let duelExists: boolean | "error" | null = null;
    if (duelId && session?.user && !platform.isNativeApp) {
      const { data, error } = await supabase.from("live_duels").select("id").eq("id", duelId).maybeSingle();
      duelExists = error ? "error" : !!data;
    }

    const decision = decideJoinRoute({
      hasDuelId: !!duelId,
      hasSession: !!session?.user,
      isNative: platform.isNativeApp,
      isDiscord,
      duelExists,
    });
    if (decision === "enter") {
      navigate(`/duel/${duelId}`, { replace: true });
      return;
    }
    setStatus(decision);
  }, [duelId, navigate]);

  useEffect(() => { route(); }, [route]);

  const loginPath = `/auth?returnTo=${encodeURIComponent(`/duel/${duelId}`)}`;

  const Shell = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
    <div className="min-h-[100dvh] flex items-center justify-center p-4">
      <Card className="card-mystic max-w-md w-full">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</div>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">{children}</CardContent>
      </Card>
    </div>
  );

  if (status === "checking") {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3" role="status">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Abrindo a sala de duelo...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <Shell icon={<AlertTriangle className="w-7 h-7" />} title="Não foi possível abrir a sala">
        <p className="text-muted-foreground text-center">Verifique sua internet e tente de novo.</p>
        <Button className="w-full" onClick={route}>Tentar de novo</Button>
        <Button variant="outline" className="w-full" onClick={() => navigate("/duels")}>Ver salas disponíveis</Button>
      </Shell>
    );
  }

  if (status === "missing") {
    return (
      <Shell icon={<SearchX className="w-7 h-7" />} title="Sala não encontrada">
        <p className="text-muted-foreground text-center">Esta sala de duelo não existe mais ou já foi encerrada.</p>
        <Button onClick={() => navigate("/duels")} className="w-full">Ver salas disponíveis</Button>
      </Shell>
    );
  }

  if (status === "discord") {
    const siteUrl = `https://duelverse.site/duel/${duelId}`;
    return (
      <Shell icon={<Swords className="w-7 h-7" />} title="Entrar na sala de duelo">
        <p className="text-muted-foreground text-center">Escolha como deseja entrar:</p>
        <Button className="w-full" onClick={() => navigate(loginPath)}>Tenho conta no DuelVerse</Button>
        <Button variant="secondary" className="w-full" onClick={() => navigate(`/duel/${duelId}?role=spectate`)}>
          Entrar como casual (espectador)
        </Button>
        <Button variant="outline" className="w-full" onClick={() => window.open(siteUrl, "_blank")}>Abrir no navegador</Button>
      </Shell>
    );
  }

  return (
    <Shell icon={<Swords className="w-7 h-7" />} title="Entrar na sala de duelo">
      <p className="text-muted-foreground text-center">
        Faça login para jogar nesta sala. Depois do login você volta direto para ela.
      </p>
      <Button className="w-full" onClick={() => navigate(loginPath)}>Entrar / Criar conta</Button>
      <Button variant="secondary" className="w-full" onClick={() => navigate(`/duel/${duelId}?role=spectate`)}>
        Assistir como casual
      </Button>
    </Shell>
  );
};

export default JoinDuel;

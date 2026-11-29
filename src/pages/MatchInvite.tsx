import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Loader2, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { resolveMatchInvite } from "@/utils/matchInvite";

export default function MatchInvite() {
  const { inviteId } = useParams<{ inviteId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [message, setMessage] = useState("Formando partida...");
  const [loading, setLoading] = useState(true);

  const acceptInvite = useCallback(async () => {
    setLoading(true);
    setMessage("Formando partida...");

    try {
      if (!inviteId) {
        navigate("/matchmaking", { replace: true });
        return;
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) {
        navigate("/auth", { replace: true, state: { returnTo: location.pathname } });
        return;
      }

      const result = await resolveMatchInvite(inviteId, (id) => supabase.functions.invoke("accept-match-invite", {
        body: { inviteId: id },
      }));

      if (result.status === "accepted") {
        toast.success("Match encontrado!");
        navigate(`/duel/${result.duelId}`, { replace: true });
        return;
      }

      if (result.status === "missing") {
        navigate("/matchmaking", { replace: true });
        return;
      }

      setMessage(result.message);
      toast.error(result.message);
    } catch (error) {
      const message = "Não foi possível entrar nessa partida. Tente novamente.";
      setMessage(message);
      toast.error(message);
      console.error("Match invite request failed:", error);
    } finally {
      setLoading(false);
    }
  }, [inviteId, location.pathname, navigate]);

  useEffect(() => { acceptInvite(); }, [acceptInvite]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5 flex items-center justify-center p-4">
      <Card className="card-mystic w-full max-w-md p-8 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Swords className="h-8 w-8 text-primary" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold gradient-text">Matchmaking DuelVerse</h1>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
        {loading ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" role="status" />
        ) : (
          <div className="space-y-2">
            <Button onClick={acceptInvite} className="w-full btn-mystic">Tentar de novo</Button>
            <Button variant="outline" onClick={() => navigate("/matchmaking")} className="w-full">
              Buscar outra partida
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

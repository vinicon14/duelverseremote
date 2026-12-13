import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Calendar, Users, Plus, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const AdminTournaments = () => {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchTournaments();
  }, []);

  const fetchTournaments = async () => {
    try {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching tournaments:', error);
        toast({ title: "Erro ao carregar torneios", variant: "destructive" });
        return;
      }

      if (data) {
        setTournaments(data);
      }
    } catch (error) {
      console.error('Error:', error);
      toast({ title: "Erro ao carregar torneios", variant: "destructive" });
    }
  };

  const deleteTournament = async (tournamentId: string) => {
    if (!confirm('Tem certeza que deseja excluir este torneio?')) return;

    const { error } = await supabase
      .from('tournaments')
      .delete()
      .eq('id', tournamentId);
    
    if (error) {
      toast({ title: "Erro ao excluir torneio", variant: "destructive" });
    } else {
      toast({ title: "Torneio excluído com sucesso!" });
      fetchTournaments();
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      upcoming: { label: "Próximo", variant: "default" },
      ongoing: { label: "Em Andamento", variant: "secondary" },
      completed: { label: "Finalizado", variant: "outline" },
    };
    
    const statusInfo = statusMap[status] || { label: status, variant: "default" };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3">
        <h2 className="text-2xl font-bold">Gerenciar Torneios</h2>
        <Button asChild><Link to="/create-tournament"><Plus className="mr-2 h-4 w-4" />Criar Torneio Verificado</Link></Button>
      </div>

      <div className="grid gap-4">
        {tournaments.map((tournament) => (
          <Card key={tournament.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {tournament.name}
                    {getStatusBadge(tournament.status)}
                    {tournament.is_verified && <Badge variant="secondary"><ShieldCheck className="mr-1 h-3 w-3" />Verificado</Badge>}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {tournament.description}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 mb-4 text-sm">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>Máx: {tournament.max_participants}</span>
                </div>
                {tournament.start_time && (
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {format(new Date(tournament.start_time), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                )}
                <div>
                  <span className="font-semibold">Taxa: </span>
                  {tournament.entry_fee} moedas
                </div>
                <div>
                  <span className="font-semibold">Prêmio: </span>
                  {tournament.prize_pool} moedas
                </div>
              </div>
              
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteTournament(tournament.id)}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Excluir Torneio
              </Button>
            </CardContent>
          </Card>
        ))}

        {tournaments.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Nenhum torneio encontrado
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

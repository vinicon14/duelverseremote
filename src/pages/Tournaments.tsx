/**
 * DuelVerse - Torneios
 * Desenvolvido por Vinícius
 * 
 * Lista e gerenciamento de torneios.
 * Usuários podem criar, participar e gerenciar torneios.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { SiteAdSlot } from "@/components/ads/SiteAdSlot";
import { SessionAdPopup } from "@/components/AdPopup";
import { TournamentCard } from "@/components/TournamentCard";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/utils/analytics";
import { useToast } from "@/hooks/use-toast";
import { Trophy, Plus, Crown, Users, Settings } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdmin } from "@/hooks/useAdmin";
import { useAccountType } from "@/hooks/useAccountType";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBanCheck } from "@/hooks/useBanCheck";
import { useTcg } from "@/contexts/TcgContext";
import { DecklistUploadModal } from "@/components/tournament/DecklistUploadModal";
import { SEOHead } from "@/components/SEOHead";
import { useTranslation } from "react-i18next";
import { useUserCountry } from "@/hooks/useUserCountry";
import { SEOLinksSection } from "@/components/SEOLinksSection";

const Tournaments = () => {
  useBanCheck();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultTab = searchParams.get("mode") === "weekly" ? "weekly" : "upcoming";
  const { toast } = useToast();
  const { isAdmin } = useAdmin();
  const { isPro } = useAccountType();
  const { activeTcg } = useTcg();
  const { country: userCountry } = useUserCountry();
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [decklistTournamentId, setDecklistTournamentId] = useState<string | null>(null);
  const [pendingJoinTournamentId, setPendingJoinTournamentId] = useState<string | null>(null);
  const isStaticPrerender = typeof window !== "undefined" && (window as any).__DUELVERSE_PRERENDER__ === true;
  
  const canCreateTournament = isAdmin || isPro;

  useEffect(() => {
    const initialize = async () => {
      const isAuthenticated = await checkAuth();
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      fetchTournaments();
    };

    initialize();
  }, [activeTcg, userCountry, searchParams]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setCurrentUser(null);
      setAuthChecked(true);
      return false;
    }
    setCurrentUser(session.user);
    setAuthChecked(true);
    return true;
  };

  const fetchTournaments = async () => {
    try {
      let query = supabase
        .from('tournaments')
        .select(`
          *,
          tournament_participants(count)
        `)
        .eq('tcg_type', activeTcg)
        .order('start_date', { ascending: true });
      const serverFormat = searchParams.get('server');
      if (serverFormat === 'master_duel' || serverFormat === 'tcg_ocg') query = query.eq('server_format', serverFormat);
      const { data, error } = await query;

      if (error) throw error;

      // Torneios aparecem apenas no país em que foram criados
      const tournamentsWithCount = (data || [])
        .filter((t: any) => !userCountry || !t.country_code || t.country_code === userCountry)
        .map((t: any) => ({
          ...t,
          participants: t.tournament_participants?.[0]?.count || 0,
        }));

      setTournaments(tournamentsWithCount);
    } catch (error: any) {
      toast({
        title: t('tournaments.errorLoad'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const joinTournament = async (tournamentId: string) => {
    if (!currentUser) return;

    // Check if tournament requires decklist
    const tournament = tournaments.find(t => t.id === tournamentId);
    if (tournament?.requires_decklist) {
      // Check if user already uploaded decklist
      const { data: existing } = await (supabase as any)
        .from('tournament_decklists')
        .select('id')
        .eq('tournament_id', tournamentId)
        .eq('user_id', currentUser.id)
        .maybeSingle();

      if (!existing) {
        // Show upload modal first, then join after upload
        setPendingJoinTournamentId(tournamentId);
        setDecklistTournamentId(tournamentId);
        return;
      }
    }

    await executeJoin(tournamentId);
  };

  const executeJoin = async (tournamentId: string) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('charge-tournament-entry-fee', {
        body: { tournament_id: tournamentId },
      });

      const result = data;
      let message = result?.message || '';
      if (error && !message) {
        try {
          const ctx = (error as any)?.context;
          if (ctx && typeof ctx.json === 'function') {
            const body = await ctx.json();
            message = body?.message || error.message;
          } else { message = error.message; }
        } catch { message = error.message; }
      }
      if (!message) message = t('tournaments.errorJoin');

      if (error || !result?.success) {
        const isAlreadyJoined = message.includes('já está inscrito') || message.includes('23505');
        const isNoBalance = message.includes('Saldo insuficiente') || message.includes('precisa de');
        
        toast({
          title: isAlreadyJoined ? t('tournaments.alreadyJoined') : isNoBalance ? t('tournaments.noBalance') : t('tournaments.errorJoin'),
          description: isAlreadyJoined ? t('tournaments.alreadyJoinedDesc') : isNoBalance ? t('tournaments.noBalanceDesc') : message,
          variant: "destructive",
        });
        if (isNoBalance) {
          setTimeout(() => navigate('/wallet?tab=buy'), 1500);
        }
        return;
      }

      const joined = tournaments.find((x) => x.id === tournamentId);
      const fee = Number(joined?.entry_fee ?? 0);
      trackEvent('tournament_join', {
        entry_fee_dc: fee,
        is_weekly: !!joined?.is_weekly,
        free: fee === 0,
      });

      toast({
        title: t('tournaments.joinSuccess'),
        description: result.message,
      });

      await fetchTournaments();
    } catch (error: any) {
      const msg = error?.message || '';
      const isAlreadyJoined = msg.includes('já está inscrito') || msg.includes('23505');
      const isNoBalance = msg.includes('Saldo insuficiente') || msg.includes('precisa de');
      
      toast({
        title: isAlreadyJoined ? t('tournaments.alreadyJoined') : isNoBalance ? t('tournaments.noBalance') : t('tournaments.errorJoin'),
        description: isAlreadyJoined ? t('tournaments.alreadyJoinedDesc') : isNoBalance ? t('tournaments.noBalanceDesc') : msg,
        variant: "destructive",
      });
      if (isNoBalance) {
        setTimeout(() => navigate('/wallet?tab=buy'), 1500);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDecklistUploaded = () => {
    if (pendingJoinTournamentId) {
      executeJoin(pendingJoinTournamentId);
      setPendingJoinTournamentId(null);
    }
  };

  const upcomingTournaments = tournaments.filter(t => t.status === 'upcoming');
  const activeTournaments = tournaments.filter(t => t.status === 'active');
  const completedTournaments = tournaments.filter(t => t.status === 'completed');
  const weeklyTournaments = tournaments.filter(t => t.is_weekly);

  if (isStaticPrerender || (authChecked && !currentUser)) {
    return (
      <div className="min-h-screen bg-transparent">
        <SEOHead
          tKey="tournaments"
          path="/tournaments"
          breadcrumbs={[
            { name: "Início", path: "/" },
            { name: "Torneios", path: "/tournaments" },
          ]}
        />
        <Navbar />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <section className="mx-auto max-w-4xl text-center py-12">
            <h1 className="text-3xl sm:text-5xl font-extrabold mb-6 text-gradient-mystic">
              Torneios Yu-Gi-Oh Online no Duelverse
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
              Participe de eventos online, acompanhe campeonatos ativos e dispute premiações em uma comunidade competitiva de duelistas.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/auth">
                <Button size="lg" className="btn-mystic text-primary-foreground w-full sm:w-auto">
                  <Trophy className="mr-2 h-5 w-5" /> Entrar nos Torneios
                </Button>
              </Link>
              <Link to="/torneios-yugioh-online">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Guia de torneios
                </Button>
              </Link>
            </div>
          </section>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {[
              ["Eventos online", "Torneios organizados para YGO Advanced, Rush Duel e Genesis."],
              ["Ranking competitivo", "Resultados conectados à evolução dos duelistas na plataforma."],
              ["Comunidade ativa", "Entre, jogue e acompanhe partidas ao vivo com outros jogadores."],
            ].map(([title, desc]) => (
              <Card key={title} className="card-mystic p-6">
                <h2 className="text-xl font-bold mb-2">{title}</h2>
                <p className="text-muted-foreground">{desc}</p>
              </Card>
            ))}
          </section>
        </main>
        <SEOLinksSection />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent">
      <SEOHead tKey="tournaments" path="/tournaments" />
      <Navbar />
      
      <main className="container mx-auto px-4 pt-20 sm:pt-24 pb-12">
        <SiteAdSlot placement="top" className="mb-5" />
        <SessionAdPopup />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-8 animate-fade-in-up">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gradient-mystic mb-2">
              <Trophy className="w-8 h-8 inline-block mr-2 animate-float" />
              {t('tournaments.title')}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {t('tournaments.subtitle')}
            </p>
          </div>

          {canCreateTournament ? (
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => navigate("/my-tournaments")}
              >
                <Users className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">{t('tournaments.myTournaments')}</span>
              </Button>
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => navigate("/tournament-manager")}
              >
                <Settings className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">{t('tournaments.manager')}</span>
              </Button>
              <Button
                className="btn-mystic text-white flex-1 sm:flex-none"
                onClick={() => navigate("/create-tournament")}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">{t('tournaments.create')}</span>
                <span className="sm:hidden">{t('tournaments.createShort')}</span>
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => navigate("/my-tournaments")}
              >
                <Users className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Minhas inscrições</span>
              </Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="flex-1 sm:flex-none">
                      <Button disabled className="opacity-50 w-full">
                        <Crown className="mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">{t('tournaments.createPro')}</span>
                        <span className="sm:hidden">PRO</span>
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('tournaments.createProTip')}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>

        <p className="mb-4 text-sm text-muted-foreground">Servidor: {activeTcg === 'yugioh' ? 'YGO Advanced' : activeTcg === 'genesis' ? 'Genesis' : 'Rush Duel'} · Eventos compatíveis com seu perfil</p>
        <div className="mb-4 flex flex-wrap gap-2" aria-label="Filtrar torneios por servidor">
          {([['all', 'Todos'], ['master_duel', 'Master Duel'], ['tcg_ocg', 'TCG/OCG']] as const).map(([value, label]) => <Button key={value} size="sm" variant={(searchParams.get('server') || 'all') === value ? 'default' : 'outline'} onClick={() => setSearchParams(prev => { if (value === 'all') prev.delete('server'); else prev.set('server', value); return prev; })}>{label}</Button>)}
        </div>
        <Tabs defaultValue={defaultTab} className="space-y-4 sm:space-y-6 animate-fade-in-up delay-150">
          <TabsList className="w-full sm:w-auto grid grid-cols-4 sm:inline-flex">
            <TabsTrigger value="upcoming" className="text-xs sm:text-sm">
              {t('tournaments.tabUpcoming', { count: upcomingTournaments.length })}
            </TabsTrigger>
            <TabsTrigger value="active" className="text-xs sm:text-sm">
              {t('tournaments.tabActive', { count: activeTournaments.length })}
            </TabsTrigger>
            <TabsTrigger value="completed" className="text-xs sm:text-sm">
              {t('tournaments.tabCompleted', { count: completedTournaments.length })}
            </TabsTrigger>
            <TabsTrigger value="weekly" className="text-xs sm:text-sm">
              {t('tournaments.tabWeekly', 'Semanais')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <Card key={i} className="card-mystic animate-pulse">
                    <CardContent className="h-64" />
                  </Card>
                ))}
              </div>
            ) : upcomingTournaments.length === 0 ? (
              <Card className="card-mystic text-center py-12">
                <Trophy className="w-16 h-16 mx-auto text-primary/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">{t('tournaments.noUpcoming')}</h2>
                <p className="text-muted-foreground">
                  {t('tournaments.noUpcomingDesc')}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingTournaments.map(tournament => (
                  <TournamentCard
                    key={tournament.id}
                    tournament={tournament}
                    onJoin={joinTournament}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="active">
            {activeTournaments.length === 0 ? (
              <Card className="card-mystic text-center py-12">
                <Trophy className="w-16 h-16 mx-auto text-primary/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">{t('tournaments.noActive')}</h2>
                <p className="text-muted-foreground">
                  {t('tournaments.noActiveDesc')}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeTournaments.map(tournament => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed">
            {completedTournaments.length === 0 ? (
              <Card className="card-mystic text-center py-12">
                <Trophy className="w-16 h-16 mx-auto text-primary/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">{t('tournaments.noCompleted')}</h2>
                <p className="text-muted-foreground">
                  {t('tournaments.noCompletedDesc')}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {completedTournaments.map(tournament => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="weekly">
            {weeklyTournaments.length === 0 ? (
              <Card className="card-mystic text-center py-12">
                <Trophy className="w-16 h-16 mx-auto text-primary/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">{t('tournaments.noWeekly', 'Nenhum torneio semanal')}</h2>
                <p className="text-muted-foreground">
                  {t('tournaments.noWeeklyDesc', 'Os torneios semanais aparecem aqui quando estiverem abertos.')}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {weeklyTournaments.map(tournament => (
                  <TournamentCard key={tournament.id} tournament={tournament} onJoin={joinTournament} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Decklist Upload Modal */}
      <DecklistUploadModal
        open={!!decklistTournamentId}
        onOpenChange={(open) => {
          if (!open) {
            setDecklistTournamentId(null);
            setPendingJoinTournamentId(null);
          }
        }}
        tournamentId={decklistTournamentId || ""}
        onUploaded={handleDecklistUploaded}
      />
    </div>
  );
};

export default Tournaments;


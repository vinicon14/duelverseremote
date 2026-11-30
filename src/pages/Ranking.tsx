/**
 * DuelVerse - Ranking
 * Desenvolvido por Vinícius
 * 
 * Exibe leaderboard com os melhores jogadores por pontos/vitórias.
 * Atualiza em tempo real com dados do Supabase.
 */
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Navbar } from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { Trophy, Medal, Award, TrendingUp } from "lucide-react";
import { useTcg } from "@/contexts/TcgContext";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SEOHead } from "@/components/SEOHead";
import { useTranslation } from "react-i18next";
import { getTcgDisplayName } from "@/utils/tcgDisplay";
import { useSearchParams } from "react-router-dom";
import { BattlePass } from "@/components/battlepass/BattlePass";
import { useBattlePass, getNextLevelInfo } from "@/hooks/useBattlePass";
import { BattlePassRankingCard } from "@/components/battlepass/BattlePassRankingCard";

const TCG_OPTIONS = ['yugioh', 'genesis', 'rush_duel'];

const Ranking = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { activeTcg } = useTcg();
  const [searchParams, setSearchParams] = useSearchParams();
  const mainTab = searchParams.get('tab') === 'battlepass' ? 'battlepass' : 'ranking';
  const { levels: bpLevels, progress: bpProgress } = useBattlePass();
  const bpLevel = bpLevels.length ? getNextLevelInfo(bpLevels, bpProgress.wins).currentLevel : null;

  const handleMainTabChange = (value: string) => {
    setSearchParams(value === 'ranking' ? {} : { tab: value }, { replace: true });
  };
  const [selectedTcg, setSelectedTcg] = useState<string>(activeTcg);
  const [rankings, setRankings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchRankings = async (showLoading = false) => {
      if (showLoading) setLoading(true);
      try {
        const { data, error } = await supabase
          .rpc('get_leaderboard', { limit_count: 50, p_tcg_type: selectedTcg });

        if (error) throw error;
        if (active) setRankings(data || []);
      } catch (error: any) {
        if (!active) return;
        toast({
          title: t('ranking.errorLoad'),
          description: error.message,
          variant: "destructive",
        });
      } finally {
        if (active && showLoading) setLoading(false);
      }
    };

    void fetchRankings(true);

    const channel = supabase
      .channel(`ranking-${selectedTcg}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tcg_profiles' },
        () => void fetchRankings(false),
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [selectedTcg, t, toast]);

  const getRankIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Trophy className="w-6 h-6 text-secondary animate-float" />;
      case 2:
        return <Medal className="w-6 h-6 text-muted-foreground animate-breathe" />;
      case 3:
        return <Award className="w-6 h-6 text-accent animate-breathe" style={{ animationDelay: '0.5s' }} />;
      default:
        return <span className="text-muted-foreground font-semibold">{position}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-transparent">
      <SEOHead tKey="ranking" path="/ranking" />
      <Navbar />

      <main className="container mx-auto px-4 pt-20 sm:pt-24 pb-12">
        <div className="mb-6 animate-fade-in-up">
          <BattlePassRankingCard activeTab={mainTab} />
        </div>
        <Tabs value={mainTab} onValueChange={handleMainTabChange} className="mb-6">
          <TabsList className="bg-card/80">
            <TabsTrigger value="ranking" className="uppercase tracking-[0.15em] text-xs">{t("nav.ranking", "Ranking")}</TabsTrigger>
            <TabsTrigger value="battlepass" className="uppercase tracking-[0.15em] text-xs">
              {t("nav.battlePass", "Battle Pass")}{bpLevel ? ` • ${t("battlePass.levelShort", "Nv. {{level}}", { level: bpLevel })}` : ""}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {mainTab === "battlepass" ? (
          <BattlePass />
        ) : (
        <>
        <div className="mb-6 sm:mb-8 animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gradient-mystic mb-2 pb-1 leading-normal">
            {t('ranking.title')} — {getTcgDisplayName(selectedTcg)}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('ranking.subtitle', { tcg: getTcgDisplayName(selectedTcg) })}
          </p>
          <Tabs value={selectedTcg} onValueChange={setSelectedTcg} className="mt-4">
            <TabsList>
              {TCG_OPTIONS.map(tcg => (
                <TabsTrigger key={tcg} value={tcg}>{getTcgDisplayName(tcg)}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="card-mystic animate-pulse">
                <CardContent className="h-20" />
              </Card>
            ))}
          </div>
        ) : rankings.length === 0 ? (
          <Card className="card-mystic text-center py-12">
            <TrendingUp className="w-16 h-16 mx-auto text-primary/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">{t('ranking.empty')}</h2>
            <p className="text-muted-foreground">
              {t('ranking.emptyDesc')}
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {rankings.map((player, index) => {
              const position = index + 1;
              const isTopThree = position <= 3;

              return (
                 <Card
                   key={player.user_id}
                  className={`card-mystic hover:border-primary/40 transition-all animate-fade-in-up ${
                    isTopThree ? 'border-primary/30' : ''
                  }`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="py-4 sm:py-6">
                    <div className="flex items-center gap-3 sm:gap-6">
                      {/* Position */}
                      <div className="w-8 sm:w-12 flex items-center justify-center flex-shrink-0">
                        {getRankIcon(position)}
                      </div>

                      {/* Avatar */}
                      <Avatar className={`flex-shrink-0 ${isTopThree ? 'w-12 h-12 sm:w-16 sm:h-16 border-2 border-primary' : 'w-10 h-10 sm:w-14 sm:h-14'}`}>
                        <AvatarImage src={player.avatar_url || ""} alt={player.username ? `${player.username} avatar` : "Player avatar"} />
                        <AvatarFallback className="bg-primary/20 text-sm sm:text-lg">
                          {player.username?.charAt(0).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className={`font-semibold truncate ${isTopThree ? 'text-base sm:text-lg text-gradient-mystic' : 'text-sm sm:text-base'}`}>
                          {player.username}
                        </h3>
                        <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground mt-1">
                          <span>{t('ranking.games', { count: (player.wins || 0) + (player.losses || 0) })}</span>
                          {((player.wins || 0) + (player.losses || 0)) > 0 && (
                            <>
                              <span className="hidden sm:inline">•</span>
                              <span>{t('ranking.winsLosses', { wins: player.wins || 0, losses: player.losses || 0 })}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Pontos */}
                      <div className="text-right flex-shrink-0">
                        <div className="text-lg sm:text-2xl font-bold text-primary">
                          {player.points || 0}
                        </div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground">{t('ranking.points')}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
        </>
        )}
      </main>
    </div>
  );
};

export default Ranking;

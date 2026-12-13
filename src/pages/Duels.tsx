import { getFreshUserId } from "@/utils/freshAuth";
/**
 * DuelVerse - Lista de Duelos
 * Desenvolvido por Vinícius
 * 
 * Exibe salas de duelo disponíveis e permite criar novas salas.
 * Inclui chat global e criação/entrada de salas.
 */
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Navbar } from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { Swords, Plus, Users, Clock, Download, Search, Sparkles, Lock, Flame } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { useBanCheck } from "@/hooks/useBanCheck";
import { GlobalChat } from "@/components/GlobalChat";
import { cleanupAllEmptyDuels } from "@/hooks/useDuelPresence";
import { useTcg } from "@/contexts/TcgContext";
import { detectPlatform } from "@/utils/platformDetection";
import { announceDuelRoom, cleanupDuelDiscordMessages } from "@/utils/announceDuelRoom";
import { getDefaultLifePoints, isLegacyMagicTcg } from "@/utils/tcgRules";
import { RANKED_XP_DIFFICULTIES, getRankedDifficulty, getRankedDifficultyStorageKey, type RankedXpDifficultyKey } from "@/utils/xpRewards";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/SEOHead";
import { SEOLinksSection } from "@/components/SEOLinksSection";
import { SiteAdSlot } from "@/components/ads/SiteAdSlot";

const Duels = () => {
  useBanCheck();
  const { t } = useTranslation();
  const { activeTcg } = useTcg();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [duels, setDuels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [roomName, setRoomName] = useState("");
  const [isRanked, setIsRanked] = useState(true);
  const [serverFormat, setServerFormat] = useState<'master_duel' | 'tcg_ocg'>('tcg_ocg');
  const [duelMode, setDuelMode] = useState<'webcam' | 'digital'>('webcam');
  const [serverFilter, setServerFilter] = useState<'all' | 'master_duel' | 'tcg_ocg'>('all');
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [durationMinutes, setDurationMinutes] = useState(50);
  const [isPrivate, setIsPrivate] = useState(false);
  const [roomPassword, setRoomPassword] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [rankedDifficulty, setRankedDifficulty] = useState<RankedXpDifficultyKey>(RANKED_XP_DIFFICULTIES[0].key);
  const [searchQuery, setSearchQuery] = useState("");
  // Password prompt for joining private rooms
  const [passwordPrompt, setPasswordPrompt] = useState<{ duelId: string } | null>(null);
  const [enteredPassword, setEnteredPassword] = useState("");
  const [passwordChecking, setPasswordChecking] = useState(false);

  const isMobile = useIsMobile();
  const platform = detectPlatform();
  const isWebBrowser = !platform.isStandalone && !(window as any).electronAPI?.isElectron && !platform.isNativeApp;
  const selectedRankedDifficulty = getRankedDifficulty(rankedDifficulty);
  const isStaticPrerender = typeof window !== "undefined" && (window as any).__DUELVERSE_PRERENDER__ === true;

  useEffect(() => {
    const stored = localStorage.getItem(getRankedDifficultyStorageKey(activeTcg));
    if (stored && RANKED_XP_DIFFICULTIES.some(difficulty => difficulty.key === stored)) {
      setRankedDifficulty(stored as RankedXpDifficultyKey);
    }

    if (searchParams.get('ranked') === '1') {
      setIsRanked(true);
      setShowCreateDialog(true);
    }
  }, [activeTcg, searchParams]);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let expiryTimer: ReturnType<typeof setInterval> | null = null;
    let mounted = true;

    const runExpiryCheck = async () => {
      try {
        await (supabase.rpc as any)('expire_idle_duel_rooms');
      } catch (error) {
        console.error('Erro ao expirar salas ociosas:', error);
      }
    };

    const initialize = async () => {
      const isAuthenticated = await checkAuth();
      if (!mounted || !isAuthenticated) {
        setLoading(false);
        return;
      }

      fetchDuels();

      try {
        await cleanupAllEmptyDuels();
      } catch (error) {
        console.error('Erro ao executar limpeza:', error);
      }

      runExpiryCheck();
      expiryTimer = setInterval(runExpiryCheck, 60_000);

      channel = supabase
        .channel('live_duels_changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'live_duels'
          },
          () => {
            fetchDuels();
          }
        )
        .subscribe();
    };

    initialize();

    return () => {
      mounted = false;
      if (expiryTimer) clearInterval(expiryTimer);
      if (channel) supabase.removeChannel(channel);
    };
  }, [activeTcg, serverFilter]);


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

  const fetchDuels = async () => {
    try {
      let query = supabase
        .from('live_duels')
        .select(`
          *,
          creator:profiles!live_duels_creator_id_fkey(username, avatar_url),
          opponent:profiles!live_duels_opponent_id_fkey(username, avatar_url)
        `)
        .eq('tcg_type', activeTcg)
        .in('status', ['waiting', 'in_progress'])
        .order('created_at', { ascending: false });
      if (serverFilter !== 'all') query = query.eq('server_format', serverFilter);
      const { data, error } = await query;

      if (error) throw error;
      setDuels(data || []);
    } catch (error: any) {
      toast({
        title: t('duels.errorLoad'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDuel = () => {
    if (!roomName.trim()) {
      toast({
        title: t('duels.nameRequired'),
        description: t('duels.nameRequiredDesc'),
        variant: "destructive",
      });
      return;
    }
    if (isPrivate && roomPassword.trim().length < 3) {
      toast({
        title: "Senha obrigatória",
        description: "Defina uma senha com pelo menos 3 caracteres para a sala privada.",
        variant: "destructive",
      });
      return;
    }

    setShowCreateDialog(false);
    createDuel();
  };

  const createDuel = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Verificar se o usuário já está em algum duelo ativo
      const { data: existingDuels } = await supabase
        .from('live_duels')
        .select('id, status')
        .or(`creator_id.eq.${user.id},opponent_id.eq.${user.id}`)
        .in('status', ['waiting', 'in_progress']);

      if (existingDuels && existingDuels.length > 0) {
        toast({
          title: t('duels.alreadyInDuel'),
          description: t('duels.alreadyInDuelDesc'),
          variant: "destructive",
        });
        navigate(`/duel/${existingDuels[0].id}`);
        return;
      }

      const defaultLP = getDefaultLifePoints(activeTcg);
      const playerCount = isLegacyMagicTcg(activeTcg) ? maxPlayers : 2;
      const { data, error } = await supabase
        .from('live_duels')
        .insert({
          creator_id: await getFreshUserId(),
          room_name: roomName,
          is_ranked: isRanked,
          duration_minutes: durationMinutes,
          tcg_type: activeTcg,
          server_format: serverFormat,
          duel_mode: duelMode,
          player1_lp: defaultLP,
          player2_lp: defaultLP,
          player3_lp: defaultLP,
          player4_lp: defaultLP,
          max_players: playerCount,
          is_private: isPrivate,
          password: isPrivate ? roomPassword.trim() : null,
        } as any)
        .select()
        .single();

      if (error) throw error;

      if (isRanked) {
        const difficulty = getRankedDifficulty(rankedDifficulty);
        const { data: betResult, error: betError } = await (supabase.rpc as any)('place_ranked_bet', {
          p_tcg_type: activeTcg,
          p_difficulty: difficulty.key,
          p_xp_bet: difficulty.xp,
          p_duel_id: data.id,
        });

        if (betError || (betResult as any)?.success === false) {
          await supabase.from('live_duels').delete().eq('id', data.id);
          throw new Error(betError?.message || (betResult as any)?.message || 'Não foi possível descontar o XP ranqueado.');
        }
      }

      toast({
        title: t('duels.roomCreated'),
        description: isPrivate
          ? "Sala privada criada. Compartilhe a senha somente com seus convidados."
          : t('duels.roomCreatedDesc'),
      });

      // Anuncia a nova sala no chat global e Discord — apenas para salas públicas
      if (!isPrivate) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('username, avatar_url, language_code')
            .eq('user_id', user.id)
            .maybeSingle();
          if (profile?.username) {
            announceDuelRoom({
              duelId: data.id,
              username: profile.username,
              avatarUrl: profile.avatar_url,
              userId: user.id,
              tcgType: activeTcg,
              languageCode: profile.language_code || 'en',
              roomName,
            });
          }
        } catch (e) {
          console.warn('announceDuelRoom skipped:', e);
        }
      }

      // Reset campos de privacidade
      setIsPrivate(false);
      setRoomPassword("");

      // Redirecionar diretamente para a sala
      navigate(`/duel/${data.id}`);
    } catch (error: any) {
      toast({
        title: t('duels.errorCreate'),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleJoinDuel = async (duelId: string) => {
    // Verifica se a sala é privada — se for, pede a senha antes de tudo
    try {
      const { data: roomInfo } = await supabase
        .from('live_duels')
        .select('is_private, creator_id')
        .eq('id', duelId)
        .maybeSingle();
      const room = roomInfo as any;
      if (room?.is_private) {
        const { data: { user } } = await supabase.auth.getUser();
        // O criador entra livremente na própria sala privada
        if (user && room.creator_id !== user.id) {
          setEnteredPassword("");
          setPasswordPrompt({ duelId });
          return;
        }
      }
    } catch (e) {
      console.warn('Falha ao checar privacidade da sala:', e);
    }

    joinDuel(duelId);
  };

  const submitPrivatePassword = async () => {
    if (!passwordPrompt || passwordChecking) return;
    setPasswordChecking(true);
    try {
      const { data: valid, error } = await (supabase as any).rpc('verify_duel_room_password', {
        p_duel_id: passwordPrompt.duelId,
        p_password: enteredPassword,
      });
      if (error) throw error;
      if (!valid) {
        toast({ title: 'Senha incorreta', variant: 'destructive' });
        return;
      }
      const id = passwordPrompt.duelId;
      setPasswordPrompt(null);
      setEnteredPassword("");
      await joinDuel(id);
    } catch (error: any) {
      toast({ title: 'Não foi possível validar a senha', description: error.message, variant: 'destructive' });
    } finally {
      setPasswordChecking(false);
    }
  };

  const joinDuel = async (duelId: string) => {
    try {
      console.log('[Duels] Tentando entrar no duelo:', duelId);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('[Duels] Usuário não autenticado');
        return;
      }

      // Verificar se o duelo existe e pegar seus dados
      const { data: duelData } = await supabase
        .from('live_duels')
        .select('*')
        .eq('id', duelId)
        .maybeSingle();

      if (!duelData) {
        toast({
          title: t('duels.duelNotFound'),
          description: t('duels.duelNotFoundDesc'),
          variant: "destructive",
        });
        return;
      }

      console.log('[Duels] Dados do duelo:', duelData);
      const d = duelData as any;

      // Verificar se o usuário já é um dos jogadores deste duelo
      if (d.creator_id === user.id || d.opponent_id === user.id || d.player3_id === user.id || d.player4_id === user.id) {
        console.log('[Duels] Usuário já participa deste duelo, redirecionando...');
        toast({
          title: t('duels.alreadyInThisDuel'),
          description: t('duels.redirecting'),
        });
        navigate(`/duel/${duelId}`);
        return;
      }

      // Verificar se o usuário já está em outro duelo ativo
      const { data: otherDuels } = await supabase
        .from('live_duels')
        .select('id')
        .or(`creator_id.eq.${user.id},opponent_id.eq.${user.id}`)
        .in('status', ['waiting', 'in_progress'])
        .neq('id', duelId);

      if (otherDuels && otherDuels.length > 0) {
        console.log('[Duels] Usuário já está em outro duelo');
        toast({
          title: t('duels.alreadyInOtherDuel'),
          description: t('duels.alreadyInOtherDuelDesc'),
          variant: "destructive",
        });
        navigate(`/duel/${otherDuels[0].id}`);
        return;
      }

      // Determine which slot to fill
      const maxPlayers = d.max_players || 2;
      const updatePayload: any = {};

      if (!d.opponent_id) {
        updatePayload.opponent_id = user.id;
        if (maxPlayers === 2) {
          updatePayload.started_at = new Date().toISOString();
        }
      } else if (maxPlayers >= 3 && !d.player3_id) {
        updatePayload.player3_id = user.id;
      } else if (maxPlayers >= 4 && !d.player4_id) {
        updatePayload.player4_id = user.id;
        updatePayload.started_at = new Date().toISOString();
      } else {
        toast({
          title: t('duels.roomFull'),
          description: t('duels.roomFullDesc'),
          variant: "destructive",
        });
        return;
      }

      console.log('[Duels] Atualizando duelo com slot:', updatePayload);

      const { error, data: updateResult } = await supabase
        .from('live_duels')
        .update(updatePayload)
        .eq('id', duelId)
        .select();

      if (error) {
        console.error('[Duels] Erro ao entrar no duelo:', error);
        throw error;
      }

      console.log('[Duels] Update result:', updateResult);

      // Sala fechou (alguém entrou) — apaga a mensagem de anúncio no Discord
      try {
        cleanupDuelDiscordMessages(duelId);
      } catch (e) {
        console.warn('cleanupDuelDiscordMessages skipped:', e);
      }

      toast({
        title: t('duels.joiningMatch'),
        description: t('duels.joiningMatchDesc'),
      });

      await new Promise(resolve => setTimeout(resolve, 800));
      
      navigate(`/duel/${duelId}`);
    } catch (error: any) {
      console.error('[Duels] Erro em joinDuel:', error);
      toast({
        title: t('duels.errorJoin'),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (isStaticPrerender || (authChecked && !currentUser)) {
    return (
      <div className="min-h-screen bg-transparent">
        <SEOHead
          title="Duelos Yu-Gi-Oh Online ao Vivo | Duelverse"
          description="Entre no Duelverse para jogar duelos Yu-Gi-Oh online com salas ao vivo, vídeo, ranking, matchmaking e formatos YGO Advanced, Rush Duel e Genesis."
          keywords="duelos yugioh online, yugioh online, ygo remote duel, duelverse, duelo online ao vivo"
          path="/duels"
          gameSchema
          breadcrumbs={[
            { name: "Início", path: "/" },
            { name: "Duelos Online", path: "/duels" },
          ]}
        />
        <Navbar />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <section className="mx-auto max-w-4xl text-center py-12">
            <h1 className="text-3xl sm:text-5xl font-extrabold mb-6 text-gradient-mystic">
              Duelos Yu-Gi-Oh Online ao Vivo
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
              Crie salas de duelo, encontre oponentes e jogue Yu-Gi-Oh online com vídeo em tempo real no Duelverse.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/auth">
                <Button size="lg" className="btn-mystic text-primary-foreground w-full sm:w-auto">
                  <Swords className="mr-2 h-5 w-5" /> Entrar para Duelar
                </Button>
              </Link>
              <Link to="/como-jogar-yugioh-online">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Como funciona
                </Button>
              </Link>
            </div>
          </section>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {[
              ["Salas ao vivo", "Duelos remotos com vídeo e chat para partidas casuais ou ranqueadas."],
              ["Matchmaking", "Encontre duelistas ativos e acompanhe partidas em andamento."],
              ["Formatos", "Suporte para YGO Advanced, Rush Duel e Genesis em uma só plataforma."],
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
      <SEOHead
        title="Duelos Yu-Gi-Oh Online ao Vivo | Duelverse"
        description="Entre no Duelverse para jogar duelos Yu-Gi-Oh online com salas ao vivo, vídeo, ranking, matchmaking e formatos YGO Advanced, Rush Duel e Genesis."
        keywords="duelos yugioh online, yugioh online, ygo remote duel, duelverse, duelo online ao vivo"
        path="/duels"
        gameSchema
      />
      <Navbar />
      
      <main className="container mx-auto px-4 pt-20 sm:pt-24 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <Card className="card-mystic mb-4 border-primary/20 bg-primary/5 animate-fade-in-up">
              <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-sm sm:text-base">{t('duels.battlePassHint', 'Vença duelos para progredir no Passe de Batalha.')}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">{t('duels.battlePassHintDesc', 'Acompanhe seu nível, missões e recompensas no Ranking.')}</p>
                </div>
                <Link to="/ranking?tab=battlepass">
                  <Button size="sm" variant="secondary" className="w-full sm:w-auto">
                    {t('ranking.viewRanking', 'Ver Ranking')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 sm:mb-6 animate-fade-in-up">
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gradient-mystic mb-2 flex items-center gap-1">
                  <span className="relative inline-flex items-center mr-2">
                    <Swords className="w-8 h-8 animate-sword-left text-primary" />
                    <Swords className="w-8 h-8 -ml-4 animate-sword-right text-accent" />
                    <span className="absolute inset-0 flex items-center justify-center animate-clash-spark">
                      <Sparkles className="w-4 h-4 text-secondary" />
                    </span>
                  </span>
                  {t('duels.title')}
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground">
                  {t('duels.subtitle')}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <Link to="/ranking?tab=battlepass">
                  <Button variant="outline" className="w-full sm:w-auto border-primary/30">
                    <Flame className="mr-2 h-4 w-4 text-primary" />
                    {t('nav.battlePass', 'Battle Pass')}
                  </Button>
                </Link>
                {isWebBrowser && (
                  <Link to="/install-app">
                    <Button variant="outline" className="w-full sm:w-auto">
                      <Download className="mr-2 h-4 w-4" />
                      {t('duels.download')}
                    </Button>
                  </Link>
                )}
                {!isMobile && (
                <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button className="btn-mystic text-white w-full sm:w-auto">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('duels.createDuel')}
                  </Button>
                </DialogTrigger>
                <DialogContent className="card-mystic !fixed !left-[50%] !top-[50%] !translate-x-[-50%] !translate-y-[-50%] w-[calc(100vw-1rem)] max-w-lg max-h-[90dvh] sm:max-h-[85vh] overflow-hidden p-0 flex flex-col [-webkit-overflow-scrolling:touch]">
                  <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2 shrink-0 border-b border-border/40 bg-card/80 backdrop-blur-sm">
                    <DialogTitle className="text-gradient-mystic">{t('duels.createRoom')}</DialogTitle>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 sm:px-6 py-4 [-webkit-overflow-scrolling:touch]">
                    <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="room-name">{t('duels.roomName')}</Label>
                      <Input
                        id="room-name"
                        placeholder={t('duels.roomNamePlaceholder')}
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        className="bg-background/50"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>{t('duels.matchType')}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant={isRanked ? "default" : "outline"}
                          onClick={() => setIsRanked(true)}
                          className={isRanked ? "btn-mystic text-white" : ""}
                        >
                          {t('duels.rankedBtn')}
                        </Button>
                        <Button
                          type="button"
                          variant={!isRanked ? "default" : "outline"}
                          onClick={() => setIsRanked(false)}
                          className={!isRanked ? "btn-mystic text-white" : ""}
                        >
                          {t('duels.casualBtn')}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {isRanked 
                          ? t('duels.rankedHint')
                          : t('duels.casualHint')}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Servidor / Formato</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant={serverFormat === 'master_duel' ? 'default' : 'outline'} onClick={() => setServerFormat('master_duel')}>Master Duel</Button>
                        <Button type="button" variant={serverFormat === 'tcg_ocg' ? 'default' : 'outline'} onClick={() => setServerFormat('tcg_ocg')}>TCG / OCG</Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Modalidade</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button type="button" variant={duelMode === 'webcam' ? 'default' : 'outline'} onClick={() => setDuelMode('webcam')}>Câmera física</Button>
                        <Button type="button" variant={duelMode === 'digital' ? 'default' : 'outline'} onClick={() => setDuelMode('digital')}>Arena Digital</Button>
                      </div>
                      <p className="text-xs text-muted-foreground">A Arena Digital é gratuita e não ativa a webcam.</p>
                    </div>

                    {isRanked && (
                      <p className="text-xs text-muted-foreground">
                        A dificuldade/aposta de XP é definida no seu Perfil ({selectedRankedDifficulty.label} · {selectedRankedDifficulty.xp.toLocaleString('pt-BR')} XP).
                      </p>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="duration">{t('duels.duration')}</Label>
                      <div className="grid grid-cols-4 gap-2">
                        {[30, 50, 90, 120].map((mins) => (
                          <Button
                            key={mins}
                            type="button"
                            variant={durationMinutes === mins ? "default" : "outline"}
                            onClick={() => setDurationMinutes(mins)}
                            className={durationMinutes === mins ? "btn-mystic text-white" : ""}
                          >
                            {mins}m
                          </Button>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t('duels.durationHint', { minutes: durationMinutes })}
                      </p>
                    </div>
                    
                    {isLegacyMagicTcg(activeTcg) && (
                      <div className="space-y-2">
                        <Label>{t('duels.playerCount')}</Label>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant={maxPlayers === 2 ? "default" : "outline"}
                            onClick={() => setMaxPlayers(2)}
                            className={maxPlayers === 2 ? "btn-mystic text-white" : ""}
                          >
                            {t('duels.twoPlayers')}
                          </Button>
                          <Button
                            type="button"
                            variant={maxPlayers === 4 ? "default" : "outline"}
                            onClick={() => setMaxPlayers(4)}
                            className={maxPlayers === 4 ? "btn-mystic text-white" : ""}
                          >
                            {t('duels.fourPlayers')}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {maxPlayers === 4 
                            ? t('duels.fourPlayersHint')
                            : t('duels.twoPlayersHint')}
                        </p>
                      </div>
                    )}

                    {/* Sala Privada com senha */}
                    <div className="space-y-2 border-t border-border/40 pt-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="is-private" className="flex items-center gap-2">
                          <Lock className="h-4 w-4" />
                          Sala privada
                        </Label>
                        <Button
                          type="button"
                          size="sm"
                          variant={isPrivate ? "default" : "outline"}
                          onClick={() => setIsPrivate((v) => !v)}
                          className={isPrivate ? "btn-mystic text-white" : ""}
                        >
                          {isPrivate ? "Ativada" : "Desativada"}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Salas privadas não aparecem no matchmaking automático e exigem senha para entrar.
                      </p>
                      {isPrivate && (
                        <Input
                          id="room-password"
                          type="text"
                          placeholder="Defina uma senha (mín. 3 caracteres)"
                          value={roomPassword}
                          onChange={(e) => setRoomPassword(e.target.value)}
                          className="bg-background/50"
                        />
                      )}
                    </div>
                    </div>
                  </div>
                  <div className="shrink-0 border-t border-border/40 bg-card/80 backdrop-blur-sm px-4 sm:px-6 py-3">
                    <Button onClick={handleCreateDuel} className="w-full btn-mystic text-white">
                      {t('duels.createAndEnter')}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
                )}
              </div>
            </div>

            {!loading && duels.length > 10 && (
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t('duels.searchRoom')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-background/50"
                />
              </div>
            )}

            <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Filtrar por servidor">
              <span className="shrink-0 text-xs text-muted-foreground">Servidor:</span>
              {([['all', 'Todos'], ['master_duel', 'Master Duel'], ['tcg_ocg', 'TCG/OCG']] as const).map(([value, label]) => (
                <Button key={value} type="button" size="sm" variant={serverFilter === value ? 'default' : 'outline'} onClick={() => setServerFilter(value)}>{label}</Button>
              ))}
            </div>

            {(() => {
              const filteredDuels = searchQuery.trim()
                ? duels.filter(d => (d.room_name || '').toLowerCase().includes(searchQuery.trim().toLowerCase()))
                : duels;

              if (loading) return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="card-mystic animate-pulse">
                      <CardHeader className="h-32" />
                    </Card>
                  ))}
                </div>
              );

              if (filteredDuels.length === 0) return (
                <Card className="card-mystic text-center py-12">
                  <Swords className="w-16 h-16 mx-auto text-primary/50 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">
                    {searchQuery.trim() ? t('duels.noRoomFound') : t('duels.noDuels')}
                  </h3>
                  <p className="text-muted-foreground">
                    {searchQuery.trim() ? t('duels.noMatch', { query: searchQuery }) : t('duels.beFirst')}
                  </p>
                </Card>
              );

              return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredDuels.map((duel, index) => (
                  <Card key={duel.id} className="card-mystic hover:border-primary/40 transition-all animate-fade-in-up" style={{ animationDelay: `${index * 0.07}s` }}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-gradient-mystic">{duel.room_name}</span>
                        <div className="flex gap-1">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            duel.is_ranked 
                              ? 'bg-yellow-500/20 text-yellow-500' 
                              : 'bg-blue-500/20 text-blue-500'
                          }`}>
                            {duel.is_ranked ? '🏆 Ranqueada' : '🎮 Casual'}
                          </span>
                          {duel.status === 'waiting' ? (
                            <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">
                              Aguardando
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-1 rounded-full bg-accent/20 text-accent">
                              Em andamento
                            </span>
                          )}
                          <span className="text-xs px-2 py-1 rounded-full bg-secondary/20 text-secondary">
                            {duel.server_format === 'master_duel' ? 'Master Duel' : 'TCG/OCG'} · {duel.duel_mode === 'digital' ? 'Digital' : 'Webcam'}
                          </span>
                          {(duel as any).is_private && (
                            <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-400 flex items-center gap-1">
                              <Lock className="h-3 w-3" /> Privada
                            </span>
                          )}
                        </div>
                      </CardTitle>
                      <CardDescription>
                        Criado por {duel.creator?.username || 'Anônimo'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center text-muted-foreground">
                            <Users className="w-4 h-4 mr-2" />
                            {(() => {
                              const mp = (duel as any).max_players || 2;
                              let count = 1;
                              if (duel.opponent_id) count++;
                              if ((duel as any).player3_id) count++;
                              if ((duel as any).player4_id) count++;
                              return t('duels.playersCount', { count, max: mp });
                            })()}
                          </div>
                          <div className="flex items-center text-muted-foreground">
                            <Clock className="w-4 h-4 mr-2" />
                            {new Date(duel.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>

                        {(() => {
                          const mp = (duel as any).max_players || 2;
                          let count = 1;
                          if (duel.opponent_id) count++;
                          if ((duel as any).player3_id) count++;
                          if ((duel as any).player4_id) count++;
                          const hasSlot = count < mp;
                          return (
                            <div className="space-y-2">
                              {hasSlot && !isMobile && (
                                <Button
                                  onClick={() => handleJoinDuel(duel.id)}
                                  className="w-full btn-mystic text-white"
                                >
                                  <Swords className="mr-2 h-4 w-4" />
                                  {duel.status === 'waiting' ? t('duels.enterDuel') : t('duels.enterRoom')}
                                </Button>
                              )}
                              <Button
                                variant={hasSlot && !isMobile ? 'outline' : undefined}
                                onClick={() => navigate(`/duel/${duel.id}?role=spectate`)}
                                className={hasSlot && !isMobile ? 'w-full' : 'w-full btn-mystic text-white'}
                              >
                                <Users className="mr-2 h-4 w-4" />
                                {t('duels.watchDuel')}
                              </Button>
                            </div>
                          );
                        })()}

                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              );
            })()}
          </div>

          {/* Chat Global */}
          <div className="h-[600px]">
            <GlobalChat />
          </div>
        </div>
        <SiteAdSlot placement="inline" force className="mt-6" />
      </main>

      {/* Prompt de senha para sala privada */}
      <Dialog
        open={!!passwordPrompt}
        onOpenChange={(open) => {
          if (!open) {
            setPasswordPrompt(null);
            setEnteredPassword("");
          }
        }}
      >
        <DialogContent className="card-mystic !fixed left-[50%] top-[50%] !translate-x-[-50%] !translate-y-[-50%] w-[calc(100vw-2rem)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" /> Sala privada
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Esta sala requer senha. Solicite-a ao criador para entrar.
            </p>
            <Input
              type="text"
              placeholder="Digite a senha"
              value={enteredPassword}
              onChange={(e) => setEnteredPassword(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') void submitPrivatePassword();
              }}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPasswordPrompt(null);
                  setEnteredPassword("");
                }}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 btn-mystic text-white"
                onClick={() => void submitPrivatePassword()}
                disabled={passwordChecking || !enteredPassword}
              >
                {passwordChecking ? 'Verificando...' : 'Entrar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Duels;

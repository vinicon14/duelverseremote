/**
 * DuelVerse - Plataforma de Duelos Online Yu-Gi-Oh!
 * Desenvolvido por Vinícius
 * 
 * Este é o arquivo principal da aplicação React.
 * Configura o roteamento, providers globais e listeners de autenticação.
 */
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConditionalMonetagLoader } from "@/components/ConditionalMonetagLoader";
import { UniversalNewTabBlocker } from "@/components/UniversalNewTabBlocker";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from '@supabase/supabase-js';
import { DuelCallNotification } from "@/components/DuelCallNotification";
import { useDuelInviteResponse } from "@/hooks/useDuelInviteResponse";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { DynamicTheme } from "@/components/DynamicTheme";
import { ProAdCleaner } from "@/components/ProAdCleaner";
import { NativePermissionPrompt } from "@/components/NativePermissionPrompt";
import { OnboardingTutorial } from "@/components/OnboardingTutorial";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { PageNavigationArrows } from "@/components/PageNavigationArrows";
import { UnifiedPageLoader } from "@/components/UnifiedPageLoader";
import { BackgroundMusic } from "@/components/BackgroundMusic";
import { SoundEffectsProvider } from "@/components/SoundEffectsProvider";

import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { initPushNotifications } from "@/lib/push";

import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSubscriptionExpirationCheck } from "@/hooks/useSubscriptionExpirationCheck";
import { useDiscordPresence } from "@/hooks/useDiscordPresence";
import { isRunningInsideDiscord } from "@/hooks/useDiscordActivity";
import { TcgProvider, normalizeTcgType, useTcg } from "./contexts/TcgContext";
import { recordSignupAttribution } from "./utils/attribution";
import { resolveReturnTo } from "./utils/returnTo";
import { resolveLegacyRedirect } from "./utils/navigation";
const Home = lazy(() => import("./pages/Home"));
const Landing = lazy(() => import("./pages/Landing"));
const GetStarted = lazy(() => import("./pages/GetStarted"));
const LandingSEO = lazy(() => import("./pages/LandingSEO"));
const Admin = lazy(() => import("./pages/Admin"));
const Auth = lazy(() => import("./pages/Auth"));
const Duels = lazy(() => import("./pages/Duels"));
const PartyRooms = lazy(() => import("./pages/PartyRooms"));
const PartyRoom = lazy(() => import("./pages/PartyRoom"));
const DuelRoom = lazy(() => import("./pages/DuelRoom"));
const JoinDuel = lazy(() => import("./pages/JoinDuel"));
const MatchInvite = lazy(() => import("./pages/MatchInvite"));
const Profile = lazy(() => import("./pages/Profile"));
const Ranking = lazy(() => import("./pages/Ranking"));
const Friends = lazy(() => import("./pages/Friends"));
const Tournaments = lazy(() => import("./pages/Tournaments"));
const CreateTournament = lazy(() => import("./pages/CreateTournament"));
const TournamentDetail = lazy(() => import("./pages/TournamentDetail"));
const TournamentLobby = lazy(() => import("./pages/TournamentLobby"));
const Matchmaking = lazy(() => import("./pages/Matchmaking"));
const Store = lazy(() => import("./pages/Store"));
const GoPro = lazy(() => import("./pages/GoPro"));
const DuelCoins = lazy(() => import("./pages/DuelCoins"));
const JudgePanel = lazy(() => import("./pages/JudgePanel"));
const FriendChat = lazy(() => import("./pages/FriendChat"));
const MatchGallery = lazy(() => import("./pages/MatchGallery"));
const VideoShare = lazy(() => import("./pages/VideoShare"));
const News = lazy(() => import("./pages/News"));
const InstallApp = lazy(() => import("./pages/InstallApp"));
const DiscordActivity = lazy(() => import("./pages/DiscordActivity"));
const HowToPlayYugiohOnline = lazy(() => import("./pages/HowToPlayYugiohOnline"));
const DeckBuilderYugioh = lazy(() => import("./pages/DeckBuilderYugioh"));
const YugiohTournaments = lazy(() => import("./pages/YugiohTournaments"));
const YugiohRemoteDuel = lazy(() => import("./pages/YugiohRemoteDuel"));
const DuelverseDiscord = lazy(() => import("./pages/DuelverseDiscord"));
const DuelingBookAlternativa = lazy(() => import("./pages/DuelingBookAlternativa"));
const YugiohOmegaAlternativa = lazy(() => import("./pages/YugiohOmegaAlternativa"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PhoneConnect = lazy(() => import("./pages/PhoneConnect"));
const PhoneCameraMode = lazy(() => import("./pages/PhoneCameraMode"));
import { RequireDesktop } from "./components/RequireDesktop";
import { PhonePairFab } from "./components/desktop/PhonePairFab";
import { MobileConnectFab } from "./components/MobileConnectFab";
import { WhatsAppButton } from "./components/WhatsAppButton";
import { FloatingCardSearchMount } from "./components/duel/FloatingCardSearchMount";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { ProUpsellBanner } from "./components/ProUpsellBanner";

const DeckBuilder = lazy(() => import("./pages/DeckBuilder"));
const GenesisDeckBuilder = lazy(() => import("./pages/GenesisDeckBuilder"));
const RushDuelDeckBuilder = lazy(() => import("./pages/RushDuelDeckBuilder"));
const ProfileSelect = lazy(() => import("./pages/ProfileSelect"));
const CreateWeeklyTournament = lazy(() => import("./pages/CreateWeeklyTournament"));
const WeeklyTournaments = lazy(() => import("./pages/WeeklyTournaments"));
const MyTournaments = lazy(() => import("./pages/MyTournaments"));
const TournamentManager = lazy(() => import("./pages/TournamentManager"));
const TransferHistory = lazy(() => import("./pages/TransferHistory"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const MyItems = lazy(() => import("./pages/MyItems"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const BuyDuelCoins = lazy(() => import("./pages/BuyDuelCoins"));
const Wallet = lazy(() => import("./pages/Wallet"));
const ProHome = lazy(() => import("./pages/pro/ProHome"));
const ProDuels = lazy(() => import("./pages/pro/ProDuels"));
const ProTournaments = lazy(() => import("./pages/pro/ProTournaments"));
import { ProRouteGuard } from "./components/ProRouteGuard";
import { LocalizedRoute } from "./components/LocalizedRoute";
import { SUPPORTED_LANGUAGES } from "./i18n/countries";

const queryClient = new QueryClient();

const supportedLanguageCodes = new Set(SUPPORTED_LANGUAGES.map((language) => language.code));

const LegacyLanguageRedirect = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const legacyLang = params.get("lang");
    if (!legacyLang || !supportedLanguageCodes.has(legacyLang as any)) return;

    params.delete("lang");
    const normalizedPath = location.pathname === "/" ? "/" : location.pathname.replace(/\/$/, "");
    const prefix = legacyLang === "pt-BR" ? "" : `/${legacyLang}`;
    const nextPath = normalizedPath === "/" ? `${prefix || "/"}` : `${prefix}${normalizedPath}`;
    const nextSearch = params.toString();

    navigate(`${nextPath}${nextSearch ? `?${nextSearch}` : ""}${location.hash}`, { replace: true });
  }, [location, navigate]);

  return null;
};

/** Old bookmarks keep working; the query string (UTMs, plan, returnTo) follows the redirect. */
const LegacyRedirect = () => {
  const location = useLocation();
  const target = resolveLegacyRedirect(location.pathname, location.search);
  return target ? <Navigate to={target} replace /> : <NotFound />;
};

// Componente que redireciona baseado no estado de autenticação
const HomePage = ({ user }: { user: User | null }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user || location.pathname !== "/") return;
    const returnTo = resolveReturnTo(null, location.search);
    if (returnTo) navigate(returnTo, { replace: true });
  }, [location.pathname, location.search, navigate, user]);

  if (user) return <Home />;
  if (isRunningInsideDiscord()) return <Auth />;
  return <Landing />;
};

// Componente que resolve automaticamente o deck builder com base no TCG ativo
const ActiveDeckBuilderRoute = () => {
  const { activeTcg } = useTcg();
  const [searchParams] = useSearchParams();
  const format = searchParams.get("format");
  if (format === "genesis") return <GenesisDeckBuilder />;
  if (format === "rush" || format === "rush_duel") return <RushDuelDeckBuilder />;
  if (format === "advanced") return <DeckBuilder />;
  if (activeTcg === "genesis") return <GenesisDeckBuilder />;
  if (activeTcg === "rush_duel") return <RushDuelDeckBuilder />;
  return <DeckBuilder />;
};

// Navegação pedida pelo service worker (clique em notificação) na MESMA aba
const SWNavigateListener = () => {
  const navigate = useNavigate();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== "NAVIGATE" || typeof e.data.url !== "string") return;
      try {
        const u = new URL(e.data.url, window.location.origin);
        if (u.origin === window.location.origin) navigate(u.pathname + u.search + u.hash);
      } catch { /* ignore */ }
    };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, [navigate]);
  return null;
};

// Componente interno que fica dentro do Router para usar useNavigate
const RouterContent = ({ user }: { user: User | null }) => {
  return (
    <>
    <SWNavigateListener />
    <Suspense fallback={
      <div className="flex-1 w-full flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <Routes>
        <Route path="/" element={<HomePage user={user} />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/comece" element={<GetStarted />} />
        <Route path="/duelverse-yugioh-duelos-online" element={<LandingSEO />} />
        <Route path="/como-jogar-yugioh-online" element={<HowToPlayYugiohOnline />} />
        <Route path="/deck-builder-yugioh" element={<DeckBuilderYugioh />} />
        <Route path="/torneios-yugioh-online" element={<YugiohTournaments />} />
        <Route path="/yugioh-remote-duel" element={<RequireDesktop featureName="O Remote Duel"><YugiohRemoteDuel /></RequireDesktop>} />
        <Route path="/duelverse-discord" element={<DuelverseDiscord />} />
        <Route path="/dueling-book-alternativa" element={<RequireDesktop featureName="A Arena Digital"><DuelingBookAlternativa /></RequireDesktop>} />
        <Route path="/yugioh-omega-alternativa" element={<RequireDesktop featureName="A Arena Digital"><YugiohOmegaAlternativa /></RequireDesktop>} />

        {/* Mobile-only: phone as auxiliary camera */}
        <Route path="/phone-connect" element={<PhoneConnect />} />
        <Route path="/phone-camera" element={<PhoneCameraMode />} />

        {/* Localized public SEO routes */}
        <Route path="/:lang" element={<LocalizedRoute component={Landing} />} />
        <Route path="/:lang/duelverse-yugioh-duelos-online" element={<LocalizedRoute component={LandingSEO} />} />
        <Route path="/:lang/como-jogar-yugioh-online" element={<LocalizedRoute component={HowToPlayYugiohOnline} />} />
        <Route path="/:lang/deck-builder-yugioh" element={<LocalizedRoute component={DeckBuilderYugioh} />} />
        <Route path="/:lang/torneios-yugioh-online" element={<LocalizedRoute component={YugiohTournaments} />} />
        <Route path="/:lang/yugioh-remote-duel" element={<LocalizedRoute component={YugiohRemoteDuel} />} />
        <Route path="/:lang/duelverse-discord" element={<LocalizedRoute component={DuelverseDiscord} />} />
        <Route path="/:lang/dueling-book-alternativa" element={<LocalizedRoute component={DuelingBookAlternativa} />} />
        <Route path="/:lang/yugioh-omega-alternativa" element={<LocalizedRoute component={YugiohOmegaAlternativa} />} />

        <Route path="/admin" element={<Admin />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/duels" element={<Duels />} />
        <Route path="/party" element={<PartyRooms />} />
        <Route path="/party/:id" element={<PartyRoom />} />
        <Route path="/duel/:id" element={<RequireDesktop featureName="A sala de duelo" allowMobile><DuelRoom /></RequireDesktop>} />
        <Route path="/join/:duelId" element={<RequireDesktop featureName="Entrar em partidas"><JoinDuel /></RequireDesktop>} />
        <Route path="/m/:inviteId" element={<RequireDesktop featureName="Convites de partida"><MatchInvite /></RequireDesktop>} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:userId" element={<Profile />} />
        <Route path="/ranking" element={<Ranking />} />
        <Route path="/friends" element={<Friends />} />
        <Route path="/chat/:friendId" element={<FriendChat />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/create-tournament" element={<CreateTournament />} />
        <Route path="/tournaments/:id" element={<TournamentDetail />} />
        <Route path="/tournaments/:id/lobby" element={<TournamentLobby />} />
        <Route path="/matchmaking" element={<RequireDesktop featureName="O matchmaking"><Matchmaking /></RequireDesktop>} />
        <Route path="/duelcoins" element={<LegacyRedirect />} />
        <Route path="/judge-panel" element={<JudgePanel />} />
        <Route path="/store" element={<LegacyRedirect />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/go-pro" element={<GoPro />} />
        <Route path="/virar-pro" element={<GoPro />} />
        <Route path="/news" element={<News />} />
        <Route path="/gallery" element={<MatchGallery />} />
        <Route path="/video/:id" element={<VideoShare />} />
        
        <Route path="/deck-builder" element={<ActiveDeckBuilderRoute />} />
        <Route path="/genesis" element={<LegacyRedirect />} />
        <Route path="/rush-duel" element={<LegacyRedirect />} />
        <Route path="/advanced" element={<LegacyRedirect />} />
        <Route path="/profile-select" element={<ProfileSelect />} />
        <Route path="/weekly-tournaments" element={<LegacyRedirect />} />
        <Route path="/create-weekly-tournament" element={<LegacyRedirect />} />
        <Route path="/my-tournaments" element={<MyTournaments />} />
        <Route path="/tournament-manager" element={<TournamentManager />} />
        <Route path="/transfer-history" element={<LegacyRedirect />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/my-items" element={<LegacyRedirect />} />
        <Route path="/my-orders" element={<LegacyRedirect />} />
        <Route path="/buy-duelcoins" element={<LegacyRedirect />} />
        <Route path="/install-app" element={<InstallApp />} />
        <Route path="/discord-activity" element={<DiscordActivity />} />

        {/* PRO routes - guarded; reuse standard pages so they always work */}
        <Route path="/pro/home" element={<ProRouteGuard><ProHome /></ProRouteGuard>} />
        <Route path="/pro/matchmaking" element={<ProRouteGuard><RequireDesktop featureName="O matchmaking"><Matchmaking /></RequireDesktop></ProRouteGuard>} />
        <Route path="/pro/duels" element={<ProRouteGuard><RequireDesktop featureName="As partidas PRO"><ProDuels /></RequireDesktop></ProRouteGuard>} />
        <Route path="/pro/tournaments" element={<ProRouteGuard><ProTournaments /></ProRouteGuard>} />
        <Route path="/pro/friends" element={<ProRouteGuard><Friends /></ProRouteGuard>} />
        <Route path="/pro/ranking" element={<ProRouteGuard><Ranking /></ProRouteGuard>} />
        <Route path="/pro/news" element={<ProRouteGuard><News /></ProRouteGuard>} />
        <Route path="/pro/gallery" element={<ProRouteGuard><MatchGallery /></ProRouteGuard>} />
        <Route path="/pro/deck-builder" element={<ProRouteGuard><ActiveDeckBuilderRoute /></ProRouteGuard>} />
        <Route path="/pro/duelcoins" element={<ProRouteGuard><DuelCoins /></ProRouteGuard>} />
        <Route path="/pro/store" element={<ProRouteGuard><Store /></ProRouteGuard>} />

        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    </>
  );
};

const MainAppContent = () => {
  const [user, setUser] = useState<User | null>(null);

  useSubscriptionExpirationCheck();
  
  // Enable realtime notifications
  useRealtimeNotifications(user?.id);

  // Initialize modular push notification providers (web push + Monetag)
  useEffect(() => {
    initPushNotifications().catch(() => undefined);
  }, []);

  
  // Listen for duel invite responses (accepted/rejected)
  useDuelInviteResponse(user?.id);
  
  // Enable online status tracking
  useOnlineStatus();

  // Mark user as "Jogando DuelVerse" on linked Discord servers while logged in
  useDiscordPresence(user?.id);

  const syncNativeAuth = (session: { access_token: string; refresh_token?: string; user?: { id?: string } } | null) => {
    const nativeBridge = (window as any).DuelVerseNative;

    if (nativeBridge?.setAuthSession && session?.access_token && session?.user?.id) {
      nativeBridge.setAuthSession(
        session.access_token,
        session.refresh_token || '',
        session.user.id,
      );
    } else if (nativeBridge?.clearAuthSession) {
      nativeBridge.clearAuthSession();
    }
  };

  useEffect(() => {
    const normalizedTcg = normalizeTcgType(localStorage.getItem('activeTcg'));
    localStorage.setItem('activeTcg', normalizedTcg);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null);

        // Sync auth state with Electron desktop app
        if ((window as any).electronAPI?.syncAuth) {
          if (session?.access_token && session?.user?.id) {
            (window as any).electronAPI.syncAuth(session.access_token, session.user.id);
          }
        }

        syncNativeAuth(session);

        // Atribuição de cadastro (first-touch): no máximo 1 RPC por usuário por carregamento
        // de página e nenhuma para contas com mais de ~24h (dedupe interno, nunca rejeita).
        void recordSignupAttribution(supabase, session?.user);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);

      if ((window as any).electronAPI?.syncAuth && session?.access_token && session?.user?.id) {
        (window as any).electronAPI.syncAuth(session.access_token, session.user.id);
      }

      syncNativeAuth(session);

      void recordSignupAttribution(supabase, session?.user);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <BrowserRouter>
      <DynamicTheme />
      <UniversalNewTabBlocker />
      <ConditionalMonetagLoader />
      <ProAdCleaner />
      <DuelCallNotification currentUserId={user?.id} />
      <NotificationPrompt />
      <LegacyLanguageRedirect />
      <NativePermissionPrompt userId={user?.id} />
      <OnboardingTutorial userId={user?.id} />
      <AnimatedBackground />
      <div className="hidden md:block">
        <PageNavigationArrows />
        <WhatsAppButton />
      </div>
      <UnifiedPageLoader />
      <BackgroundMusic />
      <SoundEffectsProvider />
      <PhonePairFab />
      <MobileConnectFab />
      <FloatingCardSearchMount />
      <div className="router-view-animate">
        <RouterContent user={user} />
      </div>
      <ProUpsellBanner />
      <MobileBottomNav userId={user?.id} />
    </BrowserRouter>
  );
};

const AppContent = () => {
  // Full DuelVerse runs inside Discord Embedded App (Activity) as well.
  // Previously we short-circuited to a minimal shell — now users get the
  // complete app experience directly inside Discord.
  return <MainAppContent />;
};


import { PhoneStreamProvider } from "./contexts/PhoneStreamContext";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TcgProvider>
      <PhoneStreamProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppContent />
        </TooltipProvider>
      </PhoneStreamProvider>
    </TcgProvider>
  </QueryClientProvider>
);

export default App;
/* LIVE-RELOAD */

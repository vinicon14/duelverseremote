# Plano de execução — Duelverse UX rework

## Fase 1 — Funil do duelo (concluída nesta etapa, não publicada)
- [x] Testes primeiro: `tests/unit/duelFunnel.test.ts` (destino pós-login, decisão do /join).
- [x] `src/utils/returnTo.ts` + `Auth.tsx` passa a aceitar `?returnTo=` com segurança (antes ignorado: links /join e sessão expirada voltavam para a Home).
- [x] `src/utils/joinRoute.ts` + `JoinDuel.tsx`: visitante não recebe mais "Sala não encontrada" falso; erro de rede com nova tentativa.
- [x] `MatchInvite.tsx`: "Tentar de novo".
- [x] `Home.tsx`: próximo passo no celular. Chave `home.mobileWatchDesc` nos 16 idiomas.
- Verificação: `npx vitest run`, Playwright em /join/:id deslogado (1280 e 390).
- Bloqueado (banco): senha privada por RPC; registro de falhas de chamada.
- Pendente: conferir o retorno após login com Google/Discord (OAuth perde a query).

## Fase 2 — Navegação (implementada, não publicada)
- [x] `src/utils/navigation.ts`: cinco grupos de menu e redirecionamentos legados preservando UTMs/`returnTo`/`plan`.
- [x] `Navbar.tsx`: grupos Jogar, Torneios, Deck, Loja e Comunidade; links admin/juiz preservados.
- [x] Carteira única em `/wallet` com abas DuelCoins, compra, itens, pedidos e histórico; páginas antigas redirecionam.
- [x] `/store` → `/marketplace?source=official`; `/weekly-tournaments` → `/tournaments?mode=weekly`.
- [x] `/deck-builder?format=advanced|genesis|rush` escolhe o construtor sem depender do TCG ativo.
- [x] Links internos atualizados para as rotas canônicas (onboarding, perfil, torneios, upsell PRO).
- [x] Testes: `tests/unit/navigation.test.ts`; suíte completa 149 testes passando.
- [ ] Checkpoint visual: Playwright em todos os itens de menu, 1280 e 390, sem 404.

## Fase 3 — Idioma consistente (parcial)
- [x] `index.html` com `lang="en"` coerente com os meta tags em inglês.
- [x] `SEOHead` já define `<html lang>` e `hreflang` por rota; mantido.
- [x] Novas chaves de menu/carteira/torneio semanal adicionadas aos 16 idiomas.
- [x] Páginas do funil usam `t()` (Fase 1).
- [ ] Capturas em en, es e pt-BR para revisão visual.

## Fase 4 — Dividir arquivos grandes (extração de helpers puros concluída)
- [x] `Marketplace`: tipos, `EMPTY_PRODUCT`, `categoryLabels` e `selectMarketplaceProducts` extraídos.
- [x] `TournamentDetail`: `isReadyForCompletion`, `getStatusColor`, `canGenerateNextRound`, `getRoundLabel` extraídos.
- [x] `WebRTCVideoCall`: `buildRemoteSlots`, `isVirtualCamera` e `stabilizeVideoTrack` extraídos.
- [x] `DuelRoom`: `formatDuelTime` e `PlayerKey` extraídos.
- [x] Testes de regressão: `tests/unit/reworkHelpers.test.ts`; `tsc --noEmit` e `bun run build` limpos.
- [ ] Divisão de UI/hooks com estado (maior risco) adiada para não alterar comportamento sem testes de cenário.

## Fase 5 — Dependências externas e publicação
TURN Cloudflare (tokens do usuário), chave das notificações, slot inline do AdSense, testes com 2 computadores, Discord e cara ou coroa. Publicar ao final.

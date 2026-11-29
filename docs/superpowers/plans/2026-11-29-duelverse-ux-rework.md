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

## Fase 2 — Navegação
Menus em 5 grupos; Party no celular; unir Loja/Marketplace/Carteira, torneios semanais, rotas /pro/* e entrada de deck. Redirecionamentos com a query preservada. Checkpoint: Playwright em todos os itens de menu, 1280 e 390, sem 404.

## Fase 3 — Idioma consistente
Cabeçalho do index.html coerente; meta e `lang` por página SEO; `hreflang`; migrar textos fixos para `t()` pela ordem do funil. Checkpoint: zero texto fixo nas páginas do funil e capturas em en, es e pt-BR.

## Fase 4 — Dividir arquivos grandes
DuelRoom, WebRTCVideoCall, Marketplace e TournamentDetail, sem mudar comportamento. Checkpoint: todos os testes e o build passando.

## Fase 5 — Dependências externas e publicação
TURN Cloudflare (tokens do usuário), chave das notificações, slot inline do AdSense, testes com 2 computadores, Discord e cara ou coroa. Publicar ao final.

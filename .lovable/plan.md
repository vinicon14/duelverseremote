# Rework do DuelVerse: navegação, fluxos e correções

Critério principal: **duelos finalizados com resultado registrado por semana**. Toda mudança precisa encurtar o caminho "chegar → ter deck → achar oponente → duelar → registrar resultado", ou consertar algo que hoje impede esse caminho. **Status:** direção aprovada. A marca e as URLs públicas são preservadas. O rework é feito em fases, e a publicação só acontece ao final de todas elas, já autorizada pelo Vinicius.

## Especificação Duelverse 2.0 — 13/12/2026

O usuário enviou `Documento_Conceitual_do_Duelverse.md` e pediu a implementação integral. Este documento passa a orientar as fases restantes, com estas decisões explícitas:

- **Sem microtransações estéticas:** vendas avulsas de sleeves, playmats e avatares serão removidas. A monetização fica concentrada em Duelverse Pro e inscrições de torneios. Links antigos devem continuar resolvendo para uma área válida, sem apagar dados por conta própria.
- **Menu principal com quatro abas:** Duelos, Torneios, Deckbuild e Amigos, confirmado pelo usuário. O painel administrativo permanece separado.
- **Arena Smart Click:** clique na carta e clique no destino substituem o fluxo principal de arrastar; matérias Xyz são selecionadas no campo e acopladas automaticamente.
- **Regras competitivas:** somente vitória/derrota, derrota/vitória ou derrota dupla; bye recebe uma vitória; sala é excluída quando fica sem ocupantes.
- **Restrições preservadas:** celular continua somente como espectador em duelos; Party mantém o dock inferior; nenhuma RLS fica mais aberta; nenhum segredo ou integração externa é inventado.

## 1. O que existe hoje (lido no repositório)

- 76 rotas em `src/App.tsx`, 55 páginas. As maiores são `DuelRoom.tsx` (1820 linhas), `Marketplace.tsx` (1263), `TournamentDetail.tsx` (1216) e `WebRTCVideoCall.tsx` (~2440).
- **Rotas que se repetem:**
  - 4 editores de deck: `/deck-builder`, `/advanced`, `/genesis`, `/rush-duel`.
  - 2 lojas: `/store` e `/marketplace`, mais `/duelcoins`, `/buy-duelcoins`, `/my-items` e `/my-orders`.
  - 2 tipos de torneio: `/tournaments` e `/weekly-tournaments`, com `/create-tournament`, `/create-weekly-tournament`, `/my-tournaments` e `/tournament-manager`.
  - 11 rotas `/pro/*` que só repetem as rotas normais com `ProRouteGuard`.
  - 3 jeitos de entrar num duelo: `/join/:duelId`, `/m/:inviteId` e `/matchmaking`.
- **Menus:** `Navbar.tsx` tem 7 itens principais e 7 secundários. `MobileBottomNav.tsx` tem 5 itens (Duelos, Torneios, Deck, Loja, Perfil), mas não tem Party, que no computador é o 2º item.
- **Idioma:**
  - `src/i18n/index.ts` escolhe o idioma pelo que está salvo, depois pelo navegador e por fim pelo país (ipapi). Se nada funcionar, usa inglês.
  - `index.html` declara `lang="pt-BR"`, mas o título, a descrição, as tags OG/Twitter e o JSON-LD estão em inglês.
  - As páginas públicas de SEO têm endereço em português (`/como-jogar-yugioh-online`, `/torneios-yugioh-online`). Elas também existem em `/:lang/...`.
  - Só cerca de 25 das 55 páginas usam `useTranslation`. Quase 190 telas continuam com textos fixos em pt-BR.
  - Resultado: o mesmo visitante vê uma mistura de inglês (cabeçalho e prévia do link), português (telas sem tradução) e o idioma que foi detectado.
- **Testes existentes:** `tests/unit` (iceServers, webrtcSession), `tests/e2e/webrtc-two-peers.mjs`, `tests/sql` e `tests/webrtc-recovery.test.cjs`.

## 2. Regras que continuam valendo (nenhuma fase pode quebrar)

- Uma conta joga um só TCG. Magic/MTG não existe mais.
- No celular, duelos são só para assistir. A Party mantém o dock inferior.
- Pix só em pt-BR. Produtos físicos só no Brasil. Torneio só no país onde foi criado.
- Sem anúncios para PRO, nas landing pages, em `/auth` e nas salas. Monetag fica desligado.
- Não inventar preços nem métricas.
- Só administradores apagam mensagens do chat global.
- Toda RLS atual fica como está, ou fica mais restrita. Nunca mais aberta.
- Edge functions continuam usando `auth.getUser(jwt)`.
- `get-ice-servers` continua juntando vários TURN.
- Publicar só com autorização.

## 3. O que é falha de código e o que depende de fora

**Dá para corrigir no código:**

1. A senha de salas privadas de duelo e de Party é conferida no navegador e pode ser lida por qualquer pessoa logada. Proposta (exige banco, bloqueada): criar a RPC `join_private_room(id, senha)` com SECURITY DEFINER e esconder a coluna. São os 2 findings que ficaram abertos.
2. Não existe registro de chamadas que falham, então "os jogadores não se veem" não tem diagnóstico. Proposta: tabela de falhas lida só por admin. **Não autorizada**: exige mudança no banco e fica bloqueada até aprovação explícita.
3. O resultado do duelo ainda não foi testado de ponta a ponta. É preciso conferir o caminho DuelRoom → `match_history` (e os triggers do Battle Pass) → Ranking, e consertar o que travar.
4. Mistura de idiomas: o cabeçalho de `index.html` está em inglês, e as telas sem `t()` estão em português.
5. Falta Party no menu do celular, há rotas repetidas e existem 3 fluxos de entrada em duelo.
6. Criação de sala pelo Discord sem teste. O cara ou coroa também nunca foi testado com 2 jogadores.

**Depende de serviço, segredo ou configuração de fora (o código não resolve):**

- Cota do Metered TURN e a reserva na Cloudflare: o usuário precisa mandar o Turn Token ID e o API Token.
- Notificações automáticas do banco: falta `SUPABASE_SERVICE_ROLE_KEY` no cofre. O caminho alternativo, com `email_queue_service_role_key`, está esperando autorização.
- AdSense: aprovação do domínio e o `adsense_slot_inline`.
- DNS de `notify.duelverse.site` para os e-mails.
- Contas do Mercado Pago e do Stripe, e assinatura dos apps Android/PC.
- Testes de vídeo reais: precisam de 2 computadores. O sandbox não tem ICE/UDP.

## 4. Fases

Cada fase termina num checkpoint. Só avanço depois de você aprovar.

### Fase 0: medição base (só leitura)
- Contar, por SQL, os duelos com resultado por semana nas últimas 8 semanas. Contar também as salas criadas que não chegaram a resultado, e em que status pararam.
- **Checkpoint:** números base registrados no `roadmap.md`, e uma falha de chamada simulada aparecendo para o admin.

### Fase 1: consertar o funil do duelo (maior impacto na métrica)
- Um único fluxo "Jogar": criar ou entrar numa sala → escolher deck (só do TCG ativo) → sala → declarar resultado → confirmar.
- Juntar `/join/:duelId` e `/m/:inviteId` num só tratamento de convite, mantendo os links antigos como redirecionamento.
- Senha de sala privada no servidor (RPC): exige banco, **bloqueada** até aprovação explícita.
- Tela de fim de duelo sempre com "registrar resultado", e o estado pendente visível se só um jogador confirmou.
- **Checkpoint verificável:**
  - Teste automatizado: 2 usuários de teste criam a sala, o resultado vai para `match_history` e o Ranking e o Battle Pass atualizam.
  - Sala privada: senha errada é recusada, senha certa entra, e a senha não aparece em `select` feito pelo cliente.
  - Teste unitário para cada regra (recusa da senha, resultado sem duplicar).

### Fase 2: navegação
- Menu do computador com 5 grupos: Jogar (Duelos, Party, Matchmaking), Torneios, Deck, Loja, Comunidade (Ranking/Battle Pass, Galeria, Amigos, Notícias).
- Menu do celular com Party no lugar certo. Party é permitida no celular.
- Unir `/store` dentro de `/marketplace`, com o filtro Oficial. DuelCoins, Itens e Pedidos viram abas da Carteira.
- Unir torneios semanais em `/tournaments` como um filtro.
- Trocar `/pro/*` por guarda e selo PRO dentro das rotas normais.
- Deck: uma entrada com seletor de formato (Advanced, Genesis, Rush). Os editores atuais continuam por dentro.
- Todas as rotas antigas viram `Navigate` (nenhum link quebra, nem os que o PWA ou o app guardaram).
- **Checkpoint:** Playwright a 1280 e a 390 percorre todos os itens de menu sem 404. Lista das rotas antigas → nova, com teste.

### Fase 3: idioma consistente (sem trocar a marca)
- A marca "Duelverse" não muda. O que muda é a coerência do idioma.
- Cabeçalho neutro em inglês. As páginas de SEO em pt passam a ter `lang` e meta próprios (pt-BR) via `LocalizedRoute`, mais `hreflang` entre as versões `/:lang`.
- `lang` do `index.html` alinhado com o conteúdo inicial (en) até o i18n assumir.
- Passar as telas restantes para `t()`, em ordem de tráfego: funil da Fase 1 → menus → Torneios → Loja → Admin por último. Faltando chave, cair em en, nunca em pt fixo.
- Seletor de idioma visível no rodapé e no menu, além do Perfil.
- **Checkpoint:** script que acusa string fixa em JSX nas páginas do funil (zero). Teste em que cada idioma carrega sem chave faltando nas telas do funil. Capturas com `navigator` em en, es e pt-BR.

### Fase 4: dividir os arquivos grandes, sem mudar comportamento
- `DuelRoom.tsx`: separar placar e LP, controles, resultado e espectador.
- `WebRTCVideoCall.tsx`: separar sinalização, peers, recuperação de câmera e espectador, aproveitando `webrtcSession.ts`.
- `Marketplace.tsx` e `TournamentDetail.tsx`: separar em seções.
- **Checkpoint:** `tests/unit`, `webrtc-recovery`, e2e de 2 peers e o teste da Fase 1 passando, com o build limpo.

### Fase 5: itens que esperam você ou serviços de fora
- Cloudflare TURN, a chave das notificações, o slot inline do AdSense, o teste pelo Discord, o cara ou coroa e o espectador com 2 dispositivos reais.
- **Checkpoint:** cada item marcado no `roadmap.md` com quem resolve. Depois, publicar com sua autorização e comparar a métrica com a Fase 0 após 2 semanas.

## Detalhes técnicos

- Banco: nenhuma mudança sem aprovação explícita. RPC de senha e tabela de falhas são propostas bloqueadas. Nenhum outro finding de segurança é tocado.
- Redirecionamentos ficam em `App.tsx` com `<Navigate replace>`, preservando a query string (UTMs, `?plan=`, `returnTo`).
- Testes novos em `tests/unit` e `tests/e2e`, com no máximo 2 workers.
- O `AGENTS.md` recebe as regras de estrutura novas: um fluxo de convite, a carteira unificada e `/pro` como guarda.

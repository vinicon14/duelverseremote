# Duelverse UX Polish — Design Spec

**Data:** 2026-11-29  
**Status:** Aprovado pelo usuário (Seções 1-2), pronto para plano de implementação  
**Escopo:** Opção 1 — polimento focado, sem reestruturação grande  
**Não escopo:** WebRTC/DuelRoom realtime/timers/refs, DB/RLS/secrets/integrações externas, deploy automático além do já autorizado por fluxo separado

## Contexto

O Duelverse já passou por rework de funil, navegação/carteira/redirecionamentos e extrações seguras de helpers. O commit `0b750289` está em `origin/main` e deploy produção foi disparado (`deployment_id=5f27fbb1-b8d8-48bd-9bcb-c33e163c930b`, `duelverseremote.lovable.app`, status pendente no momento da spec).

Pedido atual: “melhore o menu deixe o battle pass mais visivel no ranking faça varias coisas para melhorar a experiencia do usuario”. Usuário escolheu pacote amplo controlado (C): menu + Battle Pass visível no Ranking + Home/Duelos/Loja/Carteira.

## Objetivos

- Tornar Battle Pass fácil de encontrar e entender, principalmente no Ranking.
- Deixar navegação mais clara sem quebrar destinos/URLs existentes.
- Melhorar próximos passos e CTAs em Home, Duelos, Marketplace e Carteira.
- Reduzir atrito com estados vazios/carregamento/filtros.
- Preservar marca Duelverse, identidade roxa, rotas e query strings.

## Guardrails

- Preservar URLs; redirects legados continuam funcionando.
- Sem mudanças de DB, RLS, secrets, edge functions ou integrações externas.
- Não alterar comportamento sensível de duelo: `DuelRoom`, WebRTC, timers, refs, realtime.
- Reutilizar hooks/dados existentes (`useBattlePass`, `getNextLevelInfo`, navegação atual).
- Mudanças pequenas e testáveis; validar com `test:unit`, `tsc --noEmit`, `build`.

## Seção 1 — Menu + Battle Pass no Ranking

### Navbar / Navegação

**Arquivos:** `src/utils/navigation.ts`, `src/components/Navbar.tsx`, `src/components/MobileBottomNav.tsx` (somente se necessário), testes `tests/unit/navigation.test.ts`.

- Manter 5 grupos desktop: Jogar, Torneios, Deck, Loja, Comunidade.
- Adicionar destino Battle Pass visível: `/ranking?tab=battlepass`. Posição recomendada: Comunidade, próximo a Ranking; label claro “Battle Pass”.
- Destacar item ativo com estilo mais óbvio; reduzir peso visual dos labels de grupo.
- Mobile: manter dock de 5 itens atual. Expor Battle Pass no menu/sheet mobile e/ou link secundário visível; não adicionar 6º item ao dock sem necessidade forte.

### Ranking / Battle Pass Hero

**Arquivos:** `src/pages/Ranking.tsx`, novo `src/components/battlepass/BattlePassRankingCard.tsx` (ou nome equivalente), possivelmente `src/components/battlepass/BattlePass.tsx` apenas para props de âncora/scroll se necessário.

- Acima das tabs, mostrar card de Battle Pass sempre que houver dados/carregamento tratável.
- Conteúdo do card: nome da temporada, nível atual, vitórias, progresso até próximo nível, “faltam X vitórias”, estado PRO/Grátis, CTA principal.
- CTA principal: “Ver Battle Pass” quando na aba Ranking; “Ver Ranking” ou “Ir para meu nível” quando já na aba Battle Pass; se houver recompensa resgatável, priorizar “Resgatar recompensa” com comportamento claro.
- `/ranking?tab=battlepass` continua abrindo tab correta.
- Card usa `useBattlePass` + `getNextLevelInfo`; sem duplicar regras de negócio.

### Critérios

- Usuário vê Battle Pass sem precisar descobrir aba escondida.
- Tab Ranking e tab Battle Pass continuam funcionando.
- Sem regressão de navegação/redirects.

## Seção 2 — Home / Duelos / Loja / Carteira

### Home

**Arquivos:** `src/pages/Home.tsx`.

- Adicionar card/CTA de Battle Pass com resumo curto: nível/progresso/faltam X vitórias/CTA.
- Manter Quick Match/Duelos como ações principais; BP é destaque secundário forte, não bloqueante.
- Mobile mantém “próximo passo claro”; incluir caminho para Battle Pass sem poluir.

### Duelos

**Arquivos:** `src/pages/Duels.tsx`.

- Banner contextual discreto: vencer duelos dá progresso no Battle Pass; CTA `/ranking?tab=battlepass`.
- Melhorar clareza de estados vazios/lista: criar duelo/entrar/assistir mais óbvios.
- Não tocar fetch/realtime/cleanup/create/join logic além de UI/copy segura.

### Marketplace

**Arquivos:** `src/pages/Marketplace.tsx`.

- Cabeçalho com contexto e ação clara (Carteira/Saldo/DuelCoins quando aplicável).
- Filtros origem/categoria/busca/ordem com labels/UX mais claros.
- Estado vazio: mensagem específica + CTA “Limpar filtros” ou “Ver loja oficial”.
- Manter fluxo de compra/carrinho/shipping/upload intacto.

### Carteira

**Arquivos:** `src/pages/Wallet.tsx`, possivelmente páginas embutidas somente para props visuais já suportadas.

- Topo com resumo curto do que é a Carteira.
- Abas com labels/ícones/texto mais claros.
- Estados vazios das abas com CTA útil quando a página embutida já suportar ou por wrapper simples sem mudar lógica de dados.

## Copy / i18n

- Novas strings via `t()` com fallback pt-BR seguro.
- Adicionar chaves em `pt-BR`, `en`, `es` no mínimo; replicar chave para outros locales com fallback inglês/pt-BR conforme padrão existente do repo para não quebrar build.
- Evitar texto hardcoded novo em componentes alterados.

## Testes

- Atualizar `tests/unit/navigation.test.ts` para incluir destino Battle Pass no menu/grupo esperado.
- Adicionar teste unitário para card/hero BP se extraído como lógica pura; caso UI simples, cobrir por render test leve.
- Smoke manual/Playwright local nas rotas afetadas: `/`, `/duels`, `/marketplace`, `/wallet`, `/ranking`, `/ranking?tab=battlepass`, mobile 390.
- Verificação final: `bun run test:unit --maxWorkers=2`, `bunx tsc --noEmit -p tsconfig.app.json`, `bun run build`.

## Riscos

- **Navbar crowding:** muitos itens/labels. Mitigar com destaque só no BP e copy curta.
- **i18n incompleto:** chave faltando. Mitigar com fallback e atualização dos locales principais.
- **Regressão de rotas:** garantir `resolveLegacyRedirect` e caminhos canônicos intactos.
- **Mudança acidental de lógica:** limitar diffs a UI/composição; não refatorar hooks de dados sensíveis.

## Critério de pronto

- Battle Pass visível no Ranking antes do conteúdo profundo; tab direta funciona.
- Menu deixa Battle Pass encontrável em desktop e mobile.
- Home/Duelos/Marketplace/Wallet têm próximo passo/CTA mais claro.
- Testes, tsc e build passam.
- Sem alterações em DB/RLS/secrets/WebRTC/fluxos de duelo sensíveis.
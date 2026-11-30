# Duelverse UX Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar o menu mais claro, deixar o Battle Pass muito mais visível no Ranking e melhorar CTAs/estados vazios em Home, Duelos, Marketplace e Carteira, sem mexer em DB/WebRTC/fluxos sensíveis.

**Architecture:** Reuso de hooks e rotas existentes (`useBattlePass`, `getNextLevelInfo`, `navigation.ts`, tabs por query string). Mudanças pequenas e localizadas: navegação, cards de resumo, copy/i18n e estados vazios. Sem refatorar DuelRoom/WebRTC/realtime.

**Tech Stack:** React 18, TypeScript, Vite, React Router, Tailwind, shadcn/ui, i18next, Vitest, Bun.

---

## File Map

- Modify: `src/utils/navigation.ts` — inclui Battle Pass no grupo Comunidade.
- Modify: `tests/unit/navigation.test.ts` — cobre destino Battle Pass.
- Modify: `src/components/Navbar.tsx` — destaque visual/menu item Battle Pass.
- Create: `src/components/battlepass/BattlePassRankingCard.tsx` — card resumo usado no Ranking/Home.
- Create: `tests/unit/battlePassRankingCard.test.tsx` — render leve do card.
- Modify: `src/pages/Ranking.tsx` — hero BP acima das tabs.
- Modify: `src/pages/Home.tsx` — CTA/resumo Battle Pass.
- Modify: `src/pages/Duels.tsx` — banner BP + clareza de CTAs/empty state.
- Modify: `src/pages/Marketplace.tsx` — filtros/empty state/CTA Carteira.
- Modify: `src/pages/Wallet.tsx` — resumo topo e copy de abas.
- Modify: `src/i18n/locales/pt-BR.json`, `en.json`, `es.json` — chaves novas; replicar fallback mínimo nos demais locales se necessário.
- Modify: `docs/superpowers/plans/2026-11-29-duelverse-ux-rework.md` — marcar progresso do polish.

## Task 1: Navegação inclui Battle Pass

**Files:**
- Modify: `src/utils/navigation.ts`
- Modify: `tests/unit/navigation.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { NAV_GROUPS } from "@/utils/navigation";

describe("menu em cinco grupos", () => {
  it("inclui Battle Pass acessível pelo menu", () => {
    const destinations = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.to));
    expect(destinations).toContain("/ranking?tab=battlepass");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/navigation.test.ts`
Expected: FAIL porque o destino ainda não existe no menu.

- [ ] **Step 3: Write minimal implementation**

```ts
{
  id: "community",
  labelKey: "nav.community",
  items: [
    { to: "/ranking", labelKey: "nav.ranking" },
    { to: "/ranking?tab=battlepass", labelKey: "nav.battlePass", defaultValue: "Battle Pass" },
    { to: "/gallery", labelKey: "nav.gallery" },
    { to: "/friends", labelKey: "nav.friends" },
    { to: "/news", labelKey: "nav.news" },
  ],
},
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/navigation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/navigation.ts tests/unit/navigation.test.ts
git commit -m "feat: adiciona battle pass ao menu"
```

## Task 2: Card resumo do Battle Pass

**Files:**
- Create: `src/components/battlepass/BattlePassRankingCard.tsx`
- Create: `tests/unit/battlePassRankingCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { BattlePassRankingCard } from "@/components/battlepass/BattlePassRankingCard";

vi.mock("@/hooks/useBattlePass", () => ({
  useBattlePass: () => ({
    loading: false,
    has_pro: false,
    season: { name: "Season 1", ends_at: "2099-01-01T00:00:00Z", pro_price_duelcoins: 200 },
    progress: { wins: 12, level: 3 },
    levels: [
      { level: 1, wins_required: 0, rewards: [] },
      { level: 3, wins_required: 10, rewards: [] },
      { level: 4, wins_required: 15, rewards: [] },
    ],
  }),
  getNextLevelInfo: () => ({ currentLevel: 3, nextLevel: 4, nextRequirement: 15, missing: 3, percent: 40 }),
}));

describe("BattlePassRankingCard", () => {
  it("mostra progresso e CTA", () => {
    render(<MemoryRouter><BattlePassRankingCard /></MemoryRouter>);
    expect(screen.getByText(/Season 1/i)).toBeInTheDocument();
    expect(screen.getByText(/3/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Battle Pass/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/battlePassRankingCard.test.tsx`
Expected: FAIL com módulo/componente inexistente.

- [ ] **Step 3: Write minimal implementation**

```tsx
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useBattlePass, getNextLevelInfo } from "@/hooks/useBattlePass";

export function BattlePassRankingCard({ compact = false }: { compact?: boolean }) {
  const { loading, season, progress, has_pro, levels } = useBattlePass();
  if (loading || !season) return null;
  const info = getNextLevelInfo(levels, progress.wins);
  return (
    <Card className="card-mystic border-primary/30">
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Battle Pass</p>
            <h2 className="font-bold">{season.name}</h2>
          </div>
          <Button asChild size={compact ? "sm" : "default"}>
            <Link to="/ranking?tab=battlepass">Ver Battle Pass</Link>
          </Button>
        </div>
        <div className="text-sm text-muted-foreground">Nível {info.currentLevel} • {progress.wins} vitórias {has_pro ? "• PRO" : "• Grátis"}</div>
        <Progress value={info.percent} className="h-2" />
        <div className="text-xs text-muted-foreground">
          {info.nextLevel ? `Faltam ${info.missing} vitórias para o nível ${info.nextLevel}` : "Progressão máxima alcançada"}
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/battlePassRankingCard.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/battlepass/BattlePassRankingCard.tsx tests/unit/battlePassRankingCard.test.tsx
git commit -m "feat: adiciona card resumo do battle pass"
```

## Task 3: Battle Pass visível no Ranking

**Files:**
- Modify: `src/pages/Ranking.tsx`
- Modify: `src/components/battlepass/BattlePassRankingCard.tsx` (se precisar prop `activeTab`/CTA)
- Test: `tests/unit/battlePassRankingCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
it("mostra CTA de ranking quando já está no contexto battle pass", () => {
  render(<MemoryRouter><BattlePassRankingCard activeTab="battlepass" /></MemoryRouter>);
  expect(screen.getByRole("link", { name: /Ranking/i })).toHaveAttribute("href", "/ranking");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/battlePassRankingCard.test.tsx`
Expected: FAIL por prop/comportamento ausente.

- [ ] **Step 3: Write minimal implementation**

```tsx
// BattlePassRankingCard.tsx
type Props = { compact?: boolean; activeTab?: "ranking" | "battlepass" };
const cta = activeTab === "battlepass"
  ? { to: "/ranking", label: "Ver Ranking" }
  : { to: "/ranking?tab=battlepass", label: "Ver Battle Pass" };
<Button asChild size={compact ? "sm" : "default"}><Link to={cta.to}>{cta.label}</Link></Button>

// Ranking.tsx
<BattlePassRankingCard activeTab={mainTab} />
<Tabs ...>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/battlePassRankingCard.test.tsx tests/unit/navigation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Ranking.tsx src/components/battlepass/BattlePassRankingCard.tsx tests/unit/battlePassRankingCard.test.tsx
git commit -m "feat: destaca battle pass no ranking"
```

## Task 4: Navbar e mobile tornam BP encontrável

**Files:**
- Modify: `src/components/Navbar.tsx`
- Modify: `src/i18n/locales/pt-BR.json`
- Modify: `src/i18n/locales/en.json`
- Modify: `src/i18n/locales/es.json`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/navigation.test.ts
expect(destinations).toContain("/ranking?tab=battlepass");
// e garantir labelKey presente no grupo
const bp = NAV_GROUPS.flatMap(g=>g.items).find(i=>i.to==="/ranking?tab=battlepass");
expect(bp?.labelKey).toBe("nav.battlePass");
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/navigation.test.ts`
Expected: FAIL se labelKey não ajustada.

- [ ] **Step 3: Write minimal implementation**

```ts
// navigation.ts
{ to: "/ranking?tab=battlepass", labelKey: "nav.battlePass", defaultValue: "Battle Pass" }

// locales
"nav": { "battlePass": "Battle Pass" } // pt-BR/en/es
```

No `Navbar.tsx`, adicionar `itemIcons["/ranking?tab=battlepass"]=Trophy` (ou ícone adequado importado) e estilo ativo para links com query usando `location.pathname + location.search`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/navigation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Navbar.tsx src/utils/navigation.ts src/i18n/locales/pt-BR.json src/i18n/locales/en.json src/i18n/locales/es.json tests/unit/navigation.test.ts
git commit -m "feat: melhora visibilidade do battle pass no menu"
```

## Task 5: Home com próximo passo e Battle Pass

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/i18n/locales/pt-BR.json`, `en.json`, `es.json`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/homeBattlePass.test.tsx (render leve com mocks)
expect(screen.getByRole("link", { name: /Battle Pass/i })).toHaveAttribute("href", "/ranking?tab=battlepass");
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/homeBattlePass.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Write minimal implementation**

```tsx
import { BattlePassRankingCard } from "@/components/battlepass/BattlePassRankingCard";
// na coluna lateral ou bloco abaixo do hero, mobile e desktop
<BattlePassRankingCard compact />
```

Ajustar copy para CTA clara; manter navegação existente.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/homeBattlePass.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Home.tsx src/i18n/locales/pt-BR.json src/i18n/locales/en.json src/i18n/locales/es.json tests/unit/homeBattlePass.test.tsx
git commit -m "feat: adiciona atalho de battle pass na home"
```

## Task 6: Duelos com contexto de progressão

**Files:**
- Modify: `src/pages/Duels.tsx`
- Modify: `src/i18n/locales/pt-BR.json`, `en.json`, `es.json`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/duelsBattlePassBanner.test.tsx
render(<MemoryRouter><DuelsBanner /></MemoryRouter>); // ou extrair banner puro
expect(screen.getByText(/Battle Pass/i)).toBeInTheDocument();
```

Se extrair banner: criar `src/components/duel/BattlePassProgressBanner.tsx`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/duelsBattlePassBanner.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Write minimal implementation**

```tsx
<Card className="mb-4 border-primary/20 bg-primary/5">
  <CardContent className="p-3 flex items-center justify-between gap-3">
    <p className="text-sm">{t('duels.battlePassHint', 'Vença duelos para subir no Battle Pass.')}</p>
    <Button asChild size="sm" variant="outline"><Link to="/ranking?tab=battlepass">{t('nav.battlePass', 'Battle Pass')}</Link></Button>
  </CardContent>
</Card>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/duelsBattlePassBanner.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Duels.tsx src/components/duel/BattlePassProgressBanner.tsx src/i18n/locales/pt-BR.json src/i18n/locales/en.json src/i18n/locales/es.json tests/unit/duelsBattlePassBanner.test.tsx
git commit -m "feat: destaca progresso do battle pass em duelos"
```

## Task 7: Marketplace e Carteira mais claros

**Files:**
- Modify: `src/pages/Marketplace.tsx`
- Modify: `src/pages/Wallet.tsx`
- Modify: `src/i18n/locales/pt-BR.json`, `en.json`, `es.json`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/walletTabs.test.ts
import { describe, expect, it } from "vitest";
import { WALLET_TABS } from "@/utils/wallet"; // se extrair; senão testar constante local exportada
expect(WALLET_TABS.map(t=>t.value)).toEqual(["duelcoins","buy","items","orders","history"]);
```

Para Marketplace, teste de helper puro para empty state label/CTA decision se extraído.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test:unit -- tests/unit/walletTabs.test.ts`
Expected: FAIL se helper não existir.

- [ ] **Step 3: Write minimal implementation**

```tsx
// Wallet: resumo + CTA
<p className="text-sm text-muted-foreground mb-4">{t('wallet.subtitle', 'Gerencie DuelCoins, compras, itens e pedidos.')}</p>

// Marketplace: empty state
{filtered.length === 0 && (
  <Card className="card-mystic p-8 text-center">
    <p>{t('marketplace.empty', 'Nenhum item encontrado.')}</p>
    <Button variant="outline" onClick={clearFilters}>{t('marketplace.clearFilters', 'Limpar filtros')}</Button>
  </Card>
)}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test:unit -- tests/unit/walletTabs.test.ts tests/unit/navigation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Marketplace.tsx src/pages/Wallet.tsx src/i18n/locales/pt-BR.json src/i18n/locales/en.json src/i18n/locales/es.json tests/unit/walletTabs.test.ts
git commit -m "feat: melhora ux de marketplace e carteira"
```

## Task 8: Verificação final e atualização de plano

**Files:**
- Modify: `docs/superpowers/plans/2026-11-29-duelverse-ux-rework.md` (adicionar seção polish)
- Modify: `docs/superpowers/specs/2026-11-29-duelverse-ux-polish-design.md` (status, se necessário)

- [ ] **Step 1: Rodar testes unitários**

Run: `bun run test:unit --maxWorkers=2`
Expected: PASS.

- [ ] **Step 2: Rodar typecheck**

Run: `bunx tsc --noEmit -p tsconfig.app.json`
Expected: sem erros.

- [ ] **Step 3: Rodar build**

Run: `bun run build`
Expected: build limpo.

- [ ] **Step 4: Smoke manual/preview**

Run: `bunx vite preview --host 127.0.0.1 --port 4173 --strictPort`
Check: `/`, `/duels`, `/marketplace`, `/wallet`, `/ranking`, `/ranking?tab=battlepass`, mobile 390.

- [ ] **Step 5: Commit docs/status**

```bash
git add docs/superpowers/plans/2026-11-29-duelverse-ux-rework.md docs/superpowers/plans/2026-11-29-duelverse-ux-polish-plan.md docs/superpowers/specs/2026-11-29-duelverse-ux-polish-design.md
git commit -m "docs: registra plano e status do polish ux"
```

## Notas de Execução

- Não tocar `DuelRoom.tsx`, `WebRTCVideoCall.tsx`, hooks de realtime/timers.
- Não alterar DB/RLS/secrets/integrações.
- Preservar query strings em links/redirects.
- Usar `t(key, fallback)` para novas strings.
- Se um teste de render exigir muitos mocks, preferir extrair helper puro/componente pequeno com props.
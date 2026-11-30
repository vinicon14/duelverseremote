import { Link } from "react-router-dom";
import { Crown, Trophy, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useBattlePass, getNextLevelInfo } from "@/hooks/useBattlePass";
import { useTranslation } from "react-i18next";
import { getBattlePassCta, type BattlePassTab } from "./battlePassCta";

type Props = {
  compact?: boolean;
  activeTab?: BattlePassTab;
  className?: string;
};

export function BattlePassRankingCard({ compact = false, activeTab, className = "" }: Props) {
  const { t } = useTranslation();
  const { loading, season, progress, has_pro, levels } = useBattlePass();

  if (loading) {
    return (
      <Card className={`card-mystic border-primary/20 ${className}`}>
        <CardContent className="p-4 sm:p-5">
          <div className="h-20 animate-pulse rounded-lg bg-primary/5" />
        </CardContent>
      </Card>
    );
  }

  if (!season) return null;

  const info = getNextLevelInfo(levels, progress.wins);
  const cta = getBattlePassCta(activeTab);

  return (
    <Card className={`card-mystic border-primary/30 bg-gradient-to-r from-primary/10 via-background to-background ${className}`}>
      <CardContent className={`flex flex-col gap-4 ${compact ? "p-4" : "p-4 sm:p-5"} sm:flex-row sm:items-center sm:justify-between`}>
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              {t("nav.battlePass", "Battle Pass")}
            </p>
            <Badge variant={has_pro ? "default" : "secondary"} className="gap-1">
              {has_pro ? <Crown className="h-3 w-3" /> : <Trophy className="h-3 w-3" />}
              {has_pro ? "PRO" : t("battlePass.freeTrack", "Grátis")}
            </Badge>
          </div>
          <div>
            <h2 className={`font-bold text-gradient-mystic ${compact ? "text-lg" : "text-xl sm:text-2xl"}`}>{season.name}</h2>
            <p className="text-sm text-muted-foreground">
              {t("battlePass.levelProgress", "Nível {{level}} • {{wins}} vitórias", {
                level: info.currentLevel,
                wins: progress.wins,
              })}
            </p>
          </div>
          <div className="space-y-1 max-w-xl">
            <Progress value={info.percent} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {info.nextLevel
                ? t("battlePass.missingWins", "Faltam {{count}} vitórias para o nível {{level}}", {
                    count: info.missing,
                    level: info.nextLevel,
                  })
                : t("battlePass.maxLevel", "Progressão máxima alcançada")}
            </p>
          </div>
        </div>

        <div className="flex sm:flex-col gap-2 sm:items-end">
          <Button asChild className={compact ? "w-full sm:w-auto" : "w-full sm:w-auto"}>
            <Link to={cta.to}>
              {t(cta.labelKey, cta.fallback)}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          {!compact && activeTab !== "battlepass" && (
            <p className="text-xs text-muted-foreground sm:text-right">
              {t("battlePass.rankingHint", "Vença duelos ranqueados para subir de nível.")}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Coins, Crown, Trophy, Users } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Overview {
  users_total: number;
  new_users: number;
  pro_users: number;
  free_users: number;
  tournaments_total: number;
  pro_revenue_dc: number;
  tournament_revenue_dc: number;
  series: { period: string; new_users: number; tournaments: number; revenue_dc: number }[];
}

const periods = [{ value: "month", label: "Mensal" }, { value: "year", label: "Anual" }, { value: "total", label: "Total" }];
const number = (value: number) => Number(value || 0).toLocaleString("pt-BR");

export function AdminDuelverseOverview() {
  const [period, setPeriod] = useState("month");
  const [server, setServer] = useState("all");
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await (supabase as any).rpc("admin_duelverse_overview", {
      p_period: period,
      p_server: server === "all" ? null : server,
    });
    if (error) setError(error.message);
    else setData(data);
    setLoading(false);
  }, [period, server]);

  useEffect(() => { void load(); }, [load]);

  const cards = [
    { label: "Usuários no servidor", value: data?.users_total, icon: Users, hint: `${number(data?.new_users ?? 0)} novos no período` },
    { label: "Contas gratuitas", value: data?.free_users, icon: Users },
    { label: "Duelverse Pro", value: data?.pro_users, icon: Crown },
    { label: "Torneios", value: data?.tournaments_total, icon: Trophy },
    { label: "Receita Pro", value: data?.pro_revenue_dc, icon: Coins, suffix: " DC" },
    { label: "Receita de inscrições", value: data?.tournament_revenue_dc, icon: Coins, suffix: " DC" },
  ];

  return (
    <section className="space-y-4 rounded-xl border border-primary/20 bg-card/40 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold">Visão Duelverse 2.0</h2>
          <p className="text-sm text-muted-foreground">Aquisição, contas, competição e receita por servidor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {periods.map(item => <Button key={item.value} size="sm" variant={period === item.value ? "default" : "outline"} onClick={() => setPeriod(item.value)}>{item.label}</Button>)}
          <Select value={server} onValueChange={setServer}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os servidores</SelectItem>
              <SelectItem value="yugioh">YGO Advanced</SelectItem>
              <SelectItem value="genesis">Genesis</SelectItem>
              <SelectItem value="rush_duel">Rush Duel</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {error ? (
        <Card><CardContent className="flex items-center justify-between gap-3 p-4"><p className="text-sm text-destructive">{error}</p><Button onClick={load}>Tentar novamente</Button></CardContent></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            {cards.map(({ label, value, icon: Icon, hint, suffix }) => (
              <Card key={label}>
                <CardContent className="p-3">
                  <Icon className="mb-2 h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-xl font-bold">{loading ? "…" : `${number(value ?? 0)}${suffix ?? ""}`}</p>
                  {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Evolução no período</CardTitle></CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="period" tickFormatter={value => new Date(value).toLocaleDateString("pt-BR", period === "month" ? { day: "2-digit", month: "2-digit" } : period === "year" ? { month: "short", year: "2-digit" } : { year: "numeric" })} />
                  <YAxis allowDecimals={false} />
                  <Tooltip labelFormatter={value => new Date(value).toLocaleDateString("pt-BR")} />
                  <Area type="monotone" dataKey="new_users" name="Novos usuários" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" />
                  <Area type="monotone" dataKey="tournaments" name="Torneios" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary) / 0.15)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}
    </section>
  );
}

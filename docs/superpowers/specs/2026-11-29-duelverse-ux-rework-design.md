# Duelverse UX rework — design aprovado (2026-11-29)

## Direção
- Preservar marca, identidade roxa, todas as funcionalidades e todas as URLs (as antigas viram redirecionamento, nunca 404).
- Rework em fases com checkpoints. Publicação somente ao final de todas as fases (autorizada pelo Vinicius).
- Critério: duelos finalizados com resultado registrado por semana.

## Princípios
1. Cada tela mostra um próximo passo principal evidente.
2. Todo fluxo tem estados explícitos: carregando, erro (com "Tentar de novo"), vazio e sucesso.
3. Celular: duelos só para assistir. Party com dock inferior. Texto nunca promete jogar duelo no celular.
4. Mudança de lógica só com evidência no código ou em testes, coberta por teste unitário.
5. Sem mudanças de banco, RLS, segredos ou integrações sem aprovação explícita. Quando forem necessárias, ficam registradas como bloqueio.

## Funil do duelo (Fase 1)
Home → (login/onboarding) → Duelos / Matchmaking / convite (/join, /m) → Sala → resultado.
- O login respeita o destino por `state.returnTo` e por `?returnTo=` (só caminhos internos).
- /join/:duelId: o visitante vê as opções de entrar ou assistir. A sala só é checada com sessão, porque a leitura de live_duels é só para autenticados. Falha de rede ≠ sala inexistente.
- /m/:inviteId: erro com "Tentar de novo" e "Buscar outra partida".
- Home no celular: cartão principal de Duelos (assistir).

## Fora de escopo até aprovação
Senha de sala privada validada no servidor (RPC) e registro de falhas de chamada (tabela). As duas exigem banco.

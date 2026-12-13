# Duelverse 2.0 — implementação e aceite

## Entregue

- Quatro destinos principais: Duelos, Torneios, Deckbuild e Amigos. Party, matchmaking, ranking, notícias e ferramentas administrativas continuam acessíveis. URLs antigas de comércio levam ao Pro/carteira, preservando parâmetros.
- Venda avulsa encerrada no acesso público, no pagamento do marketplace e na permissão de compra. Inventário e pedidos antigos preservados.
- Criação de torneios exige Pro ou admin no servidor; eventos de admin recebem selo Verificado. Participação gratuita continua acessível por Minhas inscrições. Meus Torneios também reúne os eventos próprios.
- Inscrição com cobrança transacional; reporte permite vitória/derrota e derrota dupla, não dupla vitória. Byes pontuam. Resultado de torneio atualiza o perfil e reverte o resultado anterior quando editado.
- Salas têm servidor, modalidade e senha verificada no servidor. Senhas não aparecem na leitura de live_duels. Arena digital pede deck salvo e não solicita webcam. Saída explícita da última sessão remove a sala.
- Arena manual: comprar pelo Deck, selecionar carta e zona, posição contextual, matérias de Extra Deck, Xyz, escalas e invocação Pêndulo múltipla, ações de pilhas, contadores e revelação individual. Campo cheio não remove cartas. Identidade de cartas viradas para baixo é redigida antes do envio.
- Admin tem duas áreas principais. Ferramentas antigas ficam sob Ferramentas administrativas e auditoria. Indicadores por período e perfil/servidor, inscrições e Pro em DuelCoins.
- Idioma no cabeçalho; corrigida seleção de pt-BR que voltava a textos ingleses. Marca roxa preservada. Celulares continuam somente espectadores.
- Sino filtra eventos acionáveis, incluindo rodada, resultado, conflitos e assinatura. Notificação de início de rodada e mudança de Pro gerada no servidor.

## Verificações

- Vitest: 174/174 testes de arena, resultados, navegação, retorno de autenticação, idioma e notificações passaram com `bun run test:unit -- --maxWorkers=2`.
- Playwright no site: idioma, criação de sala digital privada, escolha de deck, compra de carta pelo Deck, Smart Click, envio ao cemitério, fechar arena, sair da sala e retirada do lobby; quatro abas mobile e ausência de criação mobile.
- Playwright admin: duas áreas, carregamento de indicadores, período anual, criação real de torneio Master Duel e inclusão/exclusão pelo filtro. Leitura dos eventos criados confirmou is_verified=true.
- Verificação de dados com conta temporária: bye dá uma vitória; repetir resultado não duplica; editar para derrota reverte a vitória.
- Funções de inscrição, reporte e encerramento do marketplace implantadas no Lovable Cloud compartilhado. A interface não foi publicada.

## Limites e itens não comprovados

- Desconexão abrupta não pode ser detectada no instante exato sem confundir oscilação de rede com saída. Presença tem tolerância de 90 segundos e reconciliação ao acessar o lobby; não há garantia de limpeza quando ninguém acessa o site. A saída explícita foi testada.
- Pro/inscrições são medidos em DC. Isso não é receita em reais nem reconciliação bancária; não foi inventada uma conversão ou distribuição entre pagamentos. Gráfico atual não separa receita por origem ao longo do tempo.
- Torneios permanecem isolados pelo perfil ativo; escolha e filtro Master Duel/TCG-OCG foram adicionados e testados.
- Teste da senha como segundo usuário, sincronização da arena com dois jogadores, detachment Xyz e invocação Pêndulo visual ainda não exercitados em duas contas. As transições são cobertas por testes unitários.
- Chamadas reais entre duas redes, TURN de reserva, callbacks OAuth e pagamentos externos não foram validados nesta etapa. Nenhum segredo foi inventado.
- Navegador registrou erro de desenvolvimento em `@vite-plugin-pwa/pwa-entry-point-loaded`, ausência de `record_signup_attribution` e falhas 400/404 de serviços/scripts. Eles não impediram os fluxos acima, mas impedem afirmar que o site inteiro está livre de erros.
- Conteúdo novo da arena e do painel ainda tem trechos em português fixo. Não foi feita tradução integral de todas as telas.
- O índice do documento cita comunidade/suporte/redes sociais sem desenvolver essas seções. Links atuais foram preservados; não foram inventados contatos oficiais.

## Publicação

Não publicar até validar os caminhos de duas contas e resolver os limites acima. A autorização anterior de deploy não equivale a publicar uma versão incompletamente validada.

Os fixtures de teste de torneios/deck e a permissão administrativa temporária foram removidos. Não foi verificado impacto na métrica de duelos finalizados por semana.

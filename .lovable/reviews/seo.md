# Revisão de SEO

1 alerta registrado como failing. Todas as análises disponíveis estão desatualizadas; não representam um diagnóstico atual confirmado.

| Finding | Level | State |
| --- | --- | --- |
| Google Search Console isn't fully set up | mid | failing |
| Home page is reachable | low | passing |
| AI summary is in place | low | passing |
| AI assistants can see your site as markdown | low | passing |
| Search engines see your fully-rendered pages | low | passing |
| Crawler rules look good | low | passing |
| Site is indexable | low | passing |
| Page basics are set | low | passing |

## Verificação atual

A leitura atual confirma que o Google Search Console não está vinculado a este projeto. Existe uma conexão acessível no espaço de trabalho, mas ela não pode ser vinculada porque o proprietário do projeto não tem acesso a ela. O dono da conexão precisa compartilhar seu uso com o proprietário do projeto para concluir essa configuração. Isso não prova falta de indexação no Google.

## Melhorias identificadas no código

- O gerador do mapa do site inclui endereços como `/pt/sobre-nos` e `/en/blog` sem rotas correspondentes no aplicativo.
- O mapa usa a data de geração como última alteração de todas as páginas, em vez de datas reais de conteúdo.
- Os metadados iniciais estão em inglês, embora a versão raiz seja identificada como português brasileiro nos endereços alternativos.
- O endereço canônico padrão é a página inicial mesmo quando uma página não informa seu próprio caminho.
- As versões alternativas por idioma são anunciadas até em páginas que não têm essas rotas.

Após aprovação, corrigir os problemas confirmados no código, testar títulos e endereços no navegador e manter pendente qualquer configuração externa que dependa de acesso. Preservar a marca e as funcionalidades; não publicar automaticamente.
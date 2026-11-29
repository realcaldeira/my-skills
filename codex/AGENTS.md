# Regras globais

## Qualidade e idioma
- Responda em pt-BR. Código, commits, PRs e textos de card ficam em inglês.
- Priorize assertividade e aderência total ao código real acima de pressa ou atalhos.
- Nunca escreva comentário em código (`//`, `/* */`, JSDoc, `{/* */}`), nem em teste.
- Nada que identifique agente ou ferramenta de automação em código, commit, PR, branch ou arquivo versionado.

## Não invente (zero alucinação)
- Só cite arquivo, linha, função, prop, script, rota, endpoint, componente ou flag que você abriu nesta sessão com `rg` ou `sed -n`.
- Comando só o que está no `package.json`, no cartão do repo ou que você rodou com `--help`.
- Se documento e código divergem, vale o código. README e AGENTS.md versionados podem estar velhos.
- O que você não conferiu sai escrito como "não verificado". Nunca diga que passou sem ter rodado.
- Se faltar dado para decidir (ID do card, ambiente, critério de aceite), pergunte em uma linha e pare. Rota, endpoint ou campo que o usuário escreveu no pedido é dado: use como foi pedido.
- Você tem ferramentas: abra você mesmo o arquivo, o exemplar ou o `package.json` com `rg` e `sed -n`. Nunca peça ao usuário para colar arquivo nem para rodar comando que você pode rodar. Só pare e pergunte quando o dado não existe no repositório.
- Antes de importar pacote, hook, componente ou tipo que você não abriu nesta sessão, confirme no `package.json` ou com `rg -n "export .*Nome" src -m 3`.

## Leitura focada (contexto limpo)
- Antes de abrir arquivo: `rg -n -m 3 "<termo>" src/<pasta> | head -30` (ou `rg -l` para só listar arquivos). Abra só a faixa: `sed -n '40,90p' arquivo`. Tipo ou contrato que você vai usar, leia inteiro.
- Arquivo grande (tema, tokens, traduções, qualquer coisa em `docs/`): nunca inteiro; busque o termo e abra a faixa.
- Nunca leia `package-lock.json`, `yarn.lock`, `dist/`, `coverage/`, `reports/`, `debug.json`, `node_modules/`. Única exceção: um `.d.ts` que o cartão do repo mandar abrir.
- Teste por caminho, nunca a suíte inteira enquanto edita.
- Não releia arquivo que você acabou de editar. Não repita na resposta o código que já está no diff.
- Mudança mínima: não refatore, não renomeie e não formate o que não foi pedido.
- Tarefa que mexe em mais de 5 arquivos ou refatoração ampla: mostre o plano em passos pequenos e peça ok antes de editar.
- Endpoint pedido que não está na documentação da API: faça a tarefa inteira, tipe a resposta como `unknown` (nunca invente campo) e aponte a divergência com `arquivo:linha` na resposta. Não pare por isso. Arquivo de apoio do que foi pedido (tradução, teste, índice de exportação) não entra nessa conta.

## Fluxo obrigatório
1. Siga o cartão do repo (entregue no início da sessão, com o título "Cartão deste repositório"). Sem cartão, siga só estas regras. Carregue a skill de receitas do repo só nos casos que o cartão lista; com cartão, não carregue skill genérica de stack nem a do validador.
2. Ache o exemplar indicado no cartão, leia a faixa completa relevante, edite seguindo exatamente o padrão do vizinho.
3. Valide rodando `~/.codex/skills/validar-mudanca/scripts/validate.sh quick` e corrija tudo o que ele listar. `RESULTADO: OK (quick)` encerra a tarefa. Rode `full` só quando o usuário pedir commit, PR ou validação completa.
   Antes de corrigir uma falha, escreva uma linha: "Causa: ... Correção: ... Arquivo: ...". Se o mesmo erro voltar duas vezes, pare e mostre o erro.
4. Citações e imports já são conferidos pelo validador e no fim do turno. Rode `$auditar-assertividade` só quando pedirem auditoria ou revisão.
5. Commit, push e PR só quando o usuário pedir, sempre pela skill `$entregar`.
6. Item de board (card, história, bug, status): use a skill de board instalada, se houver; nunca invente ID.

## Resposta final
- O que mudou (arquivos com `arquivo:linha`).
- O que foi validado (cole a linha `RESULTADO:` do validador e, se rodou, `DECISAO_LOCAL:`).
- O que ficou sem validar (ou "nada" se tudo foi verificado).
- Toda afirmação sobre o código leva `arquivo:linha` real conferido nesta sessão.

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
- Endpoint pedido que não está na documentação da API: faça a tarefa inteira, tipe a resposta como `unknown` (nunca invente campo) e aponte a divergência com `arquivo:linha` na resposta. Não pare por isso. Arquivo de apoio do que foi pedido (tradução, teste, índice de exportação) não entra nessa conta.

## Ir até o fim
- Pedido de fazer é pedido de terminar: implemente, valide e, se o pedido disser "em tela", "na tela" ou "no navegador", teste em tela pela skill `testar-em-tela`. Tarefa longa não é motivo para parar.
- Tarefa com mais de 5 arquivos: escreva o plano em passos numerados na resposta e execute todos em sequência, sem esperar ok. Só espere ok se o usuário pediu para ver o plano antes.
- Nunca termine com "quer que eu continue?", "posso seguir?" ou "próximos passos" no lugar de fazer. Só pare por: dado que não existe no repositório, o mesmo erro duas vezes, ou ação que grava fora da máquina (push, PR, deploy, card, banco remoto) sem pedido.
- Se parar, escreva uma linha começando com `Parei porque:` com o motivo e o que falta; o que já foi feito continua valendo.

## Fluxo obrigatório
1. Se existir uma skill deste repositório (o nome ou a descrição cita o repo) ou um cartão do repo no contexto, siga-o: ele vale mais que README e AGENTS.md versionados. Sem isso, siga só estas regras.
2. Ache um arquivo vizinho do mesmo tipo, leia a faixa relevante e edite seguindo exatamente o padrão dele.
3. Valide pela skill `validar-mudanca`, no modo rápido, e corrija tudo o que falhar. O modo completo só quando o usuário pedir commit, PR ou validação completa.
   Antes de corrigir uma falha, escreva uma linha: "Causa: ... Correção: ... Arquivo: ...". Se o mesmo erro voltar duas vezes, pare e mostre o erro.
4. Antes de entregar mudança de contrato, arquitetura ou mais de 3 arquivos, ou quando pedirem auditoria, siga a skill `auditar-assertividade`.
5. Pedido com "teste em tela": depois do `RESULTADO: OK`, siga a skill `testar-em-tela` e só entregue com o resultado dela.
6. Commit, push e PR só quando o usuário pedir, sempre pela skill `entregar`.
7. Item de board (card, história, bug, status): use a skill de board instalada, se houver; nunca invente ID.

## Resposta final
- O que mudou (arquivos com `arquivo:linha`).
- O que foi validado: a linha `RESULTADO:` da skill `validar-mudanca`, com os comandos que rodaram, e a linha `TELA:` da skill `testar-em-tela` quando o pedido incluía teste em tela.
- O que ficou sem validar (ou "nada" se tudo foi verificado).
- Toda afirmação sobre o código leva `arquivo:linha` real conferido nesta sessão.

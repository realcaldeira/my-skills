---
name: spec-driven
description: Conduz desenvolvimento guiado por especificação em qualquer repositório que tenha specs/README.md - escrever spec.md a partir do item de trabalho, plan.md, tasks.md, implementar com teste primeiro e testes marcados por critério de aceite, fechar a spec, ou abrir a mini-spec de bug. Use quando o usuário pedir "escreve a spec", "faz o plano", "quebra em tasks", "implementa a spec", "fecha a spec", "spec de bug" ou citar as fases spec, plan, tasks, implement, close.
---

# Desenvolvimento guiado por spec

O processo é do repositório, não desta skill. Antes de qualquer fase leia `specs/README.md` (fases, portões, fontes da verdade, regra de nomes, rastreabilidade) e os modelos em `specs/TEMPLATE/`. Se o repo não tiver `specs/README.md`, pare e pergunte.

## Regras de todas as fases

- Artefatos no idioma do repo.
- Nenhuma menção a agente ou ferramenta em spec, plano, código, commit, branch ou PR.
- Nunca preencha lacuna com suposição: escreva `[NEEDS CLARIFICATION: pergunta - quem responde]` e registre na tabela de perguntas abertas.
- Um critério é um comportamento observável de fora. Se não dá para testar, é tarefa, não critério.
- Se uma fase mostrar que um critério está errado, pare e corrija a spec antes; avise que o dono do produto precisa concordar.
- Comandos pelo gerenciador do repo (o do lockfile).

## Buscar o item de trabalho

Use a ferramenta de board do projeto (veja `~/.config/agent-skills/contexto.md`, se existir). Traga título, descrição, critérios de aceite, estado e o item pai. Sem acesso, peça ao usuário para colar o texto. Nunca escreva critério de memória.

## Conferir a spec

Ao fim de cada fase e antes de trocar o status, confira em `specs/<Unidade>/` e escreva `RESULTADO: OK` ou `FALHOU` com o motivo:

1. O status é um dos que o `specs/README.md` define.
2. Todo critério está no formato `- **AC-n**`.
3. Não há `NEEDS CLARIFICATION` aberto (bloqueia `ready` em diante).
4. `plan.md` e `tasks.md` existem a partir da fase de plano e de tarefas.
5. Todo critério ativo aparece em alguma tarefa (`rg -n "AC-3" specs/<Unidade>/tasks.md`).
6. Com status `done`, nenhuma tarefa aberta (`- [ ]`).
7. Cada critério tem teste marcado `[AC-n]` no escopo (`rg -n "\[AC-3\]" src`): falha em `done`, aviso em `in progress`.

Não troque o status com `FALHOU`. Atalho opcional: se a pasta `~/.my-skills-extras` existir, `~/.my-skills-extras/spec-driven/spec-check.sh specs/<Unidade>` faz essa conferência.

| Fase | Só avance quando |
|---|---|
| Spec → Plan | perguntas abertas levadas ao dono do produto; conferência da spec sem falha |
| Plan → Tasks | cada critério tem estratégia de teste no plano |
| Tasks → Implement | todo critério ativo aparece em uma tarefa; status `ready` |
| Implement → Close | cada tarefa fechada com teste primeiro e validador verde |
| Close | conferência da spec OK com status `done` e verificador de cobertura de spec do repo verde |

## Fases

1. **Spec**: copie `specs/TEMPLATE/` para `specs/<Unidade>/` e preencha só o `spec.md`: item, status `draft`, escopo, critérios nas palavras de quem pediu, fora de escopo, dependências, perguntas abertas. Termine listando as perguntas abertas e pare.
2. **Plan**: `plan.md` com abordagem e alternativa descartada, arquivos novos e alterados, contrato de dados, estados (carregando, vazio, erro, sem permissão), riscos e estratégia de teste por critério. Nenhum código. O plano não cria nem corta critério.
3. **Tasks**: `tasks.md` com tarefas do tamanho de um commit; cada uma cita os critérios que fecha e já traz o título do teste com `[AC-n]`. Teste antes do código.
4. **Implement**: status `in progress`. Uma tarefa por vez: teste primeiro, com o título exato do `tasks.md`; depois o menor código que passa, no padrão do arquivo vizinho. Ao fim de cada tarefa valide (skill `validar-mudanca`, modo rápido), marque `[x]` e preencha a rastreabilidade.
5. **Close**: verificador de cobertura de spec do repo verde (por exemplo `spec:coverage`), status `done`, rastreabilidade completa. Prepare o texto do PR no template do repo.

## Bug

Copie o modelo de bug do repo, se houver. Preencha reprodução, esperado e atual, causa raiz antes do conserto e o critério de regressão. Teste marcado com o ID do item. Corrija com teste primeiro.

## Quando não usar

Atualização de dependência, renomeação, correção de lint, refatoração sem mudança de comportamento. Na dúvida: se quem testa precisaria de critérios, precisa de spec.

Commit e PR pela skill `entregar`, só quando o usuário pedir.

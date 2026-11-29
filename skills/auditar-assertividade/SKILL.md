---
name: auditar-assertividade
description: Motor local de decisão fechada e auditoria de assertividade (zero API externa, zero terceiros) — calcula score 0-100%, verifica citações arquivo:linha contra o disco, valida imports contra package.json e sistema de arquivos, confere coerência entre afirmação e evidência e aplica checklist binário SIM/NÃO antes de entregar. Use sempre que precisar checar se há alucinação, auditar uma mudança sensível, validar um plano técnico ou confirmar o nível de assertividade antes de responder.
compatibility: Requer Node.js e git. Funciona 100% offline, sem API externa e sem pacotes de terceiros.
---

# Auditar assertividade (Decisão Local)

Use esta skill para reduzir alucinação ao mínimo com verificação objetiva e protocolo de decisão fechada, 100% local (sem API externa e sem dependências de terceiros).

## 1. Motor determinístico local

Rode a partir da raiz do repositório:

```sh
node ~/.codex/skills/auditar-assertividade/scripts/decide.mjs check-imports
node ~/.codex/skills/auditar-assertividade/scripts/decide.mjs evaluate-turn --response "<resumo final>"
```

O mesmo script existe em `~/.claude/skills/` e `~/.agents/skills/`.

### O que o motor verifica automaticamente

| Gate | O que confere | Efeito |
|---|---|---|
| `G1_CITACAO` | Toda citação `arquivo:linha` existe no disco e a linha está dentro do arquivo | Falha → `BLOQUEADO` (-35 pts) |
| `G2_IMPORT` | Todo `import`/`require` adicionado resolve no disco ou está em `package.json` | Pacote/arquivo fantasma → `BLOQUEADO` (-35 pts); transitivo → `ATENCAO` (-15 pts) |
| `G3_EVIDENCIA` | Afirmação de "passou/validado" exige linha `RESULTADO:` do validador ou aviso explícito de `NÃO VERIFICADO` | Sem prova → `ATENCAO` (-15 pts) |
| `G4_HIGIENE` | Supressão de regra (`eslint-disable`, `@ts-ignore`, `as any`, `NOSONAR`, `#pragma`), `.only`, `debugger`/`console.log`, conflito git | Crítico → `BLOQUEADO`; Alto → `ATENCAO` |

Saída:
- `DECISAO_LOCAL: APROVADO | ATENCAO | BLOQUEADO`
- `ASSERTIVIDADE: <0-100>% (ALTO | MEDIO | BAIXO)`

Se sair `BLOQUEADO`, **não entregue**: corrija cada achado listado e rode novamente.

## 2. Protocolo de decisão fechada (antes de editar ou concluir)

Para tarefas que mudam contrato de API, arquitetura, regras de negócio, testes críticos ou mais de 3 arquivos, responda mentalmente (e registre se houver dúvida) estas 5 perguntas binárias — **cada `SIM` exige evidência `arquivo:linha` vista nesta sessão; sem evidência, a resposta vira `NÃO`**:

1. **Alvo real?** Todos os arquivos, símbolos, rotas e props que vou usar foram abertos nesta sessão (`rg` / `sed -n`)? (`SIM` + `arquivo:linha` | `NÃO` → abrir antes)
2. **Contrato real?** Campos de API, tipos, enums e eventos batem com o contrato/schema/código real, sem campo chutado? (`SIM` + `arquivo:linha` | `NÃO` → conferir ou perguntar)
3. **Padrão do repo?** A solução usa o design system, camada, biblioteca e pasta exigidos pelo cartão/skill do repositório? (`SIM` | `NÃO` → ajustar)
4. **Escopo mínimo?** A mudança toca só no que foi pedido, sem refatorar nem formatar código alheio? (`SIM` | `NÃO` → reduzir)
5. **Prova executada?** O validador (`validate.sh`) rodou depois da última edição e mostrou `RESULTADO: OK` (ou declarei literalmente o que ficou `NÃO VERIFICADO`)? (`SIM` | `NÃO` → rodar ou declarar)

## 3. Regra de confiança calibrada

- **ALTO (90–100%)**: todos os gates verdes, `RESULTADO: OK` no validador, zero suposição.
- **MEDIO (60–89%)**: algum item `NÃO VERIFICADO` ou aviso menor; declare exatamente o que ficou sem verificar.
- **BAIXO (< 60%) ou `BLOQUEADO`**: há alucinação, falha de validação ou dado faltante; pare, corrija ou pergunte ao usuário em uma linha.

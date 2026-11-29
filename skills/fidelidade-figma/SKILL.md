---
name: fidelidade-figma
description: Implementa ou audita uma tela contra o Figma - lê o node, compara com a tela rodando, lista as diferenças por região, corrige usando os componentes e tokens do design system do repositório e monta dados simulados para ver todos os estados. Use quando o usuário mandar um link figma.com com "implementar este design", "corrija o layout de acordo com o Figma", "faça a auditoria", "está igual ao Figma?" ou pedir os assets do Figma.
compatibility: Requer o conector MCP do Figma e um navegador controlado pelo agente.
---

# Fidelidade ao Figma

## 1. Ler o design

- Da URL: `fileKey` e `node-id` (troque `-` por `:`).
- Traga estrutura e estilos, uma captura de referência e as variáveis (que viram tokens).
- Se houver mais de uma versão do mesmo frame, pergunte qual vale.

## 2. Ler o repo antes de codar

- Descubra o design system e o padrão de estilo: `package.json`, README, `docs/`, e o cartão do repo, se houver.
- Use o componente do design system antes de criar um. Use token antes de valor cru (cor, espaçamento, fonte, raio, sombra). Variável do Figma sem token correspondente: avise, não invente token.
- Siga o padrão do arquivo vizinho.
- Precedência: regra escrita (spec, critério de aceite) vale mais que o desenho. Se o Figma contradiz a spec, não mude comportamento sozinho: liste o conflito para o usuário.

## 3. Ver a tela de verdade

Suba o projeto pelo comando documentado ou use a URL que o usuário mandar. No navegador do agente, ajuste a janela à largura do frame e capture a mesma região. Se o login bloquear, peça ao usuário para entrar e retome.

## 4. Comparar e corrigir

Meça com a skill `validar-figma`. Compare região por região, nunca a página inteira de uma vez:

| Elemento | Figma | Tela | Ação |
|---|---|---|---|

Confira: layout e espaçamento, tipografia (família, tamanho, peso, altura de linha), cores, raio e sombra, ícones, texto literal, estados (hover, foco, vazio, carregando, erro, sem permissão), truncamento, e as larguras que o Figma define.

Corrija, capture de novo e repita até sobrar só diferença aceita ou que depende de decisão de design. Valide com a skill `validar-mudanca`.

## 5. Dados simulados e assets

- Para ver todos os estados, use o mecanismo de simulação que o repo já tem (procure com `rg -n "mock" src -g '!*.test.*' -m 5`). Os dados seguem o contrato da API.
- Simulação só liga em ambiente local ou por flag explícita. Nunca deixe ligada no fluxo real.
- Assets: prefira SVG, salve onde o repo guarda assets e use os ícones do design system quando existirem.

## Antes de dizer "está igual"

```sh
~/.codex/skills/fidelidade-figma/scripts/raw-values.sh
```

Lista, em `arquivo:linha`, cor, medida e fonte escritas em valor cru nas linhas adicionadas. Cada achado vira token do design system ou ganha um motivo escrito ("não existe token para X").

Só afirme fidelidade com os três itens:
1. Medição da skill `validar-figma` sem diferença fora da tolerância.
2. `raw-values.sh` com `RESULTADO: OK`, ou cada valor cru justificado.
3. Estados conferidos: padrão, hover, foco, desabilitado, carregando, vazio, erro e as larguras que o design define.

Tolerâncias, salvo regra do repo: tamanho, posição e espaçamento até 1px; cor, fonte, peso, altura de linha, raio e texto literal exatos. O que você não mediu sai como "não verificado", nunca como "igual".

## 6. Responder

Tabela de diferenças com o que foi corrigido, o que ficou e por quê.

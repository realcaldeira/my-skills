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

Meça no navegador do agente, região por região, nunca a página inteira de uma vez. Para cada região, rode na página (troque o seletor por um estável: `data-testid`, `id`, papel ou texto; nunca classe com hash):

```js
(() => { const e = document.querySelector('[data-testid="..."]'); if (!e) return 'não encontrado'; const c = getComputedStyle(e), b = e.getBoundingClientRect(); return JSON.stringify({ w: b.width, h: b.height, padding: c.padding, gap: c.gap, bg: c.backgroundColor, border: c.border, radius: c.borderRadius, shadow: c.boxShadow, color: c.color, font: [c.fontFamily, c.fontSize, c.fontWeight, c.lineHeight], text: e.innerText.trim().slice(0, 80) }); })()
```

Esse trecho precisa de navegador que execute JavaScript na página (navegador do agente ou MCP de navegador; veja a skill `testar-em-tela`). Só com print do Chrome sem janela, a medição sai como `NÃO VERIFICADO` e você compara só pelo olho, dizendo isso. Converta `rgb(...)` para hex antes de comparar com o Figma e anote na tabela:

| Elemento | Figma | Tela | Ação |
|---|---|---|---|

Confira: layout e espaçamento, tipografia (família, tamanho, peso, altura de linha), cores, raio e sombra, ícones, texto literal, estados (hover, foco, vazio, carregando, erro, sem permissão), truncamento, e as larguras que o Figma define.

Corrija, capture de novo e repita até sobrar só diferença aceita ou que depende de decisão de design. Valide com a skill `validar-mudanca`.

## 5. Dados simulados e assets

- Para ver todos os estados, use o mecanismo de simulação que o repo já tem (procure com `rg -n "mock" src -g '!*.test.*' -m 5`). Os dados seguem o contrato da API.
- Simulação só liga em ambiente local ou por flag explícita. Nunca deixe ligada no fluxo real.
- Assets: prefira SVG, salve onde o repo guarda assets e use os ícones do design system quando existirem.

## Antes de dizer "está igual"

Procure valor cru nas linhas que você adicionou (`git diff -U0`, linhas com `+`, em `.css`, `.scss`, `.ts`, `.tsx`, `.js`, `.jsx`, fora de testes, stories e arquivos de tema ou tokens):

| Tipo | Como aparece |
|---|---|
| Cor | `#fff`, `#1a2b3c`, `rgb(`, `rgba(`, `hsl(` |
| Medida | `margin`, `padding`, `gap`, `font-size`, `line-height`, `border-radius`, `width`, `height`, `top`, `left` com número em `px`, `rem`, `em`, `vh`, `vw` (menos `0`, `1px` e `100%`) |
| Fonte | `font-family` ou `fontFamily` sem `var(` nem `theme` |
| Sem unidade | `line-height`, `font-weight`, `z-index` com número solto |

Cada achado vira token do design system ou ganha um motivo escrito ("não existe token para X").

Atalho opcional: se a pasta `~/.my-skills-extras` existir, `~/.my-skills-extras/fidelidade-figma/raw-values.sh` faz essa busca e termina em `RESULTADO: OK` ou `REVISAR`.

Só afirme fidelidade com os três itens:
1. Cada região medida na tela, sem diferença fora da tolerância.
2. Nenhum valor cru nas linhas adicionadas, ou cada um justificado.
3. Estados conferidos: padrão, hover, foco, desabilitado, carregando, vazio, erro e as larguras que o design define.

Tolerâncias, salvo regra do repo: tamanho, posição e espaçamento até 1px; cor, fonte, peso, altura de linha, raio e texto literal exatos. O que você não mediu sai como "não verificado", nunca como "igual".

## 6. Responder

Tabela de diferenças com o que foi corrigido, o que ficou e por quê.

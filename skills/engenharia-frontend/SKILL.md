---
name: engenharia-frontend
description: Guia de engenharia de software para front-end (React e TypeScript, vale para outros frameworks) que começa por fatos do repositório - biblioteca de estilo, dados, estado, rotas, formulário, i18n e testes lidos do package.json - e segue por componente, estado, acessibilidade, teste e desempenho, sem inventar biblioteca nem padrão. Use ao criar ou alterar tela, componente, hook, formulário, estilo ou teste de front-end, ao revisar código de front-end, ou quando pedirem "cria um componente", "faz essa tela", "refatora esse hook", "revisa esse front".
compatibility: Requer jq para o script de detecção.
---

# Engenharia de front-end

## 1. Fatos antes de código

```sh
~/.codex/skills/engenharia-frontend/scripts/stack.sh
```

O mesmo script existe em `~/.claude/skills/` e `~/.agents/skills/`. Ele lista o que está instalado por categoria e escreve `NÃO instalado` onde não há nada. Regra: só importe biblioteca que apareceu na saída. Se o repo tem cartão (`AGENTS.override.md`), o cartão vale mais que este guia.

Depois ache um vizinho do mesmo tipo e copie o padrão dele:

```sh
rg -l "<termo do domínio>" src -g '*.tsx' | head -n 5
```

## 2. Decisões, na ordem

| Pergunta | Regra |
|---|---|
| Onde vai o arquivo? | Na pasta onde já existem arquivos do mesmo tipo. Não crie pasta de primeiro nível sem pedir. |
| Já existe componente parecido? | Procure no design system e em `src/components` antes de criar. Reuse ou estenda. |
| De onde vem o dado? | Dado do servidor fica na biblioteca de dados do servidor do repo, com cache e chave. Estado global só para estado de interface compartilhado. O resto é estado local. |
| Como estiliza? | Só com a biblioteca de estilo instalada e com tokens do tema. Nada de cor, espaçamento ou fonte em valor cru se existe token. |
| Tem texto visível? | Se o repo tem i18n, todo texto novo ganha chave. Nunca texto solto. |
| Qual o contrato da API? | O que está no contrato versionado ou no tipo existente. Campo que você não viu não existe: pergunte. |

## 3. Componente

- Props tipadas e mínimas; sem `any`. Valor derivado se calcula na renderização, não se guarda em estado.
- Um componente, uma responsabilidade. Lógica de dados em hook; o componente só apresenta.
- Efeito só para sincronizar com algo externo. Buscar dado, derivar valor e reagir a evento não são efeitos.
- Trate os estados: carregando, vazio, erro, sem permissão e sucesso.
- Lista tem `key` estável, nunca o índice quando a lista muda.

## 4. Acessibilidade (confira sempre)

- Elemento nativo antes de `div` com `onClick`: `button`, `a`, `label`, `input`.
- Todo controle tem nome acessível; imagem tem `alt`; ícone decorativo tem `aria-hidden`.
- Tudo alcançável e acionável por teclado, com foco visível. Modal prende e devolve o foco.
- Erro de formulário ligado ao campo e anunciado.

## 5. Teste

- Teste ao lado do arquivo, com o sufixo que o repo usa (o script mostra se é `.test.` ou `.spec.`).
- Teste comportamento visto pelo usuário: busque por papel e nome (`getByRole`), interaja como o usuário, verifique o que aparece.
- Cubra o caminho feliz, vazio, erro e a regra de negócio. Simule a rede na fronteira, não o componente.
- Use o utilitário de renderização do repo, se existir, em vez de montar provedores à mão.

## 6. Desempenho, só com motivo

Meça antes. Divida código por rota, evite recriar objetos e funções passados a listas grandes, virtualize lista longa. Não espalhe memoização por precaução.

## 7. Fechar

Valide com `validar-mudanca` no modo `quick`; `full` só quando pedirem commit, PR ou validação completa. Diga o que ficou sem verificar.

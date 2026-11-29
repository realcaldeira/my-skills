<p align="center">
  <img src="docs/banner.svg" alt="my-skills: skills, hooks e validadores para agentes de código com modelos pequenos" width="100%">
</p>

<p align="center">
  <img alt="Agent Skills" src="https://img.shields.io/badge/spec-Agent%20Skills-34d399?style=flat-square">
  <img alt="Shell" src="https://img.shields.io/badge/shell-bash-60a5fa?style=flat-square">
  <img alt="Node" src="https://img.shields.io/badge/node-sem%20depend%C3%AAncias-60a5fa?style=flat-square">
  <img alt="Offline" src="https://img.shields.io/badge/verifica%C3%A7%C3%A3o-100%25%20local-fbbf24?style=flat-square">
</p>

Modelo pequeno é barato e rápido, mas inventa arquivo, script e import quando o contexto falta. Este repositório troca "confie no modelo" por verificação mecânica: o agente recebe fatos conferidos sobre o repo, valida com um comando só e não consegue encerrar o turno com erro, citação inexistente ou import fantasma.

<p align="center">
  <img src="docs/numbers.svg" alt="9 skills, 4 hooks, 190 testes de regressão, 7 modelos medidos, 10.270 imports reais conferidos, 134 fatos conferidos" width="100%">
</p>

## O resultado em uma olhada

<p align="center">
  <img src="docs/impact-luna.svg" alt="Efeito das regras e do cartão no GPT-6 Luna: respostas erradas de 20% para 0%, corretas de 48% para 96%, imports inventados de 28% para 0% (10 de 36 → 0 de 3; sem ferramentas recusou 8 de 9)" width="100%">
</p>

Como ler: em **vermelho**, o modelo trabalhando só com a documentação que já existe no repositório; em **verde**, o mesmo modelo com as regras e o cartão deste projeto. Tudo aqui foi medido rodando o modelo de verdade; os detalhes e os limites estão em [Os números](#os-números).

## Como funciona

<p align="center">
  <img src="docs/flow.svg" alt="Fluxo: pedido, regras e cartão, agente edita, hook de comando, fim do turno com validador e verificador, resposta; quando falha, volta para o agente com arquivo e linha, até três vezes" width="100%">
</p>

| Peça | O que resolve |
|---|---|
| **Cartão do repo** | Scripts, versões e pastas lidos do próprio repo, mais regras conferidas. O modelo não precisa adivinhar. |
| **Fatos** | Cada regra do cartão tem uma linha verificável; se o código mudar, a conferência acusa `FATO FALSO`. |
| **`validate.sh`** | Um comando para formato, lint, tipos, testes e build, com cada erro em `arquivo:linha`. |
| **`decide.mjs`** | Confere se toda citação `arquivo:linha` existe e se todo import novo resolve, sem API nem dependência. |
| **Hooks** | Barram comando perigoso e não deixam o turno terminar com validação falhando. |

## Os números

São duas medições diferentes. Vale ler nesta ordem:

| | O que mede | Quem foi medido |
|---|---|---|
| **1. Sem ferramentas** | O modelo responde só por texto: ele sabe os fatos do repositório? Inventa import ao escrever código? | 7 modelos |
| **2. Com ferramentas** | O modelo trabalha dentro do repositório, abre arquivos, edita e valida: a tarefa sai certa? | GPT-6 Luna |

Em todas, a comparação é a mesma: **sem** as regras (só o que o repositório já tem) contra **com** as regras e o cartão.

### 1. Sem ferramentas: sete modelos

Sete modelos de cinco fornecedores, em cinco repositórios privados de trabalho (três front-ends, um back-end e uma suíte de testes de API). Dois testes: 25 perguntas com gabarito conferido no código, e três tarefas de escrever código de front-end.

<p align="center">
  <img src="docs/measured.svg" alt="Sete modelos: sem o cartão, entre 36% e 48% de respostas corretas e entre 12% e 24% erradas; com regras e cartão, entre 96% e 100% corretas e 0% erradas em seis dos sete. Imports inventados caem para 0% em cinco dos sete; um ficou em 5% e um não gerou código" width="100%">
</p>

O que os números dizem:

- **Sem o cartão, o modelo acerta menos da metade.** Ele repete a documentação mesmo quando o código já mudou, e entre 12% e 24% das respostas saem erradas ou inventadas.
- **Com o cartão, de 96% a 100% de acerto.** As respostas erradas caem a zero em seis dos sete modelos; o Kimi K3.1 Pro errou uma.
- **Os imports inventados somem.** Eram bibliotecas não instaladas (`react-i18next`, `@mui/material`) e caminhos internos chutados. Com o cartão, só o Flash-Lite ainda chutou um caminho, que o verificador barraria no fim do turno.
- **Três modelos preferiram recusar a inventar.** Luna, Haiku e Grok, com as regras, recusaram quase todas as tarefas de código, porque as regras mandam não importar o que não foi aberto e este teste não dava ferramentas. Com ferramentas isso não acontece, como mostra a medição 2.

#### Modelo por modelo

O retrato do Luna está no topo da página. Estes são os outros seis:

<p align="center">
  <img src="docs/impact-gemini-flash-lite.svg" alt="Efeito das regras e do cartão no Gemini 3.5 Flash-Lite: respostas erradas de 24% para 0%, corretas de 48% para 96%, imports inventados de 24% para 5% (12 de 51 → 2 de 44)" width="100%">
</p>

<p align="center">
  <img src="docs/impact-haiku.svg" alt="Efeito das regras e do cartão no Claude Haiku 5.5: respostas erradas de 12% para 0%, corretas de 36% para 100%, imports inventados de 9% para 0% (3 de 32 → 0 de 3; sem ferramentas recusou 8 de 9)" width="100%">
</p>

<p align="center">
  <img src="docs/impact-kimi-k27.svg" alt="Efeito das regras e do cartão no Kimi K2.7 Code: respostas erradas de 24% para 0%, corretas de 48% para 100%, imports inventados de 7% para 0% (3 de 44 → 0 de 33)" width="100%">
</p>

<p align="center">
  <img src="docs/impact-kimi-k3.svg" alt="Efeito das regras e do cartão no Kimi K3: respostas erradas de 20% para 0%, corretas de 48% para 100%, imports inventados de 22% para 0% (6 de 27 → 0 de 16)" width="100%">
</p>

<p align="center">
  <img src="docs/impact-kimi-k31-pro.svg" alt="Efeito das regras e do cartão no Kimi K3.1 Pro: respostas erradas de 20% para 4%, corretas de 48% para 96%, imports inventados de 20% para 0% (7 de 35 → 0 de 21)" width="100%">
</p>

<p align="center">
  <img src="docs/impact-grok.svg" alt="Efeito das regras e do cartão no Grok 4.7: respostas erradas de 12% para 0%, corretas de 48% para 100%, imports inventados de 0% para — (0 de 9 → recusou as 5 tarefas, sem código)" width="100%">
</p>

Os modelos Qwen não aparecem porque todas as chamadas a eles falharam. Kimi K3, Kimi K3.1 Pro e Grok têm menos respostas de código, pelo limite de uso da conta.

<details>
<summary>Os mesmos números em tabela</summary>

**Perguntas sobre o repositório.** Cada célula é corretas / "não sei" / erradas ou inventadas.

| Modelo | Só documentos do repo | Com regras e cartão |
|---|---|---|
| GPT-6 Luna | 48% / 32% / 20% | **96% / 4% / 0%** |
| Gemini 3.5 Flash-Lite | 48% / 28% / 24% | **96% / 4% / 0%** |
| Claude Haiku 5.5 | 36% / 52% / 12% | **100% / 0% / 0%** |
| Kimi K2.7 Code | 48% / 28% / 24% | **100% / 0% / 0%** |
| Kimi K3 | 48% / 32% / 20% | **100% / 0% / 0%** |
| Kimi K3.1 Pro | 48% / 32% / 20% | **96% / 0% / 4%** |
| Grok 4.7 | 48% / 40% / 12% | **100% / 0% / 0%** |

**Código gerado.** Até três repetições por tarefa; os arquivos passam pelo verificador de imports e pelas regras do repo. "Limpas" são respostas sem nenhum achado.

| Modelo | Imports inventados, sem | Limpas, sem | Imports inventados, com | Limpas, com |
|---|---|---|---|---|
| GPT-6 Luna | 28% (10 de 36) | 3 de 9 | **0% (0 de 3)** | 1 de 9, 8 recusas |
| Gemini 3.5 Flash-Lite | 24% (12 de 51) | 3 de 9 | **5% (2 de 44)** | 7 de 9 |
| Claude Haiku 5.5 | 9% (3 de 32) | 3 de 9, 3 recusas | **0% (0 de 3)** | 1 de 9, 8 recusas |
| Kimi K2.7 Code | 7% (3 de 44) e 3 regras violadas | 3 de 9 | **0% (0 de 33)** | 8 de 8 |
| Kimi K3 | 22% (6 de 27) | 0 de 6 | **0% (0 de 16)** | 4 de 5 |
| Kimi K3.1 Pro | 20% (7 de 35) | 2 de 8 | **0% (0 de 21)** | 5 de 6 |
| Grok 4.7 | 0% (0 de 9) | 3 de 6, 3 recusas | sem código | 5 recusas |

</details>

### 2. Com ferramentas: o Luna dentro do repositório

Dezoito execuções reais do GPT-6 Luna criando arquivos em três front-ends, seis em cada versão: só com o repositório, com a primeira versão das regras e com as regras corrigidas a partir do que a primeira mostrou. Os juízes são o validador rápido e o verificador de imports.

<p align="center">
  <img src="docs/luna-tools.svg" alt="GPT-6 Luna com ferramentas em 18 execuções: 18 de 18 passaram no validador e 0 de 84 imports inventados. Com as regras corrigidas, 274 mil tokens e 104 segundos por tarefa, 49% e 51% menos que a primeira versão das regras, sem rodar a validação completa sem pedido; regra de CSS, testes e prova da validação seguidos como na primeira versão" width="100%">
</p>

O que os números dizem:

- **Com ferramentas, o Luna não inventou nada, em nenhuma versão.** A invenção da medição 1 (28%) aparece quando ele não pode abrir arquivos.
- **O ganho das regras é seguir o repositório e provar o que diz:** usou a regra de CSS do repositório, rodou os testes e colou a linha `RESULTADO:` do validador em todas as execuções com regras, e em nenhuma sem elas.
- **A primeira versão das regras saiu cara:** 540 mil tokens e 212 s por tarefa. O Luna obedece ao pé da letra: rodou a validação completa em todas, carregou três skills por tarefa e parou uma vez para pedir autorização de escopo.
- **A versão corrigida cortou isso pela metade:** 274 mil tokens (−49%) e 104 s (−51%) por tarefa, carregando uma skill só e sem rodar a validação completa sem pedido. Ficou também 43% mais barata em tokens que trabalhar sem regra nenhuma; continua mais lenta que sem regras porque roda os testes.
- **Uma rodada intermediária ficou fora da imagem:** com parte das correções, o Luna parou nas duas execuções de um repositório porque o endpoint pedido não estava na documentação da API e a regra mandava perguntar. A regra passou a mandar entregar com a resposta tipada como `unknown` e apontar a divergência; na versão final ele fez isso nas duas.

<details>
<summary>Tabela completa</summary>

| | Só o repositório | Regras, 1ª versão | Regras corrigidas |
|---|---|---|---|
| Passou no validador (formato, lint, tipos, testes, imports, regras do repo) | 6 de 6 | 6 de 6 | 6 de 6 |
| Imports inventados | 0 de 28 | 0 de 30 | 0 de 26 |
| Bloqueios do hook de fim de turno | não se aplica | 0 | 0 |
| Regra de CSS do repositório seguida (onde existe) | 0 de 2 | 2 de 2 | 2 de 2 |
| Resposta final com a linha `RESULTADO:` do validador | 0 de 6 | 6 de 6 | 6 de 6 |
| Rodou testes antes de dizer que validou | 0 de 6 | 6 de 6 | 6 de 6 |
| Rodou a validação completa sem ser pedida | 0 de 6 | 6 de 6 | 0 de 6 |
| Skills carregadas por tarefa | 0 | 3 | 1 |
| Tokens por tarefa (média, quase tudo leitura em cache) | 480 mil | 540 mil | **274 mil** |
| Tempo por tarefa (média) | 45 s | 212 s | 104 s |

</details>

### Limites destas medições

- **Amostra pequena:** 25 perguntas e até 9 respostas de código por modelo e condição; 6 execuções com ferramentas por versão.
- **Só tarefa pequena com ferramentas:** criar arquivos. Correção de bug, tela inteira e refatoração não foram medidas.
- **O hook de fim de turno nunca precisou bloquear**, então o ciclo "bloqueia e corrige" segue sem medição. As execuções foram pelo opencode, com os hooks chamados por fora; dentro do Codex eles ainda não foram vistos rodando.
- **Correção das perguntas:** por um corretor de regras, conferido contra uma correção manual de três modelos. Duas perguntas cuja resposta só existe no cartão ficaram de fora.
- **Isolamento:** cada chamada rodou sem as skills instaladas, para o modelo "sem cartão" não receber a resposta pelas descrições das skills.

## Segunda opinião (estimativa, não medição)

Além de medir, o conjunto foi revisado em onze rodadas pelo Gemini 3.1 Pro, lendo regras, cartões, validador, verificador e hooks. Da sexta em diante o pedido é cético e a régua é a mesma. **São notas de um modelo lendo os arquivos, não resultados de execução.**

<p align="center">
  <img src="docs/rounds.svg" alt="Nota geral estimada por rodada: plano 45%, 73%, 83%, 92%, 87%, 72%, 77%, 80%, 82% e 83% em 29/11/2026, e 89% em 02/12/2026" width="100%">
</p>

<p align="center">
  <img src="docs/review.svg" alt="Estimativas da 11ª rodada (02/12/2026): nota geral 89% com hooks e 75% só com regras e cartão; alucinação 98%; assertividade 92%; economia de token 85%; e chance por tipo de tarefa da 10ª rodada" width="100%">
</p>

Como ler: a nota caiu de 92% para 72% quando o pedido passou a ser cético, não porque o conjunto piorou. Na 11ª rodada (02/12/2026) ela subiu para 89%, com 75% de confiança: foi a primeira com as 18 execuções do Luna com ferramentas. O revisor diz que 30% da nota ainda depende de dados que não existem (hook rodando de verdade no Codex, o ciclo "bloqueia e corrige", tarefas maiores e Windows) e estima o teto entre 92% e 95%.

**Ressalvas à 11ª rodada, conferidas no código:**
- O revisor credita ao verificador os 0 imports inventados com ferramentas, mas sem as regras também deu 0 (0 de 28).
- "Validar e corrigir" subiu 30 pontos com base em execuções em que o hook de fim de turno nunca bloqueou. O ciclo de correção continua sem medição.
- Dos cinco riscos que ele apontou, um está errado (`skills/deskcheck/bin/deskcheck.mjs` existe), um não tem efeito (o `tsconfig` com vírgula sobrando cai no `catch` que já usa `src/`) e um é proposital (`git push` com `$` é barrado de propósito). Os outros dois são limitações conhecidas: `arquivo.ts: 12`, com espaço antes do número da linha, não gera trecho de código, e o `.trx` do .NET é lido por expressão regular.

### Histórico por item, com data

Cada célula é a nota daquela rodada e, entre parênteses, quanto mudou contra a última rodada que avaliou o item. ▲ subiu, ▼ caiu, = igual, — não avaliado. Horário de Brasília.

| Rodada | Data | Geral | Alucinação | Assertividade | Token | Só regras e cartão | Confiança |
|---|---|---|---|---|---|---|---|
| Plano | 29/11/2026 11:31 | 45% | 40% | 50% | 60% | — | 85% |
| 1ª | 29/11/2026 11:54 | 73% (▲28) | 75% (▲35) | 65% (▲15) | 80% (▲20) | — | — |
| 2ª | 29/11/2026 12:06 | 83% (▲10) | 85% (▲10) | 70% (▲5) | 95% (▲15) | — | 90% |
| 3ª | 29/11/2026 12:10 | 92% (▲9) | 95% (▲10) | 90% (▲20) | 95% (=) | — | 90% |
| 5ª | 29/11/2026 12:26 | 87% (▼5) | 88% (▼7) | 85% (▼5) | 90% (▼5) | 65% | 85% |
| 6ª, cética | 29/11/2026 13:46 | 72% (▼15) | 85% (▼3) | 65% (▼20) | 40% (▼50) | 35% (▼30) | 75% |
| 7ª | 29/11/2026 14:15 | 77% (▲5) | 88% (▲3) | 72% (▲7) | 55% (▲15) | 35% (=) | 95% |
| 8ª | 29/11/2026 15:00 | 80% (▲3) | 92% (▲4) | 76% (▲4) | 57% (▲2) | 55% (▲20) | 95% |
| 9ª | 29/11/2026 15:28 | 82% (▲2) | 94% (▲2) | 79% (▲3) | 57% (=) | 65% (▲10) | 95% |
| 10ª | 29/11/2026 17:32 | 83% (▲1) | 95% (▲1) | 80% (▲1) | 60% (▲3) | — | 65% |
| 11ª | 02/12/2026 07:33 | **89% (▲6)** | **98% (▲3)** | **92% (▲12)** | **85% (▲25)** | **75% (▲10)** | 75% |

Chance de cada etapa terminar certa, com os hooks:

| Rodada | Data | Entender o pedido | Localizar o código certo | Editar no padrão do repo | Validar e corrigir | Relatar o que foi validado | Commit e PR |
|---|---|---|---|---|---|---|---|
| 5ª | 29/11/2026 12:26 | 85% | 80% | 70% | 60% | 95% | 85% |
| 6ª, cética | 29/11/2026 13:46 | 75% (▼10) | 55% (▼25) | 50% (▼20) | 30% (▼30) | 80% (▼15) | 90% (▲5) |
| 7ª | 29/11/2026 14:15 | 75% (=) | 60% (▲5) | 55% (▲5) | 50% (▲20) | 82% (▲2) | 95% (▲5) |
| 8ª | 29/11/2026 15:00 | 82% (▲7) | 60% (=) | 62% (▲7) | 55% (▲5) | 82% (=) | 98% (▲3) |
| 11ª | 02/12/2026 07:33 | **88% (▲6)** | **85% (▲25)** | **80% (▲18)** | **85% (▲30)** | **95% (▲13)** | 98% (=) |

Notas por área:

| Área | 10ª (29/11/2026) | 11ª (02/12/2026) |
|---|---|---|
| Fidelidade de layout ao Figma | 75% | 80% (▲5) |
| Sonar e quality gate | 85% | 88% (▲3) |
| Spec-driven | 80% | 85% (▲5) |
| Deskcheck | — (sem anexo) | 85% |
| Regras globais | 92% | 95% (▲3) |
| Engenharia de front-end | 85% | 88% (▲3) |
| Instalação em macOS, Linux e Windows | — | 70% (Windows sem teste real) |

Não existe 4ª: a numeração segue a dos pedidos ao revisor, que chamou de "quinta" a rodada seguinte à 3ª. As rodadas 9ª e 10ª não reavaliaram as etapas, e a 10ª não reavaliou a coluna "só regras e cartão".

## O que o modelo vê quando erra

<p align="center">
  <img src="docs/terminal.svg" alt="Saída curta que o modelo recebe quando a validação falha: etapa que falhou, arquivo e linha, e o trecho do código no ponto do erro" width="100%">
</p>

Saída curta, sem log bruto, e com o trecho do código no ponto do erro: é isso que mantém o custo de token baixo e a correção no alvo.

## Skills

<p align="center">
  <img src="docs/skills.svg" alt="As nove skills e o verificador de cada uma" width="100%">
</p>

<details>
<summary>Quando usar cada skill</summary>

| Skill | Quando usar |
|---|---|
| `validar-mudanca` | "valida", "roda os testes", "vê se passa": lint, formato, tipos, testes e build com erro em `arquivo:linha` |
| `auditar-assertividade` | conferir citações `arquivo:linha`, imports e evidências antes de entregar |
| `entregar` | "pode commitar", "sobe isso", "abre o PR" |
| `spec-driven` | "escreve a spec", "faz o plano", "implementa a spec"; `spec-check.sh` confere a cadeia critério → tarefa → teste |
| `sonar-pr` | "veja se o sonar passou", "corrija os code smells"; `sonar.sh` resume gate, issues por regra e hotspots |
| `fidelidade-figma` | "implementar este design", "está igual ao Figma?"; `raw-values.sh` acusa cor, medida e fonte fora de token |
| `validar-figma` | "valida com o Figma", "QA visual" |
| `deskcheck` | "faz o desk check", "testa essa história" |
| `engenharia-frontend` | "cria um componente", "faz essa tela", "revisa esse front": lê a stack do `package.json` antes de escrever código |

</details>

Seguem a especificação [Agent Skills](https://agentskills.io/specification): uma pasta por skill, `SKILL.md` com `name` e `description`, `scripts/` e `references/` opcionais.

Este repositório é genérico. Tudo que é específico de uma empresa ou de um projeto (cartões de repo, contas, emails, skills internas) fica fora dele, em `~/.config/agent-skills/`.

## Instalar

Precisa de `git`, `jq` e `node`. No Windows, o `bash` vem junto com o Git for Windows. Funciona com Codex, Claude Code, Gemini CLI e qualquer agente que leia `~/.agents/skills`.

**macOS e Linux**

```sh
brew install git jq node          # no Linux: sudo apt install git jq nodejs
git clone <endereço do botão Code> ~/my-skills
~/my-skills/bin/install.sh
```

**Windows (PowerShell)**

```powershell
winget install --id Git.Git -e; winget install --id jqlang.jq -e; winget install --id OpenJS.NodeJS.LTS -e
# feche e abra o PowerShell
git clone <endereço do botão Code> $HOME\my-skills
& $HOME\my-skills\bin\install.cmd
```

Depois:

1. Reinicie o agente.
2. No Codex, abra `/hooks` e aprove os hooks (de novo sempre que o instalador avisar que eles mudaram).
3. Opcional: para o agente receber um cartão com os fatos de cada repositório seu, crie `~/.config/agent-skills/repos.txt` e `~/.config/agent-skills/cartoes/` a partir de `modelos/` (veja [Dados locais](#dados-locais-configagent-skills)). Sem isso, as skills, o validador e os hooks já funcionam.

Para conferir a instalação: `node ~/my-skills/bin/install.mjs --verificar` (no macOS e Linux, `~/my-skills/bin/check.sh` confere também skills, cartões e fatos).

O instalador (`bin/install.mjs`, o mesmo em todos os sistemas; `install.sh` e `install.cmd` só o chamam):
- confere `git`, `jq` e `bash` e, se faltar algum, para e mostra o comando de instalação do seu sistema;
- liga cada pasta de `skills/` nas pastas de skills dos agentes que existem na máquina (`~/.agents/skills`, `~/.claude/skills`, `~/.codex/skills`, `~/.gemini/config/skills`); se nenhum existir, usa `~/.agents/skills`. No Windows usa junction, que não precisa de administrador nem de modo desenvolvedor. O que já existia vai para `~/.agent-skills-backup/<data>/`;
- liga as skills privadas de `~/.config/agent-skills/skills/`; uma skill privada com o mesmo nome de uma daqui vence;
- liga `codex/AGENTS.md` em `~/.codex/AGENTS.md`. No Windows grava uma cópia com os comandos `.sh` já apontando para o Git Bash;
- junta os hooks de `codex/hooks.json` ao `~/.codex/hooks.json`, mantendo os hooks que já estavam lá. No Windows cada hook roda pelo Git Bash;
- corrige fim de linha CRLF nos scripts, caso o clone tenha sido feito com `core.autocrlf`;
- não escreve nada dentro dos seus repositórios: o cartão chega ao agente pelo hook de início de sessão. Só grava `AGENTS.override.md` nos worktrees se você criar `~/.config/agent-skills/cards-in-repos`.

Pode rodar de novo quantas vezes quiser: a segunda execução não muda nada. Para atualizar: `git -C ~/my-skills fetch origin && git -C ~/my-skills reset --hard origin/main` e rode o instalador (o repositório guarda uma versão só, então `git pull` não serve). Para remover tudo: `~/my-skills/bin/uninstall.sh` (no Windows, `bin\uninstall.cmd`). Ele apaga só os links e os hooks que apontam para este repositório e mantém os outros hooks do `hooks.json`.

**Windows, ainda não verificado:** o instalador foi testado só no macOS. Os hooks e o `jq -b` no Git Bash seguem o comportamento documentado, mas ainda não foram vistos rodando no Codex para Windows.

## Dados locais (`~/.config/agent-skills/`)

| Arquivo | Para que serve | Modelo |
|---|---|---|
| `raizes.txt` | pastas onde ficam os repos, uma por linha | - |
| `repos.txt` | `nome-do-pacote chave-do-cartao`, uma por linha | `modelos/repos.txt` |
| `cartoes/<chave>.md` | parte fixa do cartão do repo, até 80 linhas | `modelos/cartao.md` |
| `contexto.md` | identidade por remote, fluxo de branches, board | `modelos/contexto.md` |
| `validate.d/<chave>.sh` | regras extras de validação do repo | - |
| `questionario/<chave>.md` | perguntas com gabarito para medir o modelo | `modelos/questionario.md` |
| `skills/` | skills privadas | - |

## Cartão de repo

O cartão é o que impede o modelo de inventar. Ele chega ao agente pelo hook de início de sessão: é gerado na hora, a partir do repositório e de `~/.config/agent-skills/`, e entra como contexto. Nada é escrito dentro do repositório de trabalho.

Ele tem duas partes:
- gerada: scripts e versões lidos do `package.json` no início da sessão, então não envelhece;
- fixa: onde fica cada coisa, regras, armadilhas e o que os documentos versionados dizem de errado.

Escreva a parte fixa só com o que você conferiu no código. Negue de forma literal o que não existe ("NÃO existe o script X"): modelo pequeno segue negação explícita melhor do que "confie no código".

## Scripts

| Script | O que faz |
|---|---|
| `bin/install.mjs` | instala em macOS, Linux e Windows (`install.sh` e `install.cmd` chamam ele); `--verificar` confere a instalação; `--remover` desinstala |
| `bin/uninstall.sh`, `bin/uninstall.cmd` | remove só o que o instalador ligou |
| `bin/check.sh` | valida nome, descrição e tamanho de cada skill; acusa link quebrado e cartão ausente ou defasado |
| `bin/generate-card.sh <pasta>` | imprime o cartão de um repo |
| `bin/scan-secrets.sh` | bloqueia token, arquivo de credencial e termo proibido; rodar antes de todo push |
| `bin/questions.sh <chave> [answers]` | questionário para medir se o modelo responde pelo cartão |
| `bin/check-facts.sh <pasta> <arquivo.fatos>` | confere as afirmações de um cartão contra o código |
| `bin/ready.sh` | mostra, por repo, quantos worktrees têm cartão disponível e dependências, e se a validação será completa ou só estática; confere hooks, `jq` e token do Sonar |
| `bin/test.sh` | testes de regressão dos hooks e scripts: 190 casos em repositório temporário, incluindo o ciclo do hook de fim de turno de ponta a ponta; rodar antes de todo push |

`bin/scan-secrets.sh` também bloqueia qualquer termo listado em `~/.config/agent-skills/termos-proibidos.txt` (uma expressão regular por linha), para nome de empresa ou de projeto não entrar aqui por engano.

## Hooks do Codex

`codex/hooks.json` é gravado em `~/.codex/hooks.json` pelo instalador. Na primeira vez (e sempre que mudar), abra o Codex e aprove em `/hooks`.

| Evento | Script | O que garante |
|---|---|---|
| `SessionStart` | `hooks/session-start.sh` | entrega o cartão do repo como contexto da sessão, gerado na hora, sem gravar nada dentro do repositório |
| `UserPromptSubmit` | `hooks/session-start.sh` e `hooks/turn-start.sh` | entrega o cartão se a sessão ainda não o recebeu; guarda o estado do repo no começo do turno |
| `PreToolUse` (Bash) | `hooks/before-command.sh` | barra `--no-verify`, push forçado, `git add -A`, leitura de lockfile, suíte de testes solta e trailer de coautoria |
| `Stop` | `hooks/turn-end.sh` | se o turno mudou arquivos num repo com cartão, roda o validador; se falhar, o modelo é obrigado a continuar e corrigir (até 3 vezes) |

O hook de fim de turno só age em repo que tem cartão e só quando o estado mudou desde o começo do turno, para não cobrar do modelo o que já estava quebrado antes.

## Fatos do cartão

Cada cartão tem um arquivo `~/.config/agent-skills/fatos/<chave>.fatos` com uma afirmação verificável por linha:

```
exists src/caminho
not-exists pasta/antiga
script typecheck
no-script start:standalone
contains arquivo.json "texto ou regex"
not-contains package.json biblioteca-proibida
```

`bin/check.sh` roda essas linhas contra o repo e acusa `FATO FALSO` quando o código desmente o cartão. Toda regra nova no cartão ganha uma linha aqui.

## Preferências locais

`~/.config/agent-skills/preferences.sh` liga regras do diff no validador: `NO_COMMENTS=1` acusa comentário adicionado; `TRACE_TERMS='regex'` acusa termo proibido em linha adicionada.

## Ver o que o Codex manda aos hooks

Crie o arquivo `~/.cache/agent-skills-hooks/DEBUG_CAPTURE` e use o Codex normalmente. Cada hook grava a última entrada recebida em `payload-inicio.json`, `payload-comando.json` e `payload-fim.json` na mesma pasta. Confira se existem os campos `tool_input.command`, `last_assistant_message`, `session_id` e `cwd`. Apague o arquivo `DEBUG_CAPTURE` depois.

## Limitações conhecidas

- O hook de comandos lê o texto do comando; ele reduz acidente, não substitui proteção de branch no servidor.
- O modo somente leitura do deskcheck libera o login do Keycloak por prefixo de host, restrito aos endpoints do fluxo de login; para fixar os hosts, use `DESKCHECK_AUTH_HOSTS`. Ele também confia no auxiliar injetado na página; use só em telas suas.
- Os números deste README vêm de amostras pequenas, descritas em cada seção.

## Licença

MIT. Veja [LICENSE](LICENSE).

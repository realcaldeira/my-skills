---
name: testar-em-tela
description: Sobe a aplicação local, abre a tela no navegador, executa o que o pedido descreve (clicar, preencher, filtrar, trocar de aba), confere o resultado com print e erros do console, e corrige o código até a tela fazer o que foi pedido. Use sempre que o pedido disser "teste em tela", "testa na tela", "vê no navegador", "confere rodando", "abre e testa", "faça isso e teste", ou depois de mudar tela, componente, rota ou formulário quando o usuário quer ver funcionando.
---

# Testar em tela

O teste em tela vem depois do `RESULTADO: OK` da skill `validar-mudanca` e termina com uma linha `TELA:`. Não diga que funciona na tela sem ter aberto a tela.

## Ir até o fim

Pedido de fazer é pedido de terminar. Não pare no meio para perguntar "quer que eu continue?" ou "posso seguir?": siga até a linha final. Só pare por dado que não existe no repositório, pelo mesmo erro duas vezes ou antes de gravar fora da máquina (push, PR, deploy) sem pedido; nesse caso, escreva uma linha começando com `Parei porque:` com o motivo e o que falta.

## 1. Como a aplicação sobe

- Leia os `scripts` do `package.json` (`dev`, `start`, `serve`, `start:mock`, `dev:standalone`) e o README. Se houver skill ou cartão do repositório, ele diz o comando certo e vale mais que o README.
- Porta: no comando, no arquivo de config (`rsbuild.config.*` `server.port`, `vite.config.*` `server.port`, `webpack` `devServer.port`), no `.env` (`PORT=`) ou na primeira linha do log ao subir.
- Micro-frontend (Module Federation): procure o modo isolado e os dados simulados que o repo já tem (`rg -n "standalone|msw|mock" package.json README.md -m 10`). Nunca force mock no fluxo real.
- Rota da tela: `rg -n "path:|<Route" src -m 20` e escolha a que renderiza o componente alterado.

## 2. Subir em segundo plano

Primeiro veja se já está no ar: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:<porta>/`. Se não estiver:

```sh
L="${TMPDIR:-/tmp}"
nohup npm run dev > "$L/tela-dev.log" 2>&1 &
echo $! > "$L/tela-dev.pid"
for i in $(seq 1 90); do c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:<porta>/); case "$c" in 2*|3*) echo "no ar: $c"; break;; esac; sleep 2; done
tail -15 "$L/tela-dev.log"
```

No PowerShell:

```powershell
$p = Start-Process npm -ArgumentList "run","dev" -RedirectStandardOutput "$env:TEMP\tela-dev.log" -RedirectStandardError "$env:TEMP\tela-dev.err" -PassThru -WindowStyle Hidden
$p.Id | Set-Content "$env:TEMP\tela-dev.pid"
for ($i = 0; $i -lt 90; $i++) { try { $r = Invoke-WebRequest "http://localhost:<porta>/" -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -lt 400) { "no ar: $($r.StatusCode)"; break } } catch {}; Start-Sleep 2 }
Get-Content "$env:TEMP\tela-dev.log" -Tail 15
```

Só conta como no ar com resposta 2xx ou 3xx. Depois de no ar, o primeiro build ainda pode estar compilando: espere a linha de pronto no log (`ready`, `compiled`, `Local:`) antes de abrir a tela.

Não subiu em 3 minutos: leia `tail -40` do log, corrija se for do seu código; se for ambiente (falta `.env`, registry privado, VPN), escreva `TELA: NÃO VERIFICADA: <motivo>` e diga o comando que falhou. Se o sandbox do agente bloquear a porta, peça aprovação para rodar fora dele.

## 3. Abrir a tela

Use a primeira forma que existir, nesta ordem:

1. **Navegador do agente**: o navegador do Codex, Claude com Chrome, o browser agent do Antigravity, ou um servidor MCP de navegador configurado (Playwright, Chrome DevTools). Ajuste a janela para 1440 × 900, ou o tamanho que o pedido citar.
2. **Playwright já instalado no repo** (`@playwright/test` ou `playwright` no `package.json`): escreva o roteiro em `.tela/roteiro.mjs` e rode com `node .tela/roteiro.mjs` (abrir, clicar pelo papel e nome com `getByRole`, preencher, `page.screenshot`, ler `page.on('console')`).
3. **Só print, sem interação**: Chrome sem janela, `"<caminho do Chrome>" --headless=new --window-size=1440,900 --virtual-time-budget=15000 --screenshot=.tela/inicio.png http://localhost:<porta>/<rota>`. Serve para conferir o estado inicial, não para cliques; o que depende de clique fica `NÃO VERIFICADO`. Caminho do Chrome: macOS `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; Linux `google-chrome` ou `chromium`; Windows `C:\Program Files\Google\Chrome\Application\chrome.exe` (o Edge serve: `msedge.exe`).

Nenhuma forma disponível: `TELA: NÃO VERIFICADA: sem navegador`. Não instale navegador nem Playwright sem pedir.

Guarde prints e roteiros em `.tela/` e ignore a pasta só localmente: `grep -qxF '.tela/' .git/info/exclude || echo '.tela/' >> .git/info/exclude`. Nunca versione `.tela/`.

Se a tela pedir login, peça ao usuário para entrar na janela e continue. Nunca digite senha.

## 4. Testar

1. Transforme o pedido em cenários curtos, um por comportamento: "abrir /campanhas e ver a coluna Status", "filtrar por Ativo e ver só linhas Ativo", "lista vazia mostra a mensagem X". Inclua o caminho feliz e as bordas que o pedido ou o código tocam (vazio, erro, carregando, sem permissão, mobile).
2. Para cada cenário: faça os passos localizando elementos pelo que o usuário vê (papel e nome, rótulo, texto), confira o esperado de forma objetiva (texto exato, quantidade de linhas, valor do campo, URL), tire um print e leia os erros do console e as respostas 4xx/5xx.
3. Gravar dados (criar, salvar, excluir) só em localhost e só se o pedido for sobre essa ação. Nunca em dev, UAT ou PRD.

## 5. Corrigir e repetir

Cenário que falhou por causa do seu código: escreva "Causa: ... Correção: ... Arquivo: ...", corrija, rode a skill `validar-mudanca` no modo rápido e repita só os cenários afetados. O mesmo erro duas vezes: pare e mostre o erro com o print. Falha que já existia antes da sua mudança (confira com `git stash` só se for barato) entra como observação, não como sua falha.

## 6. Fechar

- Pare o servidor que você subiu: `kill $(cat "${TMPDIR:-/tmp}/tela-dev.pid")` (PowerShell: `Stop-Process -Id (Get-Content "$env:TEMP\tela-dev.pid")`). Se ele já estava no ar antes, deixe.
- Escreva a tabela: Cenário | Resultado | Print | Observação.
- Última linha, uma destas:
  - `TELA: OK (4 de 4 cenários): prints em .tela/`
  - `TELA: FALHA (1 de 4): filtro Ativo mostra linhas Inativo; print .tela/filtro.png`
  - `TELA: PARCIAL (3 de 4): cenário de erro sem dado simulado`
  - `TELA: NÃO VERIFICADA: <motivo>`

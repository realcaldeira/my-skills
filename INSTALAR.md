# Instalar

As skills são só arquivos `.md`. Instalar é copiar a pasta `skills/` para onde o agente procura skills e, se quiser, juntar as regras de `regras/AGENTS.md` às regras globais do agente. Nada precisa de bash, jq ou Node.

## Jeito mais fácil: pedir ao agente

Abra o Codex, o Claude Code ou o Gemini (Antigravity) dentro desta pasta e escreva:

> Leia o INSTALAR.md e instale as skills para mim.

O agente segue a seção "Passos para o agente" abaixo.

## Passos para o agente

1. Descubra o sistema (macOS, Linux ou Windows) e a pasta pessoal do usuário (`~` no macOS e Linux, `%USERPROFILE%` no Windows).
2. Para cada agente instalado na máquina, copie cada pasta de `skills/` (com `SKILL.md`, `references/` e `agents/`) para a pasta de skills dele. Crie a pasta se o agente existir e ela não:

   | Agente | Existe se houver | Pasta de skills |
   |---|---|---|
   | Codex | `~/.codex` | `~/.codex/skills` |
   | Claude Code | `~/.claude` | `~/.claude/skills` |
   | Gemini (Antigravity) | `~/.gemini` | `~/.gemini/config/skills` |
   | Outros que seguem Agent Skills | | `~/.agents/skills` |

   Comandos de cópia (troque `<destino>` pela pasta da tabela):
   - macOS e Linux: `mkdir -p <destino> && cp -R skills/* <destino>/`
   - Windows (PowerShell): `New-Item -ItemType Directory -Force <destino> | Out-Null; Copy-Item -Recurse -Force skills\* <destino>\`

   Se já existir uma pasta com o mesmo nome no destino, pergunte ao usuário antes de sobrescrever.
3. Regras globais (opcional, pergunte ao usuário): o conteúdo de `regras/AGENTS.md` vai no arquivo de regras de cada agente. Se o arquivo já existir, **acrescente** no fim, nunca substitua:

   | Agente | Arquivo de regras |
   |---|---|
   | Codex | `~/.codex/AGENTS.md` |
   | Claude Code | `~/.claude/CLAUDE.md` |
   | Gemini | `~/.gemini/GEMINI.md` |

4. Confira: liste a pasta de skills de cada agente e mostre ao usuário as 8 skills instaladas. Diga que o agente precisa ser reaberto para enxergar as skills novas.

## Teste em tela (para o agente clicar e preencher)

A skill `testar-em-tela` usa o navegador do agente. Claude com Chrome e o Antigravity já têm um. No Codex pelo terminal, ligue um navegador por MCP, uma vez, acrescentando ao `~/.codex/config.toml`:

```toml
[mcp_servers.chrome-devtools]
command = "npx"
args = ["-y", "chrome-devtools-mcp@latest"]
```

Precisa de Node 22+ e Google Chrome. Sem isso, o agente ainda tira print da tela pelo Chrome sem janela, mas não clica: o que depende de clique sai como `NÃO VERIFICADO`. Esta configuração não foi testada dentro do Codex.

## Instalar à mão

1. Baixe o repositório (`git clone` ou o ZIP do GitHub) e extraia.
2. Copie as pastas de dentro de `skills/` para a pasta de skills do seu agente (tabela do passo 2 acima).
3. Opcional: cole o conteúdo de `regras/AGENTS.md` no fim do arquivo de regras do agente (tabela do passo 3).
4. Reabra o agente.

## Atualizar

Baixe a versão nova e copie `skills/` de novo por cima. Uma skill que você editou localmente será sobrescrita: guarde a sua cópia antes.

## Remover

Apague, na pasta de skills do agente, as pastas com os nomes de `skills/` (`auditar-assertividade`, `engenharia-frontend`, `entregar`, `fidelidade-figma`, `sonar-pr`, `spec-driven`, `testar-em-tela`, `validar-mudanca`). Se colou as regras, apague o trecho do arquivo de regras.

## Extras (opcional)

A pasta `extras/` tem o que deixa as skills automáticas e mais rápidas, para quem quiser: o validador de um comando só (`validate.sh`), o verificador de citações e imports (`decide.mjs`), os hooks do Codex que não deixam o turno terminar com erro e o cartão por repositório. Precisa de Git, bash, jq e Node 22+.

```sh
node extras/instalar.mjs              # liga as skills, as regras do Codex, os hooks e cria ~/.my-skills-extras
node extras/instalar.mjs --verificar  # confere a instalação
node extras/instalar.mjs --remover    # desfaz só o que ele fez
```

No Windows, instale antes `winget install --id Git.Git -e; winget install --id jqlang.jq -e; winget install --id OpenJS.NodeJS.LTS -e`, feche e abra o PowerShell. O instalador acha o Git Bash sozinho. As skills funcionam igual sem os extras: quando `~/.my-skills-extras` existe, elas usam o atalho; quando não existe, seguem os passos escritos.

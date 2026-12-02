---
name: sonar-pr
description: Verifica e corrige a análise do Sonar (SonarCloud ou SonarQube) de um pull request - status do quality gate, lista de issues, code smells, hotspots e cobertura de código novo, correção por regra e nova checagem. Use quando o usuário disser "veja se o sonar passou", "deu problema no sonar", "corrija os code smells", "o sonar reportou", colar issues do Sonar ou um link de build ou PR com falha de qualidade.
compatibility: Requer curl e, para ler o CI, gh ou az. A API exige SONAR_TOKEN no ambiente para projetos privados.
---

# Sonar no PR

## Onde está a configuração

Procure no repo, nesta ordem: `sonar-project.properties`, o arquivo de configuração do pipeline (`.github/workflows/`, `azure-pipelines.yml`) e `~/.config/agent-skills/contexto.md`, se existir. Anote a chave do projeto, a organização, as exclusões e se o gate bloqueia o pipeline. Leia as exclusões antes de corrigir ou testar um arquivo: arquivo excluído não conta.

Atalho opcional: se a pasta `~/.my-skills-extras` existir, `~/.my-skills-extras/sonar-pr/sonar.sh <projectKey> <número do PR> [host]` faz o passo 1 de uma vez e termina em `RESULTADO: GATE OK` ou `GATE FALHOU`.

Antes de corrigir, abra `references/regras.md` (nesta skill): tabela regra → correção para as regras mais comuns e para cada condição do gate.

## Critério de pronto

- Cada issue listada foi corrigida ou tem motivo escrito para ficar.
- Nenhum `NOSONAR`, exclusão nova ou limiar alterado.
- A skill `validar-mudanca` rodou no modo completo depois da última correção.
- O gate só é dito "passou" depois de lido de novo no pipeline ou pela API. Até lá, escreva "aguardando nova análise".

## 1. Descobrir o resultado (nesta ordem)

1. Com `SONAR_TOKEN` no ambiente (`H` é o host, por exemplo `https://sonarcloud.io`):
   ```sh
   curl -s -u "$SONAR_TOKEN:" "$H/api/qualitygates/project_status?projectKey=$K&pullRequest=$N"
   curl -s -u "$SONAR_TOKEN:" "$H/api/issues/search?componentKeys=$K&pullRequest=$N&resolved=false&ps=500"
   curl -s -u "$SONAR_TOKEN:" "$H/api/hotspots/search?projectKey=$K&pullRequest=$N&status=TO_REVIEW"
   curl -s -u "$SONAR_TOKEN:" "$H/api/measures/component?component=$K&pullRequest=$N&metricKeys=new_coverage,new_duplicated_lines_density,new_violations"
   ```
   Passe a saída por `jq` e fique só com regra, arquivo, linha e mensagem.
2. Log do CI: `gh pr checks <n>` e `gh run view <run> --log | grep -iE "sonar|quality gate"`, ou o equivalente do `az pipelines`.
3. Painel do PR no navegador do agente, se houver sessão.
4. Sem nada disso, peça ao usuário para colar as issues. Nunca invente issue nem resultado de gate.

Responda com: gate (passou ou falhou, e por qual condição), issues por severidade, cobertura e duplicação do código novo, link.

## 2. Corrigir

- Agrupe por regra e corrija regra a regra, sem mudar comportamento.
- Cobertura baixa de código novo se resolve com teste do código novo, no padrão dos testes vizinhos. Nunca com exclusão.
- Nunca silencie com `NOSONAR`, nova exclusão ou mudança na configuração sem o usuário aprovar.
- Hotspot de segurança: explique o risco e proponha a correção. Marcar como seguro é decisão do usuário.
- Depois de corrigir, valide (skill `validar-mudanca`).

## 3. Fechar

Liste o que foi corrigido por regra e o que ficou, com o motivo. Commit e push pela skill `entregar`. Depois que o pipeline rodar, confira de novo pelo passo 1.

## Ignore nos documentos versionados
Liste aqui, de forma literal, o que o README ou o AGENTS.md do repo afirma e não é verdade. Exemplo: "NÃO existe o script `start:standalone`".

## Onde fica cada coisa
- `src/<pasta>/`: o que mora aqui e o que nunca pode morar.
- Onde ficam testes, fixtures, textos, rotas e estilos.

## Regras
- Uma regra por linha, verificável. Biblioteca a usar, biblioteca proibida, limiar de cobertura.

## Rodar local
- Comando, porta e pré-requisito.

## Validar
- Enquanto edita: skill `validar-mudanca`, modo rápido (ou `~/.my-skills-extras/validar-mudanca/validate.sh quick`)
- Antes de entregar: skill `validar-mudanca`, modo completo (ou `~/.my-skills-extras/validar-mudanca/validate.sh full`)

## Armadilhas
- O que quebra e o que fazer (parar e avisar, nunca contornar).

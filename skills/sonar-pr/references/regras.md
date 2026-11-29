# Regras mais comuns e como corrigir sem mudar comportamento

Confirme sempre a mensagem da issue: ela diz o que a regra quer naquele ponto. Se a regra não está aqui, leia a descrição no painel antes de corrigir.

## TypeScript e JavaScript

| Regra | O que acusa | Correção |
|---|---|---|
| `S3776` | complexidade cognitiva alta | extraia blocos para funções nomeadas, use retorno antecipado, troque cadeia de `if` por mapa de casos |
| `S3358` | ternário dentro de ternário | extraia para variável, função ou `if` |
| `S6759` | props do componente não são somente leitura | envolva o tipo das props em `Readonly<...>` |
| `S1874` | uso de API obsoleta | troque pela API que a própria mensagem indica |
| `S6582` | encadeamento com `&&` | use encadeamento opcional `?.` |
| `S4325` | asserção de tipo desnecessária | remova o `as` ou o `!` |
| `S1128` | import não usado | remova o import |
| `S1854` | atribuição que nunca é lida | remova a atribuição ou use o valor |
| `S6478` | componente definido dentro de outro componente | mova para fora e passe o que precisa por props |
| `S6479` | índice do array como `key` | use um identificador estável do item |
| `S2004` | funções aninhadas demais | extraia a função interna para o nível do módulo |
| `S1082` | clique sem equivalente de teclado | use `button`, ou acrescente `onKeyDown`, `role` e `tabIndex` |
| `S6853` | rótulo sem controle associado | ligue com `htmlFor` e `id`, ou envolva o controle no `label` |
| `S125` | código comentado | apague o trecho |

## C#

| Regra | O que acusa | Correção |
|---|---|---|
| `S1144` | membro privado não usado | remova o membro |
| `S1481` | variável local não usada | remova a variável |
| `S3925` / `S2139` | exceção tratada de forma incompleta | registre e relance com contexto, ou deixe subir |
| `S6966` | chamada síncrona onde existe versão assíncrona | use a versão `Async` com `await` |
| `S2325` | método que pode ser estático | marque como `static` |
| `S1172` | parâmetro não usado | remova o parâmetro e ajuste as chamadas |

## Condições do gate

| Condição | Como resolver |
|---|---|
| cobertura do código novo abaixo do limite | escreva teste para as linhas novas não cobertas; nunca exclua arquivo |
| duplicação do código novo acima do limite | extraia o trecho repetido para função ou componente compartilhado |
| nota de confiabilidade, segurança ou manutenção | zere as issues novas da categoria correspondente |
| hotspot de segurança por revisar | explique o risco e proponha a correção; marcar como seguro é decisão do usuário |

# 13 — Arquitetura de escolhas e consequências

## Objetivo
Criar escolhas persistentes e consequências narrativas verificáveis sem transformar o projeto em uma árvore impossível de manter.

## Modelo recomendado
Usar uma combinação de:
1. **Flags de eventos:** registram fatos que aconteceram, como uma conversa, promessa, encontro ou conflito.
2. **Estados relacionais:** armazenam dimensões de conhecimento, proximidade e confiança por par de personagens.
3. **Estados de personagem:** registram objetivos, informações conhecidas, compromissos e mudanças relevantes.
4. **Estados de interpretação do protagonista:** usados com cuidado em cenas internas e no desenvolvimento da Aura.
5. **Variáveis de capítulo e cronologia:** registram dia, período, capítulo e sequência de eventos.

Não usar uma pontuação universal de bondade, popularidade ou saúde mental.

## Registro de decisões
Uma decisão relevante deve registrar:
- Identificador estável.
- Capítulo e cena.
- Opção escolhida.
- Contexto necessário.
- Efeitos imediatos.
- Efeitos adiados ou condições que podem consultar a decisão.
- Texto de auditoria para depuração, não necessariamente mostrado ao jogador.

Decisões cosméticas ou de tom podem não precisar persistir se não tiverem efeito futuro.

## Consequências tardias
As cenas futuras consultam flags e estados. Uma consequência pode:
- Alterar uma fala.
- Mudar a disponibilidade de um encontro.
- Modificar quem conhece determinada informação.
- Criar ou remover uma oportunidade.
- Alterar a participação de alguém em uma cena.
- Produzir uma cena alternativa curta.
- Modificar a interpretação de um acontecimento.

A ausência de uma consequência explícita não significa que a escolha foi ignorada; porém, decisões importantes precisam ter efeitos perceptíveis em algum momento.

## Relações entre personagens
Relacionamentos são direcionais e pertencem a pares. A percepção de A sobre B não precisa ser igual à percepção de B sobre A.

Dimensões iniciais:
- Conhecimento.
- Proximidade.
- Confiança.

Evitar números visíveis ao jogador. Internamente, usar estados ou faixas discretas, com transições justificadas por acontecimentos. Não aumentar confiança automaticamente só porque houve uma conversa.

## Autonomia e cenas fora de tela
Personagens podem tomar decisões sem o protagonista. Essas mudanças devem ocorrer em eventos narrativos planejados, não em simulação aleatória que crie contradições. O roteiro registra o que aconteceu, quem sabe e quem ainda desconhece o fato.

## Ramificações controladas
Preferir ramificações que:
- Produzem variações de diálogo, participação e cena.
- Podem divergir por um período.
- Reencontram marcos centrais sem apagar consequências.
- Preservam continuidade e custo de produção viável.

Não criar uma ramificação longa para cada resposta de diálogo. Combinar consequências locais, flags e estados persistentes.

## Prevenção de contradições
Cada cena deve declarar:
- Pré-condições.
- Personagens presentes.
- Informações que cada personagem conhece.
- Eventos que precisam ter ocorrido.
- Estados consultados.
- Estados alterados.
- Resultado padrão se uma condição opcional não existir.

Criar testes de continuidade para combinações relevantes de escolhas. Não permitir que um personagem mencione informação que não recebeu nem que um evento aconteça duas vezes sem intenção narrativa.

## Salvamento
Salvar estado de capítulo, cronologia, flags, relações e escolhas persistentes. Usar versão de schema para permitir migração de saves se a estrutura mudar. O replay de capítulos deve ocorrer em sessão separada e não sobrescrever o save principal sem confirmação explícita.

## Aura e cuidado narrativo
Estados internos como isolamento, ressentimento, autonegação e desconexão são ferramentas narrativas invisíveis, não diagnóstico nem moralidade. Considerar contexto, repetição e possibilidade de apoio. Uma decisão isolada nunca deve determinar o destino emocional do protagonista.

## Implementação
Esta é uma especificação conceitual. Antes de codificar, o agente deve apresentar uma proposta técnica para Godot 4, incluindo formato de dados, fluxo de eventos, persistência, testes e limitações. A implementação só começa após aprovação.

# ENTRE LINHAS — Plano de Migração Godot → Ren'Py 8.6.2

## Visão Geral

Plano estruturado para migrar o projeto ENTRE LINHAS da Godot 4.8 para a Ren'Py 8.6.2, preservando toda a narrativa, personagens e direção criativa estabelecida.

## 1. Fases da Migração

### Fase 1: Estrutura e Protótipo Base (Atual)
**Objetivo**: Criar a base técnica Ren'Py funcional com protótipo minimamente viável.

- [x] Estrutura de pastas criada ✅
- [x] Backup Godot 4.8 preservado ✅
- [x] Script inicial implementado ✅
- [x] Documentação de migração criada ✅
- [x] Arquitetura documentada ✅
- [ ] Validar projeto no SDK Ren'Py 8.6.2 ⏳
- [ ] Testar menu principal ⏳
- [ ] Testar diálogos ⏳
- [ ] Testar escolhas e consequências ⏳
- [ ] Testar save/load ⏳

**Critério de conclusão**: Projeto abre no Ren'Py, menu principal funciona, diálogos funcionam, save/load funciona.

---

### Fase 2: Conteúdo Narrativo Inicial
**Objetivo**: Implementar o capítulo inicial com personagens e cenas básicas.

- [ ] Primeira cena completa (living room)
- [ ] Diálogos definitivos para capítulo 1
- [ ] Arte de personagens placeholder
- [ ] Fundos de cena placeholder
- [ ] Sistema de escolhas com 2+ opções
- [ ] Consequências imediatas registradas em flags
- [ ] Sistema de save/load refinado

**Critério de conclusão**: Jogador consegue jogar do início ao primeiro ponto de decisão, com salvamento funcional.

---

### Fase 3: Sistema de Aura e Relacionamentos
**Objetivo**: Implementar os sistemas psicológicos e relacionais definidos.

- [ ] Sistema de Aura fully implemented (_aura_levels com 4 aspectos)
- [ ] Sistema de relacionamentos direcionais (_relationships dict)
- [ ] Sistema de conhecimento individual (_knowledge dict)
- [ ] Eventos fora da presença do protagonist
- [ ] Consequências adiadas baseadas em decisões anteriores
- [ ] Integração da Aura nas escolhas e diálogos

**Critério de conclusão**: O sistema de Aura afeta diálogos e disponibilidade de escolhas de forma visível.

---

### Fase 4: Expansão Narrativa
**Objetivo**: Implementar os capítulos restantes e polir a experiência.

- [ ] Capítulos 2, 3, 4, 5 completos
- [ ] Todos os personagens com artes finais
- [ ] Todos os cenários ilustrados
- [ ] Finais da história implementados
- [ ] Sistema de replay de capítulos
- [ ] Otimização de desempenho
- [ ] Build para distribuição

**Critério de conclusão**: Jogo completo jogável do início ao fim, com todos os finais acessíveis.

---

### Fase 5: Launch e Distribuição
**Objetivo**: Preparar o jogo para publicação.

- [ ] QA em todas as rotas e finais
- [ ] Build para Windows
- [ ] Build para mobile (se aplicável)
- [ ] Publicação na itch.io ou Steam
- [ ] Material de marketing (prints, descrição)
- [ ] Suporte ao cliente setup

**Critério de conclusão**: Jogo publicado e acessível ao público.

---

## 2. Riscos e Mitigação

| Risco | Probabilidade | Impacto | Mitigação |
|-------|--------------|---------|-----------|
| Arte placeholder não substituiída a tempo | Alta | Usar Godot sprites como referência temporária; documentar que são provisórios |
| Perda de dados na migração Godot → Ren'Py | Média | Backup integral em `godot_legacy/`; schema de save versionado |
| Conceito de Aura mal implementado | Média | Manter conceito psicológico/simbólico, não sobrenatural; testar com foco no tom |
| Escopo crescer sem controle | Média | Seguir roadmap Fase por Fase; documentar "fora de escopo" para fases futuras |
| SDK Ren'Py não funcionar como esperado | Baixa | Verificar compatibilidade ao validar protótipo; manter Godot como fallback |

---

## 3. Dependências

| Dependência | Tipo | Fonte |
|-------------|------|-------|
| SDK Ren'Py 8.6.2 | Ambiente técnico | `C:\Games\renpy-8.6.2-sdk` |
| Documentos criativos (01-13) | Conteúdo | `docs/` pastas originais |
| Godot 4.8 project | Backup de referência | `godot_legacy/game/` |
| Sprites Godot placeholder | Referência visual | `game/characters/player/` |
| Arquitetura 01-14 | Documento de base | `docs/14-ARQUITETURA-TECNICA.md` |

---

## 4. Critérios de "Pronto" para Próxima Fase

Avançar da Fase 1 para a Fase 2 somente quando todos os itens abaixo estiverem verde:

- [ ] `renpy run` no SDK não dá erros de sintaxe crítica
- [ ] Menu principal exibe opções funcionais (Novo Jogo, Carregar, Sair)
- [ ] Cena de demonstração roda do início ao primeiro choice
- [ ] Diálogos aparecem com formatação correta (nome do personagem + texto)
- [ ] Escolhas funcionam (ao selecionar, avança ou registra flag)
- [ ] Consequência de escolha é visível (flag alterna, texto muda posteriormente)
- [ ] Save game funciona (arquivo criado em user://saves/)
- [ ] Load game restaura flags e estado corretamente
- [ ] Nenhum erro crítico no log do Ren'Py
- [ ] Documentação (18-MIGRACAO-REN-PY.md e 19-ARQUITETURA-REN-PY.md) refletem implementação atual
- [ ] Aprovação explícita do usuário para avançar

---

## 5. Registro de Decisões Técnicas

| Decisão | Alternativas Consideradas | Motivação |
|---------|--------------------------|-----------|
| Usar `script.rpy` único em vez de múltiplos arquivos .rpy | Múltiplos arquivos por cena | Mais simples para protótipo; escalável depois |
| Python via `python:` blocks para lógica complexa | GDScript via modulação | Ren'Py Python mais poderoso; consistente com autoloads Godot |
| Flag system via dicionário global `_flags` | Sistema de arquivos JSON | Mais rápido para protótipo; persistência nativa do Ren'Py para saves |
| Relações como dict dimensionais vs. sistema de pontuação universal | Sistema de pontuação 0-100 | Direcionalidade preservada sem reduzir a nuances das relações |
| Aura como dict de 4 floats vs. variável única | Sistema de nível único (0-1) | Mais granularidade para afetar aspectos diferentes do gameplay |
| Cenas via labels Ren'Py vs. cena files separadas | .tscn Godot convertidos | Labels mais simples para protótipo; conversão completa depois |
| Sistema de save nativo Ren'Py vs. JSON manual | JSON manual via Python | Nativo do Ren'Py mais robusto; schema versionado para compatibilidade futura |

---

## 6. Registro de Riscos Conhecidos

- [x] Placeholder sprites sendo usados (documentado como temporário)
- [x] Cenários Godot convertidos em imagens estáticas (aceitável para protótipo)
- [x] Sistema de save/load schema versionamento básico (planejado aprimoramento futuro)
- [x] Conceito de Aura implementado conceitual mas sem eventos narrativos definitivos (fase futura)
- [x] Movimento 3D Godot removido (substituído por narrativa interativa choice-based)

---

## 7. Contato e Aprovação

**Responsável pela migração**: Engineer responsável pelo projeto ENTRE LINHAS  
**Data de início**: 22/12/2026  
**Data de aprovação da Fase 1**: Pendente (aguardar validação de testes)  
**Próxima aprovação**: Após validação dos critérios "Pronto para Próxima Fase" (seção 4)  

**Não avançar para Fase 2 sem aprovação explícita do usuário.**

---

## 8. Checklist Rápido

| Item | Status |
|------|--------|
| Projeto Godot 4.8 preservado | ✅ |
| Estrutura Ren'Py criada | ✅ |
| Script inicial escrito | ✅ |
| Documentação de migração escrita | ✅ |
| Arquitetura escrita | ✅ |
| Backup em godot_legacy/ | ✅ |
| Projeto válido no Ren'Py SDK | ⏳ |
| Menu principal testado | ⏳ |
| Diálogos testados | ⏳ |
| Escolhas testadas | ⏳ |
| Save/Load testado | ⏳ |
| Aprovação do usuário | ⏳ |
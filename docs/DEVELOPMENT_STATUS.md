# Status de desenvolvimento

**Última referência:** `main` em `ff6ee3ca4d8335939b1d1805406abdf8e1c21338`.

| Sistema | Status | Observação |
|---|---|---|
| Site e navegação principal | Implementado | Coberto pelo smoke test |
| Sanrio Life e estado central | Implementado | Persistência local via localStorage |
| XP, níveis e amizades | Implementado | Regras básicas e testes de progressão |
| Missões diárias | Parcial | Conjunto limitado de missões |
| Inventário | Parcial | Estrutura e itens básicos, sem catálogo amplo |
| Economia | Parcial | Moedas e recompensas; loja geral não comprovada |
| Arcade | Parcial | Três desafios simples; retry e conclusão de rodadas validados no Chromium móvel |
| Ateliê 3D | Implementado | Cena procedural, cinco personagens e interação de aceno |
| Exploração 3D | Parcial | Praça em terceira pessoa; avatar provisório |
| Diálogos e amizade NPC | Parcial | Diálogo inicial e recompensa única por personagem |
| Casa | Parcial | Papel de parede e plantas |
| Fotografia | Parcial | Captura de canvas e armazenamento local limitado |
| Backup/restore | Implementado | JSON versionado, validação e rollback |
| Offline | Parcial | Shell em cache; validação de sessão offline incompleta |
| Mobile | Parcial | Chromium em viewport móvel; Safari físico pendente |
| Áudio | Não validado | Necessita auditoria e teste de dispositivo |
| Assets 3D finais | Pendente | Modelos atuais são procedurais |
| Sincronização multi-dispositivo | Não implementado | Não há backend/conta |
| Benchmark de performance | Pendente | Sem metas medidas de FPS/memória |
| Auditoria WCAG completa | Pendente | Smoke test não substitui auditoria formal |

## Próxima sequência

1. Concluir e validar PR #19.
2. Corrigir transações de persistência e testes de quota.
3. Evoluir o armazenamento de fotos com IndexedDB.
4. Expandir missões, loja, inventário e personalização com regras reais.
5. Melhorar mundo e avatar 3D.
6. Validar Safari/iOS e Android físicos.

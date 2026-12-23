# Status de desenvolvimento

**Última referência de código:** `main` após PR #22, commit `7425dd728ad0208d3a6bfd626dd62b8ae2905ad1`.

| Sistema | Status | Observação |
|---|---|---|
| Site e navegação principal | Implementado | Coberto pelo smoke test |
| Sanrio Life e estado central | Implementado | Persistência local via localStorage e rollback de falha |
| XP, níveis e amizades | Implementado | Regras básicas e testes de progressão |
| Missões diárias | Parcial | Conjunto limitado de missões |
| Inventário | Parcial | Estrutura e itens básicos, sem catálogo amplo |
| Economia | Parcial | Moedas e recompensas; loja geral não comprovada |
| Arcade | Parcial | Três desafios simples; retry e conclusão validados no Chromium móvel |
| Ateliê 3D | Implementado | Cena procedural, cinco personagens e interação de aceno |
| Exploração 3D | Parcial | Praça em terceira pessoa; avatar provisório |
| Colecionáveis 3D | Implementado | Oito estrelas, coleta por proximidade, recompensa atômica e persistência |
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

## Validação recente

- PR #22 integrada em `7425dd728ad0208d3a6bfd626dd62b8ae2905ad1`.
- CI da PR passou, incluindo testes centrais, auditoria e smoke test Playwright móvel.
- A publicação GitHub Pages correspondente ainda precisa de confirmação de conclusão.

## Próxima sequência

1. Confirmar o resultado do deploy GitHub Pages da integração da PR #22.
2. Recuperar seletivamente a implementação antiga de aventura/ilhas, integrando-a ao estado central sem criar saves paralelos.
3. Expandir missões, diálogos e atividades com objetivos/recompensas persistentes.
4. Avaliar migração segura das fotografias para IndexedDB, preservando saves existentes.
5. Melhorar casa, loja, inventário e personalização.
6. Melhorar mundo e avatar 3D.
7. Validar Safari/iOS e Android físicos quando houver dispositivos reais disponíveis.

# Plano de recuperação e finalização

## P0 — Estabilidade dos fluxos existentes

- [x] Corrigir consistência de mutações e rollback quando o `localStorage` falha.
- [x] Testar recompensas, moedas, XP e ledger em falha de armazenamento.
- [x] Validar retry e conclusão dos minijogos Cafeteria Express e Ritmo da Kuromi.
- [x] Validar coleta e persistência das oito Estrelas dos Sonhos na praça.
- [ ] Confirmar publicação GitHub Pages após a integração da PR #22.
- [ ] Verificar instalação, atualização e fallback offline do Service Worker em sessão real.

## P1 — Persistência e gameplay

- [ ] Avaliar migração das fotografias para IndexedDB, preservando compatibilidade com saves existentes.
- [ ] Criar testes de quota, armazenamento indisponível, corrupção e recuperação para IndexedDB.
- [ ] Expandir missões com objetivos verificáveis, recompensas e estados persistentes.
- [ ] Formalizar regras de compra, inventário, consumo e histórico de aquisição.
- [ ] Tornar a personalização da casa mais completa, com seleção e posicionamento de objetos.
- [ ] Implementar progressão e atividades exclusivas por personagem sem duplicação de recompensas.

## P2 — Mundo e experiência

- [ ] Recuperar seletivamente regiões/ilhas da branch antiga de aventura, sem importar sua arquitetura divergente inteira.
- [ ] Integrar transições de região ao estado central e ao sistema de backup.
- [ ] Evoluir o avatar provisório para um modelo final licenciado ou original.
- [ ] Melhorar navegação, colisões e legibilidade do cenário em telas pequenas.
- [ ] Adicionar atividades ambientais e objetos realmente interativos.
- [ ] Implementar roupas, acessórios e equipamentos com efeitos visuais no avatar.
- [ ] Avaliar áudio original/licenciado, respeitando autoplay e preferências.

## P3 — Qualidade e lançamento

- [ ] Executar matriz de testes em Safari/iOS e Chrome/Android físicos.
- [ ] Medir FPS, memória, tempo de carregamento e consumo em aparelhos modestos.
- [ ] Auditar acessibilidade por teclado, leitor de tela, contraste e alvos de toque.
- [ ] Testar sessão offline completa e recuperação após atualização do cache.
- [ ] Manter README, arquitetura, auditoria, status e changelog atualizados.
- [ ] Fazer smoke test na URL publicada após cada integração relevante.

## Regras de integração

- Não integrar PR com falha em teste crítico.
- Não sobrescrever dados de jogadores em migrações.
- Não introduzir serviços pagos ou banco remoto sem autorização.
- Não afirmar compatibilidade com dispositivo físico sem teste real.
- Não marcar itens como concluídos apenas por existirem elementos visuais.

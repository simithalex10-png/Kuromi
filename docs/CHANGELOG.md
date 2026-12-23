# Changelog

## 2026-12-23

### Exploração e personagens
- Integrado o modo de exploração em terceira pessoa com movimento, câmera, teclado, joystick virtual, limites e colisões.
- Adicionados Cinnamoroll e Pompompurin ao ateliê 3D procedural e ao sistema de proximidade/diálogo da exploração.
- Incluído o controlador de exploração no shell do Service Worker e atualizado o cache para `sanrio-life-shell-v7`.
- Corrigido o registro de recompensas de exploração para usar o estado central e evitar reivindicações repetidas.
- Adicionadas oito Estrelas dos Sonhos animadas e coletáveis na praça 3D, com contador no HUD.
- Cada estrela concede +5 moedas e +8 XP por uma única reivindicação atômica e persistente.
- A coleta mantém a estrela disponível quando o armazenamento falha e impede recompensa duplicada após reload.

### Salvamento e progresso
- Integrado o Save Vault local com exportação e importação JSON versionadas, validação e rollback.
- Corrigido o cálculo de progresso de XP por nível.
- Corrigida a consistência de mutações quando `localStorage` falha, com restauração do último snapshot persistido.
- Adicionadas regressões para persistência de recompensas, interações, quota e rollback.

### Minijogos
- Corrigidos os botões de nova tentativa da Cafeteria Express e do Ritmo da Kuromi por delegação de eventos.
- Smoke test valida erro, reinício, resposta correta e recompensa nos dois minijogos.

### Validação e publicação
- PR #18, #19, #20 e #21 integradas anteriormente.
- PR #22 integrada por squash em `7425dd728ad0208d3a6bfd626dd62b8ae2905ad1`.
- CI da PR #22 aprovado, incluindo smoke test Playwright em Chromium com viewport móvel simulada.
- A execução de publicação GitHub Pages do commit integrado foi iniciada; confirmar o resultado final do workflow antes de declarar a publicação concluída.

## Limitações conhecidas

- O avatar controlável é provisório.
- Os personagens 3D são procedurais.
- A praça é a única região explorável atualmente.
- A sincronização entre dispositivos não existe.
- Fotografias permanecem no armazenamento local; IndexedDB está pendente.
- Safari/iPhone físico e benchmark de performance ainda não foram validados.

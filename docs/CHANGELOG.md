# Changelog

## 2026-12-23

### Exploração e personagens
- Integrado o modo de exploração em terceira pessoa com movimento, câmera, teclado, joystick virtual, limites e colisões.
- Adicionados Cinnamoroll e Pompompurin ao ateliê 3D procedural e ao sistema de proximidade/diálogo da exploração.
- Incluído o controlador de exploração no shell do Service Worker e atualizado o cache para `sanrio-life-shell-v7`.
- Corrigido o registro de recompensas de exploração para usar o estado central e evitar reivindicações repetidas.
- Removidos halos decorativos antigos que cobriam a arte dos personagens.

### Salvamento e progresso
- Integrado o Save Vault local com exportação e importação JSON versionadas, validação e rollback.
- Corrigido o cálculo de progresso de XP por nível.
- Adicionadas regressões para persistência de recompensas e interações.

### Validação e publicação
- CI e publicação GitHub Pages aprovados para `ff6ee3c`.
- Smoke test de navegador executado em Chromium com viewport móvel simulada.
- PR #19 integrada em `b22e752`; corrigidos os botões de nova tentativa da Cafeteria Express e do Ritmo da Kuromi.
- Smoke test valida erro, reinício, resposta correta e recompensa nos dois minijogos.
- Teste de movimento por teclado tornado determinístico para reduzir flakiness no Chromium móvel.

## Limitações conhecidas

- O avatar controlável é provisório.
- Os personagens 3D são procedurais.
- A sincronização entre dispositivos não existe.
- Fotografias permanecem no armazenamento local; IndexedDB está pendente.
- Safari/iPhone físico e benchmark de performance ainda não foram validados.

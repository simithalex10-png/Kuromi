# Arquitetura atual do Sanrio Life

## Visão geral

O Sanrio Life é publicado como site estático no GitHub Pages. A aplicação é construída com HTML, CSS e JavaScript no navegador. Não há backend obrigatório, autenticação de usuário nem banco de dados remoto configurado.

## Camadas principais

- **Interface:** `index.html` reúne as telas e os pontos de montagem da experiência. Os estilos estão em `css/`.
- **Estado do Sanrio Life:** `js/sanrio-core.js` mantém moedas, XP, nível, amizades, inventário, coleções, missões, casa, fotografias e histórico no armazenamento local do navegador, usando a chave `sanrioLifeCore_v2`.
- **Exploração 3D:** `js/sanrio-exploration.js` controla o modo em terceira pessoa, movimento, câmera, joystick virtual, colisões, proximidade dos NPCs e diálogos.
- **Ateliê 3D:** o cenário Three.js principal usa geometrias procedurais e animações; os personagens atuais não são arquivos oficiais 3D.
- **Backup:** `js/save-vault.js` exporta e importa um arquivo JSON versionado. Valida formato, tamanho e chaves permitidas e tenta restaurar o estado anterior se a escrita falhar.
- **Offline:** `sw.js` mantém um shell em cache, tenta buscar recursos da rede e usa o cache como fallback. A versão atual do shell é `sanrio-life-shell-v7`.
- **Qualidade e publicação:** `.github/workflows/quality-check.yml` executa verificações JavaScript, testes Node e smoke test Playwright/Chromium. `.github/workflows/deploy-pages.yml` publica a branch `main`.

## Fluxo de dados

1. O navegador carrega a página e os módulos JavaScript.
2. O módulo central lê e normaliza o estado salvo localmente.
3. As ações de jogo atualizam o estado central e tentam persistir no `localStorage`.
4. O Save Vault permite ao jogador exportar ou importar um snapshot manual.
5. O Service Worker pode servir recursos previamente armazenados quando a rede não está disponível.

## Limites arquiteturais conhecidos

- O progresso é local ao navegador e à origem do site. Não sincroniza entre dispositivos.
- Fotografias são mantidas no estado local e podem pressionar a cota do `localStorage`.
- O avatar controlável da exploração é provisório.
- Os ambientes e personagens 3D são procedurais; não há pipeline de assets VRM/GLB validado.
- A experiência de exploração atual é uma praça, não um mundo com transições completas entre regiões.

## Princípios para evolução

- Preservar chaves e dados existentes durante mudanças de persistência.
- Não introduzir backend, conta ou banco remoto sem necessidade comprovada.
- Manter o modo offline compatível com os módulos efetivamente carregados.
- Preferir mudanças pequenas, em branches e PRs, com regressões reproduzíveis.
- Não declarar compatibilidade Safari/iPhone físico com base apenas em Chromium emulado.

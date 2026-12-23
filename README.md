# Kuromi & My Melody · Nosso mundinho

Experiência interativa em português, feita em HTML, CSS e JavaScript e publicada no GitHub Pages.

## O que existe no projeto

- Tela inicial responsiva com Kuromi e My Melody.
- Mapa com ambientes temáticos, diálogos e escolhas.
- Histórias interativas com capítulos e decisões.
- Mundo 2D navegável, personagens selecionáveis e interações.
- Ateliê com cenário 3D procedural, personagens animados, câmera orbital por toque/arraste e objetos com gravidade e colisão simples.
- Experiência de partículas com câmera, processada localmente no navegador.
- Jogos de memória, reflexos, busca, confeitaria, quiz e criação de looks.
- Sanrio Life com moedas, XP, amizades, inventário, missões diárias, casa, museu, minijogos e álbum.
- Salvamento local no navegador por `localStorage`; não existe sincronização entre aparelhos ou conta de usuário.
- Service worker com atualização de recursos pela rede e fallback de cache quando estiver offline.

## Personagens e imagens

As ilustrações 2D usadas pelo site são carregadas dos endereços públicos de imagens do site corporativo da Sanrio. O navegador apresenta uma arte alternativa caso uma imagem externa não carregue. O cenário 3D usa modelos procedurais originais feitos com geometria do Three.js, não arquivos 3D oficiais.

Os personagens e marcas pertencem aos respectivos titulares. O repositório não concede licença para uso comercial ou redistribuição das imagens oficiais.

## Documentação técnica

- [Arquitetura](docs/ARCHITECTURE.md)
- [Auditoria técnica](docs/AUDIT.md)
- [Plano de recuperação](docs/RECOVERY_PLAN.md)
- [Status de desenvolvimento](docs/DEVELOPMENT_STATUS.md)
- [Changelog](docs/CHANGELOG.md)

## Executar localmente

Com Node.js instalado, na raiz do repositório:

```bash
node --check js/sanrio-core.js
node --check sw.js
node --test tests/*.test.js
```

Para abrir no navegador, inicie um servidor estático:

```bash
python -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Teste de navegador

O smoke test usa Playwright e Chromium em viewport de iPhone:

```bash
npm install --no-save playwright
npx playwright install --with-deps chromium
node tests/browser-smoke.cjs
```

A automação cobre navegação, telas, histórias, minijogos, Sanrio Life, interações do cenário 3D e persistência após recarregar. Ela não substitui a validação em Safari/iPhone físico, especialmente para câmera, gestos e desempenho gráfico.

## Publicação

O site é publicado automaticamente pela GitHub Action **Publish Kuromi site** quando há atualização na branch `main`.

Site: https://simithalex10-png.github.io/Kuromi/

Acompanhe as verificações na aba **Actions** do repositório.

## Backup e restauração do progresso

Na tela **Sanrio Life**, use **Exportar save** para baixar um arquivo JSON versionado com as chaves locais de progresso reconhecidas pelo jogo. Guarde uma cópia fora do navegador, por exemplo em Arquivos/iCloud Drive ou em outro dispositivo.

Use **Importar save** para restaurar um arquivo exportado anteriormente. A importação valida formato, versão, tamanho e chaves permitidas; restaura o snapshot e remove chaves de progresso reconhecidas que não existiam no backup. Chaves desconhecidas do navegador não são alteradas. A operação guarda o estado anterior em memória e tenta rollback se o armazenamento falhar.

O limite atual do arquivo é 4 MiB. Saves com fotos grandes podem ultrapassá-lo; nesse caso a exportação é recusada, sem produzir um backup incompleto. O Save Vault é backup manual local, não sincronização entre aparelhos. As fotos continuam no save atual e a migração para IndexedDB fica como etapa futura.

O fluxo tem testes automatizados em Node.js. Ainda precisa de validação em Safari/iPhone físico.

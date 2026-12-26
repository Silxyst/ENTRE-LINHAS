# ENTRE LINHAS

Jogo narrativo single-player em **Pixel Art 2D** para navegador, ambientado no outono britânico em Westbridge (Inglaterra).

> Uma mesma situação pode ser vivida de maneiras diferentes por pessoas diferentes. O jogador influencia o que cada personagem leva consigo depois.

## Estado Atual
**Parte 1 (Ato 1 — Vertical Slice Web) — PRONTA PARA GITHUB PAGES**

A versão jogável principal vive em `web/` (Vite + TypeScript + Canvas 2D + Web Audio API), com:
- **Palco 2D Pixel Art com paralaxe em camadas (60 FPS):** sala da casa em Westbridge, High Street e Westbridge Sixth Form College.
- **7 cutscenes coreografadas + 5 close-ups cinematográficos de interação** diretamente sobre a arte real dos cenários.
- **3 minigames cotidianos integrados à arte do jogo:** organizar a sala, preparar chá & torrada e traçar a rota no mapa de Westbridge (condicionados às escolhas feitas).
- **Escolhas persistentes, cena autônoma fora de tela e reflexo atrasado da Aura.**
- **Sistema sonoro original em Web Audio API:** piano de feltro com reverb de sala, chuva/ambiente por cena, passos por superfície, foley de interface e mixer com 4 volumes salvos localmente.
- **Saves em 3 slots + autosave + exportação JSON.**

## Como rodar localmente

```bash
cd web
npm install
npm run dev
```

Para gerar o build de produção:

```bash
cd web
npm run build
```

## Publicação no GitHub Pages
O workflow automático já está configurado em `.github/workflows/deploy-web.yml`.
1. Suba o repositório para o GitHub na branch `main`.
2. Em **Settings → Pages → Source**, selecione **GitHub Actions**.

## Documentação Criativa e de Produção
- [01 — Visão geral](docs/01-VISAO-GERAL.md)
- [02 — Direção criativa](docs/02-DIRECAO-CRIATIVA.md)
- [03 — Universo e personagens](docs/03-UNIVERSO-E-PERSONAGENS.md)
- [04 — Narrativa e escolhas](docs/04-NARRATIVA-E-ESCOLHAS.md)
- [05 — Aura](docs/05-AURA.md)
- [06 — Direção visual](docs/06-DIRECAO-VISUAL.md)
- [07 — Gameplay](docs/07-GAMEPLAY.md)
- [08 — Roadmap](docs/08-ROADMAP.md)
- [09 — Escopo do jogo](docs/09-ESCOPO-DO-JOGO.md)
- [10 — Cronologia e estrutura temporal](docs/10-CRONOLOGIA-E-TEMPO.md)
- [11 — Núcleo familiar](docs/11-NUCLEO-FAMILIAR.md)
- [12 — Identidade do protagonista](docs/12-PROTAGONISTA.md)
- [13 — Arquitetura de escolhas e consequências](docs/13-SISTEMA-DE-ESCOLHAS.md)

## Estrutura do Repositório
- `web/`: **jogo jogável no navegador (versão principal)**.
- `.github/workflows/deploy-web.yml`: deploy automático no GitHub Pages.
- `docs/`: documentação narrativa, visual e técnica.
- `game/`, `godot_legacy/`, `renpy/`: arquivos históricos de protótipos anteriores (preservados).

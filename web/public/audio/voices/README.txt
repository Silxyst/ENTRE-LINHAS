ENTRE LINHAS — Pasta de Dublagem Real (Vozes)
==============================================

Como funciona:
Basta soltar os arquivos de áudio no formato `<nodeId>.ogg` nesta pasta:

  web/public/audio/voices/<nodeId>.ogg

Exemplos:
  - a1_03_mother_entrance.ogg
  - a1_05_aura_remark.ogg
  - a2_04_ethan_choice.ogg

Detecção automática:
- O jogo procura `./audio/voices/<nodeId>.ogg` automaticamente ao abrir cada fala.
- Se o arquivo existir, o áudio toca no barramento de Vozes, abaixa a música suavemente (-4 dB) e silencia o som de digitação (typewriter) durante a fala.
- Se o arquivo ainda não existir, o jogo segue normalmente com o som de digitação, sem erros.
- Falas da Voz Interior (`speaker === 'aura'`) recebem filtro íntimo em tempo real (320Hz–2800Hz + eco curtíssimo de 55ms) — portanto, grave a voz limpa e seca, sem efeitos de estúdio!

Especificação recomendada (leve para GitHub Pages):
- Formato: .ogg (Vorbis ou Opus)
- Canais: Mono
- Taxa de bits: 96 kbps
- Volume: normalizado sem pico acima de -1 dB (sem clipping)

Lista completa de IDs, tons e falas:
Consulte `docs/21-ROTEIRO-DUBLAGEM.md`.

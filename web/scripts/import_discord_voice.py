#!/usr/bin/env python3
"""Importa um audio enviado pelo Discord para a pasta de dublagem do ENTRE LINHAS.

Uso:
    python web/scripts/import_discord_voice.py <arquivo_audio> <nodeId>

Exemplo:
    python web/scripts/import_discord_voice.py "C:\\Users\\fabya\\Downloads\\voice-message.ogg" a1_12_olivia_meet

O que faz:
- Remove qualquer arquivo anterior do mesmo nodeId (.ogg, .mp3, .wav) para a voz real
  da sua amiga substituir imediatamente a voz de IA.
- Se `ffmpeg` estiver instalado no PATH, converte para OGG Opus limpo (48kHz mono,
  filtro passa-alta 80Hz para tirar ruído grave de mic e normalização de volume).
- Se `ffmpeg` nao estiver instalado e o arquivo ja for .ogg, .mp3 ou .wav, copia
  direto para web/public/audio/voices/<nodeId>.<ext> (suportado nativamente por audio.ts).
"""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

VOICES_DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "voices"
DIRECT_EXTS = {".ogg", ".mp3", ".wav"}


def sanitize_node_id(raw: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", raw.strip())
    if not cleaned:
        raise ValueError("nodeId invalido.")
    return cleaned


def remove_existing_variants(node_id: str) -> list[str]:
    removed: list[str] = []
    for ext in (".ogg", ".mp3", ".wav"):
        candidate = VOICES_DIR / f"{node_id}{ext}"
        if candidate.exists():
            candidate.unlink()
            removed.append(candidate.name)
    return removed


def import_voice(src_path: Path, node_id: str) -> Path:
    if not src_path.is_file():
        raise FileNotFoundError(f"Arquivo nao encontrado: {src_path}")

    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    removed = remove_existing_variants(node_id)
    if removed:
        print(f"Substituindo versao anterior: {', '.join(removed)}")

    ffmpeg = shutil.which("ffmpeg")
    ext = src_path.suffix.lower()

    if ffmpeg:
        dst_path = VOICES_DIR / f"{node_id}.ogg"
        cmd = [
            ffmpeg,
            "-y",
            "-i",
            str(src_path),
            "-ac",
            "1",
            "-ar",
            "48000",
            "-af",
            "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11",
            "-c:a",
            "libopus",
            "-b:a",
            "96k",
            str(dst_path),
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0 and dst_path.exists():
            print(f"OK (ffmpeg normalizado): {dst_path}")
            return dst_path
        print("Aviso: ffmpeg falhou, tentando copia direta...", file=sys.stderr)

    if ext in DIRECT_EXTS:
        dst_path = VOICES_DIR / f"{node_id}{ext}"
        shutil.copy2(src_path, dst_path)
        print(f"OK (copia direta): {dst_path}")
        return dst_path

    raise RuntimeError(
        f"Formato '{ext}' precisa do ffmpeg instalado para converter (ou peça para mandar em .ogg, .mp3 ou .wav)."
    )


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Importa audio do Discord para dublagem real do ENTRE LINHAS."
    )
    parser.add_argument("audio_file", help="Caminho do arquivo de audio baixado do Discord")
    parser.add_argument("node_id", help="ID da fala no jogo (ex.: a1_12_olivia_meet)")
    args = parser.parse_args()

    try:
        node_id = sanitize_node_id(args.node_id)
        import_voice(Path(args.audio_file), node_id)
        print("Agora rode 'Set-Location web; npm run build' para ouvir no navegador.")
        return 0
    except Exception as exc:
        print(f"ERRO: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""
Gera dublagens em WAV (mono, 16-bit, 24kHz) para o Ato 1 de ENTRE LINHAS
usando Gemini 2.5 Flash Preview TTS via biblioteca padrão do Python 3.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

MODEL_ENDPOINT = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-2.5-flash-preview-tts:generateContent"
)
DEFAULT_SAMPLE_RATE = 24000
RATE_LIMIT_SLEEP_SECONDS = 1.2
REQUEST_TIMEOUT_SECONDS = 90


def resolve_api_key(env_local_path: Path) -> str:
    """Busca GEMINI_API_KEY em os.environ ou em web/.env.local."""
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key

    if env_local_path.is_file():
        for raw_line in env_local_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("export "):
                line = line[len("export ") :].strip()
            if "=" not in line:
                continue
            name, value = line.split("=", 1)
            if name.strip() == "GEMINI_API_KEY":
                cleaned = value.strip().strip('"').strip("'").strip()
                if cleaned:
                    return cleaned

    raise RuntimeError(
        f"GEMINI_API_KEY não encontrada em os.environ nem em {env_local_path}"
    )


def parse_sample_rate(mime_type: str) -> int:
    """Extrai a taxa de amostragem de mimeTypes como 'audio/L16;rate=24000'."""
    match = re.search(r"rate=(\d+)", mime_type or "")
    if match:
        return int(match.group(1))
    return DEFAULT_SAMPLE_RATE


def extract_pcm_audio(response_json: dict) -> tuple[bytes, int]:
    """Extrai bytes PCM crus e sample rate da resposta do Gemini TTS."""
    candidates = response_json.get("candidates") or []
    for candidate in candidates:
        content = candidate.get("content") or {}
        for part in content.get("parts") or []:
            inline_data = part.get("inlineData") or part.get("inline_data")
            if not inline_data:
                continue
            b64_data = inline_data.get("data")
            if not b64_data:
                continue
            mime_type = inline_data.get("mimeType") or inline_data.get("mime_type") or ""
            pcm_bytes = base64.b64decode(b64_data)
            return pcm_bytes, parse_sample_rate(mime_type)

    raise ValueError(
        f"Nenhum áudio inline retornado pela API: {json.dumps(response_json, ensure_ascii=False)[:400]}"
    )


def synthesize_line(api_key: str, entry: dict) -> tuple[bytes, int]:
    """Chama o endpoint Gemini 2.5 Flash TTS para uma fala dirigida."""
    prompt_text = (
        f"Direção de atuação: {entry['direction']}\n\n"
        f"Fala em português do Brasil (pt-BR), atue exatamente o texto abaixo:\n"
        f"{entry['text']}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": entry["voiceName"]}
                }
            },
        },
    }

    url = f"{MODEL_ENDPOINT}?key={api_key}"
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
            body = resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code}: {err_body}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Erro de rede: {exc.reason}") from exc

    return extract_pcm_audio(json.loads(body))


def write_wav_mono_16bit(out_path: Path, pcm_bytes: bytes, sample_rate: int) -> None:
    """Escreve PCM L16 mono em arquivo .wav via módulo wave padrão."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".wav.tmp")
    with wave.open(str(tmp_path), "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm_bytes)
    tmp_path.replace(out_path)


def parse_args() -> argparse.Namespace:
    script_dir = Path(__file__).resolve().parent
    web_dir = script_dir.parent

    parser = argparse.ArgumentParser(
        description="Gera falas WAV de ENTRE LINHAS (Ato 1) com Gemini 2.5 Flash TTS."
    )
    parser.add_argument(
        "--direction-file",
        type=Path,
        default=script_dir / "voice_direction_act1.json",
        help="Caminho para o JSON de direção de dublagem.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=web_dir / "public" / "audio" / "voices",
        help="Pasta de saída para os arquivos <nodeId>.wav.",
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=web_dir / ".env.local",
        help="Arquivo .env.local alternativo caso GEMINI_API_KEY não esteja no ambiente.",
    )
    parser.add_argument(
        "--only",
        type=str,
        default=None,
        help="Gera apenas o nodeId especificado (útil para teste rápido).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Sobrescreve arquivos .wav já existentes.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    if not args.direction_file.is_file():
        print(f"ERRO: arquivo de direção não encontrado: {args.direction_file}", file=sys.stderr)
        return 1

    entries = json.loads(args.direction_file.read_text(encoding="utf-8"))
    if args.only:
        entries = [item for item in entries if item.get("nodeId") == args.only]
        if not entries:
            print(f"ERRO: nodeId '{args.only}' não encontrado em {args.direction_file}", file=sys.stderr)
            return 1

    try:
        api_key = resolve_api_key(args.env_file)
    except RuntimeError as exc:
        print(f"ERRO: {exc}", file=sys.stderr)
        return 1

    args.output_dir.mkdir(parents=True, exist_ok=True)
    total = len(entries)
    failures = 0

    for idx, entry in enumerate(entries, start=1):
        node_id = entry["nodeId"]
        out_path = args.output_dir / f"{node_id}.wav"

        if out_path.exists() and not args.force:
            print(f"[{idx}/{total}] SKIP {out_path.name} (já existe)")
            continue

        try:
            pcm_bytes, sample_rate = synthesize_line(api_key, entry)
            write_wav_mono_16bit(out_path, pcm_bytes, sample_rate)
            duration_s = len(pcm_bytes) / (sample_rate * 2)
            print(
                f"[{idx}/{total}] OK {out_path.name} "
                f"({entry['speaker']}/{entry['voiceName']}, {sample_rate}Hz, {duration_s:.2f}s)"
            )
        except Exception as exc:
            failures += 1
            print(f"[{idx}/{total}] ERR {out_path.name}: {exc}", file=sys.stderr)

        if idx < total:
            time.sleep(RATE_LIMIT_SLEEP_SECONDS)

    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())

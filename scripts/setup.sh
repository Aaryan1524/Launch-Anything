#!/usr/bin/env bash
# One-time setup for the launch-film engine: node deps, a python venv for the score + Whisper, and a tool check.
set -euo pipefail
ENGINE="$(cd "$(dirname "$0")/../engine" && pwd)"
cd "$ENGINE"
command -v ffmpeg >/dev/null || { echo "ffmpeg missing → brew install ffmpeg (macOS) or apt install ffmpeg"; exit 1; }
npm install --no-fund --no-audit --silent
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip >/dev/null
.venv/bin/pip install -q numpy scipy faster-whisper
# faster-whisper's audio decoder is not used (we pass samples), so a PyAV mismatch is harmless.
node lf.mjs doctor

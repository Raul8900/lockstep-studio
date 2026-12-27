#!/usr/bin/env bash
# Install everything the pipeline needs. Safe to run repeatedly: each step is skipped
# when it is already satisfied.
#
#   scripts/setup.sh              voice model, Python packages, fonts, tool checks
#   scripts/setup.sh --with-asr   also the speech-recognition models used for QA (~950 MB download)
#   scripts/setup.sh --with-voice     also the acted voice: Qwen3-TTS and its word aligner (~15 GB on disk)
#   scripts/setup.sh --with-blender   also Blender's renderer for path-traced shots (~400 MB download, 1 GB on disk)
#   scripts/setup.sh --full           all of the above: what a new video should be made with
#   scripts/setup.sh --check      report what is present, change nothing
#
# Needs network access to PyPI and to GitHub release downloads (github.com).
# Models go to $LOCKSTEP_MODELS (default: <repo>/models, which is git-ignored).
set -u
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS="${LOCKSTEP_MODELS:-$REPO/models}"
CHECK=0; WITH_ASR=0; WITH_BLENDER=0; WITH_VOICE=0
for a in "$@"; do
  case "$a" in
    --check) CHECK=1 ;;
    --with-asr) WITH_ASR=1 ;;
    --with-blender) WITH_BLENDER=1 ;;
    --with-voice) WITH_VOICE=1 ;;
    --full) WITH_ASR=1; WITH_BLENDER=1; WITH_VOICE=1 ;;
    *) echo "unknown option: $a"; exit 2 ;;
  esac
done
FAIL=0
ok()   { printf '  ok       %s\n' "$1"; }
miss() { printf '  MISSING  %s\n' "$1"; FAIL=1; }
note() { printf '  --       %s\n' "$1"; }
have_py() { python3 -c "import $1" >/dev/null 2>&1; }
fetch() { # url dest
  [ -s "$2" ] && return 0
  mkdir -p "$(dirname "$2")"
  curl -sS -L --fail --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"
}

echo "== tools"
for t in python3 node ffmpeg ffprobe curl; do
  if command -v "$t" >/dev/null 2>&1; then ok "$t"; else miss "$t (install it with your system package manager)"; fi
done
if command -v g++ >/dev/null 2>&1 || command -v clang++ >/dev/null 2>&1; then ok "c++ compiler (engine/light: auroras, suns, planets)"
else note "no c++ compiler: shots painted by engine/light cannot be drawn (apt install g++, or xcode-select --install)"; fi
if node -e "try{require('playwright')}catch(e){require((process.env.NODE_PATH||'/opt/node22/lib/node_modules')+'/playwright')}" >/dev/null 2>&1; then
  ok "playwright (node module)"
else
  miss "playwright  ->  npm install -g playwright && npx playwright install chromium"
fi

echo "== python packages"
if [ "$CHECK" = 0 ]; then
  have_py numpy && have_py scipy && have_py soundfile && have_py PIL && have_py onnx && have_py onnxruntime && have_py kokoro_onnx \
    || pip install --quiet numpy scipy soundfile pillow onnx onnxruntime kokoro-onnx 2>&1 | grep -v "WARNING: Running pip as" || true
  # misaki (pronunciation front-end): its [en] extra pulls packages that do not build everywhere,
  # so install the pieces it actually uses, binary wheels only
  have_py spacy && have_py regex && have_py addict \
    || pip install --quiet --only-binary=:all: spacy regex addict 2>&1 | grep -v "WARNING: Running pip as" || true
  have_py misaki && have_py num2words \
    || pip install --quiet --no-deps misaki num2words 2>&1 | grep -v "WARNING: Running pip as" || true
  have_py en_core_web_sm \
    || pip install --quiet --no-deps "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl" 2>&1 | grep -v "WARNING: Running pip as" || true
  if [ "$WITH_ASR" = 1 ]; then have_py sherpa_onnx || pip install --quiet sherpa-onnx 2>&1 | grep -v "WARNING: Running pip as" || true; fi
fi
for m in numpy scipy skimage soundfile PIL onnx onnxruntime kokoro_onnx espeakng_loader phonemizer spacy regex misaki num2words en_core_web_sm; do
  if have_py "$m"; then ok "$m"; else miss "python module $m"; fi
done

echo "== music: the composed score (engine/audio/score.py)"
if [ "$CHECK" = 0 ]; then
  have_py mido && have_py pedalboard \
    || pip install --quiet mido pedalboard 2>&1 | grep -v "WARNING: Running pip as" || true
  # GeneralUser GS v2.0.3 by S. Christian Collins: free for any music, commercial included, no credit needed
  fetch "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/GeneralUser-GS.sf2" "$MODELS/soundfonts/GeneralUser-GS.sf2"
fi
if command -v fluidsynth >/dev/null 2>&1; then ok "fluidsynth"; else miss "fluidsynth (apt install fluidsynth) — without it the older synthesised score is used"; fi
for m in mido pedalboard; do if have_py "$m"; then ok "$m"; else miss "python module $m"; fi; done
if [ -s "$MODELS/soundfonts/GeneralUser-GS.sf2" ]; then ok "GeneralUser GS SoundFont"; else miss "models/soundfonts/GeneralUser-GS.sf2"; fi
if ls /usr/lib/vst3/DragonflyHallReverb.vst3 >/dev/null 2>&1; then ok "Dragonfly Hall reverb"
else note "Dragonfly Hall reverb not found (apt install dragonfly-reverb-vst3); the score uses pedalboard's reverb"; fi

echo "== voice model ($MODELS)"
if [ "$CHECK" = 0 ] && [ ! -s "$MODELS/kokoro-v1.0-dur.onnx" ]; then
  fetch "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx" "$MODELS/kokoro-v1.0.onnx" \
    && python3 "$REPO/engine/tts/patch_model.py" "$MODELS/kokoro-v1.0.onnx" "$MODELS/kokoro-v1.0-dur.onnx" >/dev/null \
    && rm -f "$MODELS/kokoro-v1.0.onnx"          # only the patched copy is used
fi
[ "$CHECK" = 0 ] && fetch "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin" "$MODELS/voices-v1.0.bin"
if [ -s "$MODELS/kokoro-v1.0-dur.onnx" ]; then ok "kokoro-v1.0-dur.onnx (patched to report phoneme durations)"; else miss "kokoro-v1.0-dur.onnx"; fi
if [ -s "$MODELS/voices-v1.0.bin" ]; then ok "voices-v1.0.bin"; else miss "voices-v1.0.bin"; fi

echo "== acted voice (engine/tts/actor.py): Qwen3-TTS, directed, several takes a line"
V="$MODELS/voice"; export HF_HOME="${HF_HOME:-$MODELS/hf}"
if [ "$CHECK" = 0 ] && [ "$WITH_VOICE" = 1 ]; then
  command -v uv >/dev/null 2>&1 || pip install --quiet uv 2>&1 | grep -v "WARNING: Running pip as" || true
  if ! "$V/bin/python" -c "import qwen_tts, sherpa_onnx, pedalboard, num2words, parselmouth" >/dev/null 2>&1; then
    # the CPU build of PyTorch unless there is an NVIDIA GPU
    IDX=(); command -v nvidia-smi >/dev/null 2>&1 || IDX=(--extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match)
    [ "$(uname -s)" = Darwin ] && IDX=()
    uv venv --quiet --clear --python 3.12 "$V" && uv pip install --quiet --python "$V/bin/python" "${IDX[@]}" qwen-tts sherpa-onnx pedalboard num2words soundfile praat-parselmouth
  fi
  "$V/bin/python" -c "
from huggingface_hub import snapshot_download as s
s('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice'); s('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'); s('Qwen/Qwen3-TTS-12Hz-1.7B-Base', max_workers=2); s('facebook/wav2vec2-base-960h', ignore_patterns=['*.h5', '*.msgpack', 'pytorch_model.bin'])" >/dev/null 2>&1 || miss "voice model download (huggingface.co)"
fi
if "$V/bin/python" -c "import importlib.util as u, sys; sys.exit(any(u.find_spec(m) is None for m in ('qwen_tts', 'sherpa_onnx', 'pedalboard')))" >/dev/null 2>&1 && ls -d "$HF_HOME"/hub/models--Qwen--Qwen3-TTS-12Hz-1.7B-Base/snapshots/*/ >/dev/null 2>&1; then ok "Qwen3-TTS (a designed narrator, ryan, aiden) and wav2vec2 aligner"
else note "not installed — only the quick Kokoro voices (scripts/setup.sh --with-voice)"; fi

echo "== speech-recognition models (optional QA)"
W="$MODELS/asr/sherpa-onnx-whisper-small.en"; Z="$MODELS/asr/sherpa-onnx-zipformer-en-2023-06-26"
if [ "$CHECK" = 0 ] && [ "$WITH_ASR" = 1 ]; then
  mkdir -p "$MODELS/asr"
  if [ ! -d "$W" ]; then
    fetch "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.en.tar.bz2" "$MODELS/asr/w.tar.bz2" \
      && tar xjf "$MODELS/asr/w.tar.bz2" -C "$MODELS/asr" && rm -f "$MODELS/asr/w.tar.bz2" "$W"/small.en-encoder.onnx "$W"/small.en-decoder.onnx
  fi
  if [ ! -d "$Z" ]; then
    fetch "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-zipformer-en-2023-06-26.tar.bz2" "$MODELS/asr/z.tar.bz2" \
      && tar xjf "$MODELS/asr/z.tar.bz2" -C "$MODELS/asr" && rm -f "$MODELS/asr/z.tar.bz2" "$Z"/*-avg-1.onnx
  fi
fi
if [ -d "$W" ] && [ -d "$Z" ] && have_py sherpa_onnx; then ok "whisper small.en + zipformer (lockstep check-voice, validate)"
else note "not installed — voice and final-mix transcription checks will be skipped (scripts/setup.sh --with-asr)"; fi

echo "== path tracing: Blender's renderer (lockstep cg; engine/blender/)"
# Blender as a Python module, in its own environment: it needs its own Python version (3.13 for 5.3)
B="$MODELS/blender"; BPY=5.3.1
if [ "$CHECK" = 0 ] && [ "$WITH_BLENDER" = 1 ] && ! "$B/bin/python" -c "import bpy, PIL" >/dev/null 2>&1; then
  command -v uv >/dev/null 2>&1 || pip install --quiet uv 2>&1 | grep -v "WARNING: Running pip as" || true
  uv venv --quiet --clear --python 3.13 "$B" && uv pip install --quiet --python "$B/bin/python" "bpy==$BPY" pillow
fi
if "${LOCKSTEP_BLENDER:-$B/bin/python}" -c "import bpy, PIL" >/dev/null 2>&1; then ok "Blender $BPY (bpy)"
else note "not installed — path-traced shots (cg/*.py) cannot be rendered (scripts/setup.sh --with-blender)"; fi

echo "== fonts"
FONTDIR="${XDG_DATA_HOME:-$HOME/.local/share}/fonts/lockstep"
has_font() { python3 "$REPO/engine/installed_fonts.py" 2>/dev/null | grep -i "$1" >/dev/null; }   # fc-list, or the Windows font folders
if [ "$CHECK" = 0 ] && command -v fc-list >/dev/null 2>&1; then
  if ! has_font "Inter Display"; then
    T="$(mktemp -d)"; mkdir -p "$FONTDIR"
    fetch "https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip" "$T/inter.zip" \
      && python3 -c "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); [open(sys.argv[2]+'/'+n.split('/')[-1],'wb').write(z.read(n)) for n in z.namelist() if n.startswith('extras/otf/') and n.endswith('.otf')]" "$T/inter.zip" "$FONTDIR"
    rm -rf "$T"; fc-cache -f >/dev/null 2>&1
  fi
  if ! has_font "JetBrains Mono"; then
    T="$(mktemp -d)"; mkdir -p "$FONTDIR"
    fetch "https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip" "$T/jbm.zip" \
      && python3 -c "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); [open(sys.argv[2]+'/'+n.split('/')[-1],'wb').write(z.read(n)) for n in z.namelist() if n.startswith('fonts/ttf/') and n.endswith('.ttf')]" "$T/jbm.zip" "$FONTDIR"
    rm -rf "$T"; fc-cache -f >/dev/null 2>&1
  fi
fi
for f in "Inter Display" "Inter" "JetBrains Mono"; do
  if has_font "$f"; then ok "$f"; else miss "font: $f (text would fall back to DejaVu and layouts would shift)"; fi
done

echo
if [ "$FAIL" = 0 ]; then echo "ready."; else echo "some requirements are missing (see MISSING above)."; fi
exit "$FAIL"

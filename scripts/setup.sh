#!/usr/bin/env bash
# Install everything the pipeline needs. Safe to run repeatedly: each step is skipped
# when it is already satisfied.
#
#   scripts/setup.sh              voice model, Python packages, fonts, tool checks
#   scripts/setup.sh --with-asr   also the speech-recognition models used for QA (~950 MB download)
#   scripts/setup.sh --check      report what is present, change nothing
#
# Needs network access to PyPI and to GitHub release downloads (github.com).
# Models go to $LOCKSTEP_MODELS (default: <repo>/models, which is git-ignored).
set -u
export PYTHONUTF8=1 PYTHONIOENCODING=utf-8
if [ -n "${LOCKSTEP_PYTHON:-}" ]; then
  python3() { "$LOCKSTEP_PYTHON" "$@"; }
elif [[ "$OSTYPE" == msys* ]] && command -v python >/dev/null; then
  python3() { python "$@"; }
fi
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS="${LOCKSTEP_MODELS:-$REPO/models}"
CHECK=0; WITH_ASR=0
for a in "$@"; do
  case "$a" in
    --check) CHECK=1 ;;
    --with-asr) WITH_ASR=1 ;;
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
if (cd "$REPO" && node -e "try{require('playwright')}catch(e){require((process.env.NODE_PATH||'/opt/node22/lib/node_modules')+'/playwright')}" >/dev/null 2>&1); then
  ok "playwright (node module)"
else
  miss "playwright  ->  npm install --no-save playwright && npx playwright install chromium"
fi

echo "== python packages"
if [ "$CHECK" = 0 ]; then
  have_py numpy && have_py scipy && have_py soundfile && have_py PIL && have_py onnx && have_py onnxruntime && have_py kokoro_onnx \
    || python3 -m pip install --quiet numpy scipy soundfile pillow onnx onnxruntime kokoro-onnx 2>&1 | grep -v "WARNING: Running pip as" || true
  # the person builder fuses stylised hair and beards into one sculpted mass (marching cubes)
  have_py skimage || python3 -m pip install --quiet scikit-image 2>&1 | grep -v "WARNING: Running pip as" || true
  # misaki (pronunciation front-end): its [en] extra pulls packages that do not build everywhere,
  # so install the pieces it actually uses, binary wheels only
  have_py spacy && have_py regex && have_py addict \
    || python3 -m pip install --quiet --only-binary=:all: spacy regex addict 2>&1 | grep -v "WARNING: Running pip as" || true
  have_py misaki && have_py num2words \
    || python3 -m pip install --quiet --no-deps misaki num2words 2>&1 | grep -v "WARNING: Running pip as" || true
  have_py en_core_web_sm \
    || python3 -m pip install --quiet --no-deps "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl" 2>&1 | grep -v "WARNING: Running pip as" || true
  if [ "$WITH_ASR" = 1 ]; then have_py sherpa_onnx || python3 -m pip install --quiet sherpa-onnx 2>&1 | grep -v "WARNING: Running pip as" || true; fi
fi
for m in numpy scipy skimage soundfile PIL onnx onnxruntime kokoro_onnx espeakng_loader phonemizer spacy regex addict misaki num2words en_core_web_sm; do
  if have_py "$m"; then ok "$m"; else miss "python module $m"; fi
done

echo "== music: the composed score (engine/audio/score.py)"
if [ "$CHECK" = 0 ]; then
  have_py mido && have_py pedalboard \
    || python3 -m pip install --quiet mido pedalboard 2>&1 | grep -v "WARNING: Running pip as" || true
  # GeneralUser GS v2.0.3 by S. Christian Collins: free for any music, commercial included, no credit needed
  fetch "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/GeneralUser-GS.sf2" "$MODELS/soundfonts/GeneralUser-GS.sf2"
fi
if (cd "$REPO" && python3 -c 'from engine.audio.score import find_fluidsynth; import sys; sys.exit(not find_fluidsynth())') 2>/dev/null; then
  ok "fluidsynth"
else
  note "FluidSynth CLI unavailable. The default score will use the synth fallback."
fi
for m in mido pedalboard; do if have_py "$m"; then ok "$m"; else note "optional score module $m missing"; fi; done
if [ -s "${LOCKSTEP_SOUNDFONT:-$MODELS/soundfonts/GeneralUser-GS.sf2}" ]; then ok "score SoundFont"; else note "optional score SoundFont absent"; fi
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
if [ -s "$W/small.en-encoder.int8.onnx" ] && [ -s "$W/small.en-decoder.int8.onnx" ] \
    && [ -s "$Z/encoder-epoch-99-avg-1.int8.onnx" ] && [ -s "$Z/decoder-epoch-99-avg-1.int8.onnx" ] \
    && [ -s "$Z/joiner-epoch-99-avg-1.int8.onnx" ] && have_py sherpa_onnx; then ok "whisper small.en + zipformer (lockstep check-voice, validate)"
else note "not installed — voice and final-mix transcription checks will be skipped (scripts/setup.sh --with-asr)"; fi

echo "== fonts"
for f in poppins dm-sans ibm-plex-mono; do
  if [ -d "$REPO/assets/fonts/$f" ]; then ok "$f (bundled)"; else miss "$f (restore assets/fonts/)"; fi
done

echo
if [ "$FAIL" = 0 ]; then echo "ready."; else echo "some requirements are missing (see MISSING above)."; fi
exit "$FAIL"

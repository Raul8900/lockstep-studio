# Music, sound design and mix

`engine/audio/make_audio.py` mixes three things: the narration, the music (composed for the video
by default), and the sound cues your scenes emit with `sfx()` (always synthesised). `bin/lockstep audio <slug>` builds it (the build does
this for you) and prints the voice-to-bed ratio.

## The composed score (the default)

Without a `track`, `engine/audio/score.py` writes music for this video and plays it through real
instrument samples (FluidSynth with the GeneralUser GS bank: strings, piano, harp, brass, choir,
mallets, synths, drum kits), mixed with EQ, compression and a hall reverb (Dragonfly). It decides:

- **for the whole video:** the palette (which instruments), the key and mode, and the tempo, from
  the chapters' moods, seeded by the video's name so two videos with the same moods still differ;
- **for each chapter:** the chord progression, bass figure, arpeggio, drum pattern, register and
  energy, from its `mood`;
- **timing:** every scene gets a whole number of beats (the tempo flexes a few percent per scene),
  so each change lands on its cut, on a downbeat; into a chapter with more energy, a roll on the
  last beat and a cymbal on the cut; the last chapter settles on its home chord just after the last
  word and rings out;
- **around the voice:** a short motif (one per video) plays on the keys at phrase starts, only in
  the narrator's pauses; the sparkle layer thins out under speech; the music leaves a 2.5 kHz
  pocket for the voice, and the mix ducks it under speech as before.

`lockstep score <slug>` prints the plan (after `meta`); the audio build saves it to
`data/music_plan.json`. You cannot listen: read the plan as an arc.

```json
"music": { "palette": "wonder", "key": "auto", "bpm": "auto", "seed": 0, "rel_db": -10 }
```

| Setting | Values | Effect |
|---|---|---|
| `palette` | auto, `cinematic`, `wonder`, `tech`, `playful`, `dark`, `epic` | the instruments (below); auto picks from the moods |
| `key` | auto, `"E minor"`, `"Bb major"`, `"D dorian"` … | the home key; auto picks major or minor from the moods |
| `bpm` | auto, 60–160 | base tempo; auto comes from the palette and the average energy |
| `seed` | integer (0) | another seed gives another key, motif and voicing details with the same plan |
| `rel_db` | dB (−10) | the score's level against the voice before ducking |
| `engine` | `score` (default), `synth` | `synth` is the older oscillator score below |

| Palette | Instruments | Suits |
|---|---|---|
| `cinematic` | strings + choir, double bass, harp, piano, horns, celesta, orchestral kit, timpani | history, engineering, big machines |
| `wonder` | slow strings + warm pad, harp, piano, flute, glockenspiel, brushes | space, nature, "how it works" with awe |
| `tech` | polysynth + synth strings, synth bass, FM e-piano arps, saw lead, 808/909 kit | computers, electronics, networks |
| `playful` | strings, pizzicato, marimba, clarinet, glockenspiel, light kit | everyday things, food, surprising facts |
| `dark` | slow strings + choir, double bass, low piano, cello, bowed glass, taiko | disasters, dangers, mysteries |
| `epic` | strings + brass, synth-string ostinato, horns, orchestral kit, taiko | records, races, triumphs |

### A mood per chapter

```json
"chapters": [
  { "id": "hook",   "name": "THE MYTH",   "mood": "drone" },
  { "id": "idea",   "name": "THE IDEA",   "mood": "wonder" }
]
```

| Mood | Energy | Character | Use for |
|---|---|---|---|
| `drone` | 0.15 | held chords, no pulse | the hook, a cold open |
| `calm` | 0.25 | slow chords, soft arpeggio | a quiet explanation |
| `mystery` | 0.3 | broken chords, sparse sparkle | a question, the unknown |
| `wonder` | 0.35 | lifting (lydian in major), harp and bells | a beautiful idea, scale, nature |
| `light` | 0.4 | gentle pulse, soft arpeggio | the first explanation |
| `tense` | 0.4 | pedal ostinato with a half-step rub, no kit | limits, failure cases, danger |
| `dark` | 0.45 | slow chords, half-time, low register, taiko | costs, bottlenecks, warnings |
| `playful` | 0.5 | bouncing bass and pizzicato | a twist, a fun fact |
| `groove` | 0.55 | syncopated bass, steady kit | a process, a hand-off |
| `mechanical` | 0.55 | ticking kit, repeating arpeggio | the core mechanism; leaves room for effects |
| `build` | 0.6 | rising chords, swell, snare builds into the cut | zooming in, the run-up to a reveal |
| `bright` | 0.7 | major, busiest arpeggio | applications, pay-off moments |
| `drive` | 0.75 | four on the floor, pulsing bass | putting the pieces together |
| `finale` | 0.8 | full; settles on the home chord after the last word | the last chapter |
| `triumph` | 0.85 | full, horns, timpani hits | a record, a win, the big number |

Shape an arc: start quiet, add energy through the middle, drop for the problem or limit, finish
full. Two neighbouring chapters should not share a mood. If `mood` is omitted the engine uses
`drone` first, `finale` last and a default cycle between.

A mood can be written out to give a chapter its own colour:

```json
{ "id": "reveal", "mood": { "like": "bright", "prog": ["bVI", "bVII", "I"], "energy": 0.8, "drums": "drive", "lead": 0.6 } }
```

- `prog`: roman numerals relative to the key (`i`, `bVI`, `IV`, `V7`, `ii°`, `Imaj7`, `IVadd9`,
  `Vsus4`), or chord names (`Dm`, `Bb`, `F#m7`). One chord per bar (`bpc`: bars per chord).
- Layer levels 0–1: `pad`, `bass`, `arp`, `keys` (the motif), `lead`, `high` (sparkle).
- `drums`: `none`, `soft`, `brushy`, `groove`, `drive`, `half`, `tick`, `build`.
  `bass_pat`: `hold`, `root5`, `pulse8`, `syncop`, `bounce`, `ostinato`.
  `arp_pat`: `up`, `updown`, `broken`, `bounce`, `repeat`, `pedal`, `low`; `arp_rate` notes a beat.
- `key` (`"A major"`) or `lift` (semitones, e.g. 2 for a key change into the last chapter), and
  `palette` to change instruments for one chapter.

Requires `fluidsynth`, `mido`, `pedalboard` and the SoundFont in `models/soundfonts/`
(`lockstep setup` installs them; `lockstep doctor` checks). Without them the build says so and
uses the synthesised score. Licences: GeneralUser GS allows any music made with it, commercial
included, with no credit; FluidSynth (LGPL), pedalboard and Dragonfly (GPL) are tools and put no
terms on the music. Nothing to add to `docs/credits.md`.

## A licensed track (when asked for one)

```bash
bin/lockstep find <slug> music "suspenseful building tension"   # Incompetech: feel, instruments, tempo, length
bin/lockstep take <slug> last 2 --as impending-boom
```

```json
"music": { "track": "impending-boom", "start": 0, "rel_db": -9 }
```

- Choose by feel and shape: a quiet opening under the hook, tension that sustains under the
  mechanism, and enough length (longer than the video; a shorter one loops with a crossfade).
  You cannot listen to it: read the description on the sheet, and look at its loudness over time
  (`ffmpeg -i media/x.mp3 -af astats` or a short numpy RMS) to find a `start` that skips silence.
- `start`: seconds into the track. `rel_db` (−9): the track's level against the voice before
  ducking; `"mix": { "duck_music_db": -7.5 }` how far it dips under speech.
- The credit line (Kevin MacLeod, CC BY 4.0) goes into `docs/credits.md` with the other media.

## The synthesised score (`"engine": "synth"`, and the fallback)

The older score, built from oscillators: always in the D-minor family (moved by `transpose`), the
same arrangement for every video. Use it only if the composed score cannot run.

```json
"music": { "engine": "synth", "bpm": 112, "transpose": -2, "kit": "pluck" }
```

`bpm` 70–150; `transpose` in semitones; `kit`: `synth`, `soft`, `pluck`, `deep`, `pulse`. It plays
the moods `drone`, `light`, `groove`, `build`, `mechanical`, `drive`, `dark`, `bright`, `tense`,
`finale` (the newer moods map to their nearest: `wonder` and `playful` → `light`, `calm` →
`drone`, `mystery` → `tense`, `triumph` → `finale`). Custom moods take `ch` (chords `Dm`, `Dm9`,
`Bb`, `F`, `C`, `Gm`, `A`, `Asus`, `D`) and the layers `pad`, `bass`, `arp`, `kick`, `hat`, `cut`.
The composed score reads the old `kit` as a palette (`soft` → wonder, `pluck` → playful, `deep` →
dark, `synth` and `pulse` → tech).

## Sound cues

```js
sfx(time, type, gain = 1, { pitch, dur })
```

Call it in the scene's setup code (not inside the draw function), with the same cue expression
that drives the picture. `gain` scales the type's preset level; 0.4–1.0 is the useful range.

| Type | Sounds like | Use for | Options |
|---|---|---|---|
| `tick` | tiny high click | each item of a series, a counter step | `pitch` |
| `blip` | two-note UI beep | a label or value appearing | `pitch` |
| `pop` | short downward pop | an object appearing | `pitch` |
| `thump` | soft low hit | a pulse, a beat of a repeating action | |
| `impact` | deep hit with a tail | the big moment of a chapter; a key number landing | |
| `stamp` | dry low knock | something placed, copied, stamped out | |
| `whoosh` | filtered noise sweep, pans | a fast move, a scene dive | |
| `riser` | rising noise and tone | the half-second before a reveal | `dur` |
| `count` | accelerating ticks | a number counting up | `dur` |
| `data` | scattered high blips | data moving, transfer in progress | `dur` |
| `slide` | soft noise glide | something sliding in or along | `dur` |
| `zip` | fast upward sweep | a send, a launch | |
| `chime` | bell-like | success, a resolved idea, the end card | `pitch` |
| `flip` | swish with a click | a swap, a state flip | |
| `rip` | tearing noise | splitting, cutting apart | |
| `deny` | low buzz | wrong, blocked, crossed out | |
| `lock` | bright click | snapping into place, synchronising | `pitch` |
| `slice` | thin high cut | dividing into parts | |
| `fire` | zap | one execution, a trigger | `pitch` |
| `call` | short tone | a command given, a call-out | `pitch` |
| `splash` | soft wide burst | spreading, filling | |
| `stall` | falling tone | slowing, waiting, failing | |
| `boot` | low power-up | the very first frame | |
| `swell` | warm chord swell | a wide reveal, a held moment | `dur` |

An unknown type stops the audio build with its name and time.

### Sounds of real things

The types above are designed sounds. When the picture shows a real object doing something, use what
it would really make: these are built from physics (`engine/audio/foley.py`: struck things ring in
the modes of their shape and material, scrapes are thousands of small contacts), vary a little from
one to the next, and are the same on every build. They take `of` (the material: `steel brass iron
glass ceramic stone wood plastic paper`), `pitch` (smaller = higher), and `x` (where it is on screen,
0–1: it is heard from there).

| Type | Sounds like | Use for |
|---|---|---|
| `click` | a small part seats | a pin, a switch, a clasp; a rising row of them is a count |
| `clack` | a harder, larger contact | a part hitting its stop |
| `clunk` | a heavy bolt goes home | a door, a latch, a gear engaging |
| `jam` | tries to move and is stopped | blocked, stuck |
| `tap`, `ting` | one touch; a thin thing left ringing | a marker landing; glass, a blade, a coin |
| `scrape` | one thing drawn along another (`dur`) | a key going in, a blade, a bolt |
| `spring`, `sheet` | a coil let go; paper over paper | |
| `air`, `rush` | the camera moves; a fast fly-through (`dur`) | felt more than heard: 0.4–0.7 |
| `suck` → `boom` | the breath before a hit, then the hit | the one or two biggest moments of the video |
| `drop`, `beat` | the floor falls away; a heartbeat | dread |
| `crackle`, `sizzle` | a wood fire; fat in a hot pan (`dur`) | the room tone of a place with a fire in it |
| `arc`, `hum` | a spark jumping a gap (`dur` 0.2–0.6); a wire or machine under load (`dur`) | electricity |
| `rumble` | something enormous moving (`dur`) | the ground, a storm, a planet's field |

### Silence

`hush(t0, t1)` in a scene's setup code takes the music out from `t0` and brings it back at `t1`. The
strongest thing a score can do is stop: use it once, before the reveal, with nothing but the real
sound of the object in the gap. The score also gives way by itself for a moment under every heavy hit.

### Using them well

- Every visible event gets a sound; no sound without a visible cause.
- A big moment is layered: `riser` into it, `impact` on it, `chime` or `lock` just after.
- A repeating visual gets a repeating cue (`for (…) sfx(c.x + k * period, 'thump', 0.7 - k * 0.05)`),
  slightly quieter each time.
- Rising `pitch` across a series (`{ pitch: 1 + i * 0.06 }`) reads as progress.
- **Protect short words.** A loud percussive cue exactly on the first consonant of a one- or
  two-word sentence can mask it. Place the cue 50–80 ms before the word and keep its gain at
  0.5–0.6, or let the cue land in the pause.
- **Texture before beeps.** For a physical object, foley first; add a designed sound only where the
  picture has a graphic (a number, a label).
- The reference video uses 235 cues in 162 s — roughly three every two seconds. Fewer than one
  per second usually means there are visual events without sound.

## Mix

Voice: light compression and a presence lift. Music and effects are ducked while the voice is
speaking and come up in the pauses. The master is normalised to −14 LUFS with a look-ahead
limiter (true peak about −1.5 dBFS).

`bin/lockstep audio` prints `speech_to_bed_ratio_db` — how far the voice sits above music plus
effects while speaking. **15–17 dB** is the target: below about 13 the voice fights the bed on a
phone speaker; above about 19 the music disappears. Adjust in `video.json` if needed:

```json
"mix": { "music_db": -4.0, "sfx_db": -0.5, "duck_music_db": -8.5, "duck_sfx_db": -3.5 }
```

(Those are the defaults: bus levels, and how far each bus drops under speech.)

After changing cues, moods or mix levels, picture frames are unaffected:

```bash
bin/lockstep meta <slug> && bin/lockstep audio <slug> && bin/lockstep assemble <slug> --remux && bin/lockstep validate <slug>
```

## Checking by ear, without ears

You cannot listen, so rely on the measurements:

- `check-voice` on the clean narration, and "voice intelligible in the mix" in the verdict (the
  same recogniser on the finished mix). A word that is right in the clean voice but wrong in the
  mix is being masked: move or soften the cue on it, or choose a sparser mood for that chapter.
- Loudness, true peak and sync are measured on the final file by `validate`.
- `data/music_plan.json` records what the score chose; quote the palette, key and arc in the report.
- Say in the report that the mix was verified by measurement and speech recognition, not by listening.

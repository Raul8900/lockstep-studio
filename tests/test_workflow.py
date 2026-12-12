"""Offline regression tests. Run from the repository with unittest discovery."""
import copy
import json
import os
from pathlib import Path
import numpy as np
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / "engine"
sys.path.insert(0, str(ENGINE))
from audio.mix_tools import apply_music_levels, loop_track, recorded_cue, sample_spec
from assemble import audio_span, check_remux
from caption_numbers import format_words, number_map
from check_brief import parse_plan, problems, sections
from common import load_script, measured_inputs, require_current, voice_signature
from pacing import scene_starts, table
from review import frames_for, motion_rows, quiet
from shots import frame, matching, name, read_shot, samples
import argparse
from tts.speech_text import compare_words


def command(name, *args, success=True):
    p = subprocess.run([sys.executable, str(ENGINE/name), *map(str, args)],
                       capture_output=True, cwd=ROOT, encoding="utf-8",
                       env={**os.environ, "PYTHONUTF8": "1"}, timeout=30)
    if (p.returncode == 0) != success:
        raise AssertionError(p.stdout + p.stderr)
    return p.stdout + p.stderr


def save(path, data):
    path.write_text(json.dumps(data), encoding="utf-8")


def word(w, start, duration, take=0):
    return dict(w=w, t0=start, t1=start+duration, take=take, beat="reveal")


class ProjectTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="lockstep test ")
        self.addCleanup(temp.cleanup)
        self.dest = Path(temp.name)
        self.root = self.dest / "clean-cut"
        self.title = 'Crème, "brass" & rain'
        command("new_video.py", "clean-cut", self.title, "--into", self.dest)
        self.cfg = json.loads((self.root/"video.json").read_text(encoding="utf-8"))
        self.brief = self.root/"docs/creative_brief.md"
        self.script = self.root/"script.py"

    def test_local_illustration_palette(self):
        save(self.root/"style.json", {"name":"coast", "inks":{"wetSand":"#D58A50"}})
        self.assertIn("STYLE.inks", command("style_check.py", self.root))
        for bad in [["red"], {"5bad":"#abcdef"}, {"noColor":42}, {"plank":"#FFFFFZ"}]:
            save(self.root/"style.json", {"name":"coast","inks":bad})
            self.assertIn("FAIL", command("style_check.py", self.root, success=False))

    def test_clean_start_and_no_overwrite(self):
        self.assertEqual(self.cfg["title"], self.title)
        self.assertEqual(self.cfg["lead"], .12)
        self.assertEqual(json.loads((self.root/"media/credits.json").read_bytes()), {})
        self.assertEqual(load_script(self.root).BEATS, [])
        self.assertFalse(list((self.root/"scenes").glob("*.js")))
        self.assertFalse((self.root/"caption_phrases.json").exists())
        self.assertTrue(list(problems(self.root)))
        self.assertIn("already exists", command("new_video.py", "clean-cut", "--into", self.dest, success=False))
        command("new_video.py", "../unsafe", "--into", self.dest, success=False)

    def complete(self):
        self.brief.write_text("""## Promise
A viewer can name the missing part.
## Opening
Rain inside a watch.
## Shot plan
- reveal | a gear stops | motion cannot cross a gap
- close | bridge the gap | the hands catch up
## Payoff
We hear the watch before we see a hand move.
## Look and sound
Brass, macro lenses, one ticking escapement.
## Test
Look for a gap before contact.
""", encoding="utf-8")
        (self.root/"docs/sources.md").write_text("Original imaginary mechanism.", encoding="utf-8")
        save(self.root/"style.json", {"name": "brass"})
        self.script.write_text('SPEED = 1.02\nBEATS = '+repr([
            dict(id="reveal", title="Wet", takes=[("Go.", .3)]),
            dict(id="close", title="Tick", takes=[("Again.", .2)])]), encoding="utf-8")

    def test_brief_tracks_real_decisions(self):
        self.complete()
        self.assertEqual(list(problems(self.root)), [])
        text = self.brief.read_text(encoding="utf-8")
        self.brief.write_text(text.replace("- close |", "- reveal |"), encoding="utf-8")
        self.assertIn("in order", " ".join(problems(self.root)))
        self.brief.write_text(text, encoding="utf-8")
        save(self.root/"video.json", {**self.cfg, "chapters":[{"id":"unused", "lead":"soon"}]})
        self.assertIn("finite seconds", " ".join(problems(self.root)))
        self.assertIn("unique beats", " ".join(problems(self.root)))
        save(self.root/"style.json", {"name":"chalk"})
        self.assertIn("chalk", " ".join(problems(self.root)))
        (self.root/"docs/sources.md").write_text("# Notes\n<!-- evidence -->", encoding="utf-8")
        self.assertIn("sources.md", " ".join(problems(self.root)))

    def test_filler_is_not_a_plan(self):
        self.complete()
        self.brief.write_text("\n".join("## "+name+"\n"+("brass. "*85)
                              for name in sections(self.brief.read_text(encoding="utf-8"))), encoding="utf-8")
        self.assertIn("same text", next(problems(self.root)))
        with self.assertRaises(ValueError):
            parse_plan("- reveal | only two fields")

    def test_example_is_still_playable(self):
        command("new_video.py", "old-example", "--example", "--into", self.dest)
        project = self.dest/"old-example"
        self.assertTrue(any((project/"scenes").glob("s01*.js")))
        self.assertTrue(json.loads((project/"media/credits.json").read_bytes()))
        self.assertEqual(list(problems(project)), [])

    def test_replaced_media_invalidates_an_old_pass(self):
        film = self.root/"cut.mp4"
        film.write_bytes(b"v1")
        result = {"measured_inputs":measured_inputs(self.root, film)}
        require_current(self.root, result)
        film.write_bytes(b"v2")
        with self.assertRaisesRegex(SystemExit, "stale"):
            require_current(self.root, result)

    def test_same_size_edits_in_one_tick(self):
        self.complete()
        original_time = self.script.stat().st_mtime
        old = voice_signature(load_script(self.root))
        self.script.write_text(self.script.read_text().replace("1.02", "1.04"))
        os.utime(self.script, (original_time, original_time))
        self.assertNotEqual(old, voice_signature(load_script(self.root)))

    def test_phrases_respect_holds_takes_and_end(self):
        (self.root/"data").mkdir()
        spoken = [word("Start",.07,.2),word("up",1.0,.24),word("now.",1.34,.18,1)]
        save(self.root/"data/words.json", spoken)
        save(self.root/"data/takes.json", {"meta":{"duration":1.66}})
        p = self.root/"caption_phrases.json"
        command("make_captions.py", self.root, "--draft")
        self.assertEqual(json.loads(p.read_bytes()), ["Start","up","now."])
        command("make_captions.py", self.root)
        command("make_captions.py", self.root, "--draft", success=False)
        command("make_srt.py", self.root)
        srt = (self.root/"dist/subtitles.srt").read_text(encoding="utf-8")
        self.assertIn("--> 00:00:01,660", srt)
        for bad in (["Start","", "up now."], ["Start"], ["Start down now."], {"Start up now.":1}):
            save(p,bad)
            command("make_captions.py", self.root, success=False)


class TimingTests(unittest.TestCase):
    def test_chapter_music_follows_cuts(self):
        scenes = [dict(id="first",t0=0),dict(id="jack",t0=1),dict(id="return",t0=2)]
        music = np.ones((3000,2))
        apply_music_levels(music,1000,scenes,[dict(id="jack",music_db=-20)])
        np.testing.assert_allclose(music[[0,800,1200,1800,2200,2999],0], [1,1,.1,.1,1,1])
        np.testing.assert_array_equal(music[:,0],music[:,1])
        self.assertTrue(np.max(np.abs(np.diff(music[:,0]))) < .005)
        with self.assertRaises(ValueError):
            apply_music_levels(music,1000,scenes,[dict(id="jack",music_db=float("nan"))])

    def test_voice_inputs(self):
        base = dict(BEATS=[dict(id="a",title="A",takes=[("A {p:0.5} word.",.18)])])
        signature = voice_signature(SimpleNamespace(**base))
        for k, val in dict(SPEED=.99, TAIL=.3, VOICE="am_michael", LEAD_IN=.03, HIGHLIGHT={"a":"k"}).items():
            self.assertNotEqual(signature, voice_signature(SimpleNamespace(**base, **{k:val})))
        for line in ("A {p:0.3} word.", "A {p:0.5} [word](/xyz/)."):
            changed = copy.deepcopy(base)
            changed["BEATS"][0]["takes"] = [(line,.18)]
            self.assertNotEqual(signature, voice_signature(SimpleNamespace(**changed)))

    def test_cut_clock_includes_padding(self):
        beats = [{"id":"a","t0":.29},{"id":"b","t0":1.81},{"id":"c","t0":3.1}]
        cfg = {"lead":.12,"chapters":[{"id":"c","lead":-.1}]}
        self.assertEqual(scene_starts(beats,cfg), [0,1.69,3.2])
        self.assertEqual(scene_starts(beats,{}), [0,1.31,2.6])
        words = [dict(beat=b["id"],t0=b["t0"],t1=b["t0"]+.4) for b in beats]
        self.assertIn("1.69", table(beats,words,4.0,cfg=cfg))
        self.assertEqual(quiet(1.69,3.2,words), .89)

    def test_edit_review_at_real_frame_edges(self):
        for fps in (10,15,30):
            for t in (1,1.01,1.1,1.125,1.96):
                a = frames_for(dict(t0=0,t1=t),[],fps,3*fps)
                b = frames_for(dict(t0=t,t1=3),[],fps,3*fps)
                self.assertEqual(a[-1][0]+1,b[0][0])
                self.assertLess(a[-1][0]/fps,t)
                self.assertGreaterEqual(b[0][0]/fps,t)
                self.assertEqual(b[-1][0],3*fps-1)
        picks = frames_for(dict(t0=.3,t1=1.1),[dict(t=.783,label="hit")],30,60)
        self.assertIn((23,"hit"),picks)
        self.assertEqual(frames_for(dict(t0=.21,t1=.23),[],10,20),[])

    def test_motion_strips_surround_the_cut(self):
        rows = motion_rows([{"id":"a","t0":0},{"id":"b","t0":1.01}],
                           [{"t":1.997, "label":"last"}],30,60)
        self.assertIn((31,"target"),rows[1]["samples"])
        self.assertIn((30,""),rows[1]["samples"])
        self.assertIn((32,""),rows[1]["samples"])
        self.assertIn((59,"target"),rows[-1]["samples"])
        for row in rows:
            indexes = [i for i,_ in row["samples"]]
            self.assertEqual(indexes,sorted(set(indexes)))
            self.assertEqual(len(indexes),5)
            self.assertTrue(all(0 <= i < 60 for i in indexes))

    def test_digit_equivalence_has_limits(self):
        for expected,read in [("in nineteen ninety-nine","In 1999."),
                              ("twenty-nine hundred feet","2,900 feet"),("three point eight","3.8")]:
            left, right = compare_words(expected,read)
            self.assertEqual(left,right)
        left,right = compare_words("nineteen ninety-nine","1998")
        self.assertNotEqual(left,right)
        keys = number_map({"numerals":{"twenty-nine hundred":"2,900","twenty-nine":"29"}})
        self.assertEqual(format_words(["Twenty-nine","hundred","feet?"],keys),["2,900","feet?"])
        for bad in ({"nineteen ninety-nine":"1998"},{"three":"3%"},{"one":"2"},{"six":6}):
            with self.assertRaises(ValueError):
                number_map({"numerals":bad})

    def test_recorded_sound_keeps_credit_timing_and_stereo(self):
        import soundfile as sf
        rate = 48000
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)/"an example"
            media = root/"media"
            media.mkdir(parents=True)
            save(root/"video.json", {"title":"Take"})
            src = Path(temp)/"mic take.wav"
            signal = np.zeros((rate,2))
            signal[7200:16800] = [.25, -.5]
            sf.write(src, signal, rate)
            command("media.py", "add", root, src, "--as", "click", "--kind", "sound",
                    "--licence", "Provided with permission", "--author", "The artist")
            credit = json.loads((media/"credits.json").read_text(encoding="utf-8"))["click"]
            self.assertEqual(credit["id"], src.name)
            self.assertFalse(credit["download"])
            event = dict(name="click", type="sample", t=2., start=.10, dur=.3, gain=.8)
            stereo, gain, space = recorded_cue(root,event,rate,5.)
            self.assertEqual(stereo.shape,(14400,2))
            self.assertEqual((gain, space),(.8,0.))
            self.assertEqual(np.flatnonzero(stereo[:,0])[0],2400)
            np.testing.assert_allclose(stereo[3000], [.25,-.5], atol=.0001)
            right, _, _ = recorded_cue(root,dict(event,pan=1),rate,5.)
            np.testing.assert_allclose(right[3000],[0.,-.5],atol=.0001)
            again, _, _ = recorded_cue(root,event,rate,5.)
            np.testing.assert_array_equal(again,stereo)
            with self.assertRaises(ValueError):
                recorded_cue(root,dict(event,start=5),rate,5.)
            for bad in [dict(name="missing"),dict(start=-1),dict(dur=0),dict(pan=-2),dict(fadeOut=-.5),
                        dict(pitch=2),dict(gain=float("nan"))]:
                with self.assertRaises(ValueError):
                    sample_spec(root,dict(event,**bad))
            command("media.py","credits",root)
            info=(root/"docs/credits.md").read_text(encoding="utf-8")
            self.assertIn("The artist",info)
            self.assertIn("Provided with permission",info)
            self.assertNotIn(str(src.parent),info)
            save(media/"credits.json",{"click":dict(credit,file="../mic take.wav")})
            with self.assertRaises(ValueError):
                sample_spec(root,event)

    def test_short_tracks_can_loop(self):
        for duration in (1, 1.15, 1.5, 1.55, 3, 12):
            signal = np.ones((round(duration*100), 2)) * .22
            y = loop_track(signal, 440, 100)
            self.assertEqual(y.shape, (440, 2))
            np.testing.assert_allclose(y, .22)
        with self.assertRaises(ValueError):
            loop_track(np.zeros((0,2)), 100, 100)

    def test_export_timebase(self):
        self.assertEqual(audio_span(938), "aresample=48000,apad,atrim=end_sample=1500800")
        with self.assertRaises(ValueError):
            audio_span(-1)
        with tempfile.TemporaryDirectory() as folder:
            movie = Path(folder)/"reference.mp4"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=red:s=48x48:r=30",
                            "-frames:v", "7", "-c:v", "libx264", str(movie)], check=True)
            check_remux(movie, 7)
            with self.assertRaises(SystemExit):
                check_remux(movie, 8)

    def test_shot_clock_and_pairing(self):
        shot = dict(first=frame("9.55s"), stop=frame("13.7"), fps=30, clean=True)
        self.assertEqual(shot["first"], 287)
        self.assertEqual(matching(shot, shot), 124)
        self.assertEqual(samples(shot, 124, [frame("10.93"), frame("12.87")]), [41, 99])
        self.assertEqual(samples(shot, 124, []), [0, 31, 62, 92, 123])
        self.assertEqual(samples(shot, 2, None), [0, 1])
        self.assertEqual(matching(dict(shot, fps=10), dict(shot, fps=10)), 42)
        with self.assertRaises(SystemExit):
            samples(shot, 124, [411])
        for changed in [dict(first=1), dict(stop=600), dict(fps=15), dict(clean=False)]:
            with self.assertRaises(SystemExit):
                matching(shot, dict(shot, **changed))

    def test_shot_names_and_stale_comparisons(self):
        self.assertEqual(name("test-2"), "test-2")
        for label in ["/bad", "", "..", "../a", "zzz.mp4", "aa_bb", "con", "LPT1"]:
            with self.assertRaises(argparse.ArgumentTypeError):
                name(label)
        for text in ["NaN", "2ss", "-1", "1:00", "Infinity"]:
            with self.assertRaises(argparse.ArgumentTypeError):
                frame(text)
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder)/"angle.mp4").write_bytes(b"replaced shot")
            save(Path(folder)/"angle.json", {"sha256":"stale"})
            with self.assertRaises(SystemExit):
                read_shot(Path(folder), "angle")

    def test_javascript_drawing_contract(self):
        subprocess.run(["node","tests/renderer.js"],cwd=ROOT,check=True,timeout=30)


if __name__ == "__main__":
    unittest.main()

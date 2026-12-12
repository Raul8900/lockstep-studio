"""Optional end-to-end test of effect timing through the encoded stereo mix.

Run with python tests/roundtrip_audio.py after setup. No microphone or web access.
"""
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import textwrap

import numpy as np
from scipy.signal import butter, correlate, sosfilt
import soundfile as sf

STUDIO = Path(__file__).resolve().parents[1]


def run(dest):
    project = dest / "two-sounds"

    def cmd(*args):
        cli = [str(STUDIO / "lockstep.cmd")] if os.name == "nt" else ["bash", str(STUDIO / "bin/lockstep")]
        subprocess.run([*cli, *map(str, args)], check=True, cwd=STUDIO)

    def write(name, text):
        (project / name).write_text(textwrap.dedent(text).strip()+"\n", encoding="utf-8", newline="\n")

    cmd('new','two-sounds','Which side?', '--into',dest)
    write('script.py','''
    VOICE="af_bella"
    SPEED=1.07
    LEAD_IN=.12
    TAIL=.35
    BEATS=[{"id":"pair","title":"From left to right","takes":[
     ("Listen to the left.",1.05), ("And now, the right.",1.03)]}]
    HIGHLIGHT={}
    ''')
    cfg=json.loads((project/'video.json').read_text())
    cfg["music"]={"engine":"none"}
    write('video.json',json.dumps(cfg))
    write("docs/creative_brief.md","""
    # Which side?
    ## Promise
    Locate each strike before the second arrives.
    ## Opening
    Two stationary pads.
    ## Shot plan
    - pair | The left pad strikes, then the right. | Identify which source made the recorded sound.
    ## Payoff
    The second strike is on the other side.
    ## Look and sound
    Struck ceramic on a black table. Each sound keeps its stereo balance.
    ## Test
    Check the waveform against the recorded positions.
    """)
    write('docs/sources.md','# Construction\n\nTwo decaying noise bursts from a local seeded array. No external recording or factual claim.')
    write('style.json',json.dumps({"name":"Struck ceramic","palette":{"bg":"#0B141B","ink":"#FFF8DA","subject":"#BCD5BF","accent":"#FCD36F"},"captions":{"size":70,"y":1320,"maxW":680}}))
    write("scenes/s01_pair.js","""
    (window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
      const l = at('pair','left',1,'t1') + .29, r = at('pair','right',1,'t1') + .29;
      sfx(l,'sample',.65,{name:'clay',start:.125,dur:.37,pan:-1,fadeIn:0});
      sfx(r,'sample',.65,{name:'clay',start:.725,dur:.37,pan:1,fadeIn:0});
      reviewAt(l,'Left');reviewAt(r,'Right');
      addScene('pair',(g,t)=>{
        for (let j=0;j<2;j++) {
          const offset=t-(j?r:l), strike=offset<0?0:Math.exp(-offset*7);
          g.beginPath();g.arc(330+j*400,770,120+strike*50,0,TAU);
          g.fillStyle=mixHex(COL.subject,COL.accent,strike);g.fill();
        }
      });
    });
    """)
    sr=48000
    source=dest/'ceramic test.wav'
    samples=np.zeros((int(sr*1.2),2))
    noise=np.random.default_rng(8)
    refs=[]
    for n,sec in enumerate([.125,.725]):
        count=round(sr*.33)
        press=round(sr*sec)
        shape=np.exp(-np.arange(count)/sr*12)
        sig=sosfilt(butter(4,[880+120*n,4700+800*n],'bandpass',fs=sr,output='sos'),noise.normal(size=count))*shape
        sig*=.50/np.max(np.abs(sig))
        refs.append(sig)
        samples[press:press+count]=sig[:,None]
    sf.write(source,samples,sr)
    cmd('media',project,'add',source,'--as','clay','--kind','sound','--licence','Provided with permission','--author','Local signal test')
    for phase in ['brief','voice']:cmd(phase,project)
    cmd('captions',project,'--draft')
    cmd('build',project,'--preset','veryfast','--crf','17')
    cmd('lint',project,'--strict')
    tl=json.loads((project/'data/timeline.json').read_text())
    stats=json.loads((project/'data/audio_stats.json').read_text())
    assert stats["recorded_cues"]==2 and stats["recordings"]==["clay"]
    assert '2 from recordings' in (project/'docs/production_report.md').read_text(encoding="utf8")
    assert 'Provided with permission' in (project/'docs/credits.md').read_text(encoding="utf8")
    credit = json.loads((project/"media/credits.json").read_text(encoding="utf8"))["clay"]
    assert credit["id"] == source.name
    assert stats["speech_to_bed_ratio_db"] is None
    assert "No measurable overlap" in (project/"docs/production_report.md").read_text(encoding="utf8")
    movie=project/"dist/two_sounds_vertical.mp4"
    buf=subprocess.check_output(["ffmpeg","-v","error","-i",str(movie),"-vn","-f","f32le","-ac","2","-ar","48000","-"])
    decoded=np.frombuffer(buf,dtype='<f4').reshape(-1,2)
    for j,(ref,evt) in enumerate(zip(refs,tl['sfx'])):
        matches=[correlate(decoded[:,ch],ref,mode='valid',method='fft') for ch in (0,1)]
        lag=int(np.argmax(matches[j]))-round(evt["t"]*sr)
        ratio=matches[j].max()/np.abs(matches[1-j]).max()
        print('channel',j,'event time',evt['t'],'lag',lag,'samples, match ratio',round(ratio,1),flush=True)
        assert abs(lag)<=24 and ratio>3
    print('Recorder test passed',flush=True)


if __name__ == "__main__":
    with TemporaryDirectory(prefix="recording test ") as folder:
        run(Path(folder))

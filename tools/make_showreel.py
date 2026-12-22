"""Builds the showreel "Songs of the Deep" (1:45, 1280x720) from the CC BY whale photos.
Each shot: slow Ken Burns move (zoompan), teal colour grade, cross-dissolves between shots,
lower-third titles, and the "Showreel Score Mix" track with fade in/out.
Usage: python tools/make_showreel.py <whale-photos dir> <site dir> <Inter.otf> <Fraunces.ttf>
"""
import subprocess, sys, os
src, site, inter, serif = sys.argv[1:5]
shots = [  # file, title, zoom direction
 ("21534903.jpg", "Songs of the Deep", "in"),
 ("12814884.jpg", "The largest animal that has ever lived", "out"),
 ("63098761.jpg", "One breath: a spout up to 9 metres", "in"),
 ("21534858.jpg", "Up to 30 metres long", "out"),
 ("9709060.jpg",  "A dive can last 30 minutes", "in"),
 ("67324023.jpg", "Calls at 8-25 Hz, below our hearing", "out"),
 ("63098745.jpg", "5,000 - 15,000 adults remain", "in"),
 ("4327759.jpeg", "Protected since 1966", "out"),
]
D, X, FPS = 14.0, 1.0, 25          # shot length, dissolve, fps -> 8*14 - 7*1 = 105 s
tmp = "/tmp/reel"; os.makedirs(tmp, exist_ok=True)
clips = []
for i, (f, title, mode) in enumerate(shots):
    n = int(D * FPS)
    z = f"min(1.0+0.0009*on,1.15)" if mode == "in" else f"max(1.15-0.0009*on,1.0)"
    txt = title.replace(":", "\\:").replace(",", "\\,")
    big = i == 0
    draw = (f"drawtext=fontfile={serif}:text='{txt}':fontsize=72:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:"
            f"shadowcolor=black@0.5:shadowx=0:shadowy=2:alpha='if(lt(t,1),t,if(gt(t,{D-1.5}),max(0,({D}-t-0.5)),1))'"
            if big else
            f"drawbox=x=60:y=h-130:w=6:h=60:color=0x5EC2B4@1:t=fill:enable='between(t,1,{D-1.5})',"
            f"drawtext=fontfile={inter}:text='{txt}':fontsize=34:fontcolor=white:x=84:y=h-122:"
            f"shadowcolor=black@0.6:shadowx=0:shadowy=2:alpha='if(lt(t,1),0,if(lt(t,1.6),(t-1)/0.6,if(gt(t,{D-1.5}),0,1)))'")
    vf = (f"scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1280x720:fps={FPS},"
          f"eq=contrast=1.08:saturation=1.12,colorbalance=bs=0.06:bm=0.03:rh=-0.02,vignette=PI/5,{draw},format=yuv420p")
    out = f"{tmp}/c{i}.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{src}/{f}", "-vf", vf,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "20", out], check=True)
    clips.append(out)
# chain cross-dissolves
inputs = sum([["-i", c] for c in clips], [])
fc, last, off = [], "[0:v]", 0.0
for i in range(1, len(clips)):
    off += D - X
    lab = f"[v{i}]"
    fc.append(f"{last}[{i}:v]xfade=transition=fade:duration={X}:offset={off}{lab}")
    last = lab
total = off + D
fc.append(f"{last}fade=t=out:st={total-1.5}:d=1.5[v]")
audio = f"{site}/assets/audio/04-showreel-score-mix.mp3"
fc.append(f"[{len(clips)}:a]afade=t=in:d=1.5,afade=t=out:st={total-2.5}:d=2.5[a]")
subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-i", audio, "-filter_complex", ";".join(fc),
                "-map", "[v]", "-map", "[a]", "-t", str(total), "-c:v", "libx264", "-preset", "slow", "-crf", "27",
                "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "128k",
                f"{site}/assets/video/songs-of-the-deep.mp4"], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", "6", "-i", f"{site}/assets/video/songs-of-the-deep.mp4",
                "-frames:v", "1", "-q:v", "4", f"{site}/assets/images/video-poster.jpg"], check=True)
print("done", total)

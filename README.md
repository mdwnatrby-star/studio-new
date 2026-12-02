# studio-new: talking 3D character (Quaternius + Rhubarb + Piper)

Code-driven talking character. Headless Chrome renders a three.js scene frame by frame, ffmpeg adds the audio.

- Character: Quaternius Universal Base Characters, Superhero_Male + Hair_SimpleParted (CC0), Idle_Talking_Loop from the Universal Animation Library (CC0).
- Lip sync: Rhubarb Lip Sync 1.14.0, shapes A-H and X mapped to mouth parameters in `web/mouth.js`.
- Voices: Piper TTS, en_US lessac and ar_JO kareem.

## Mouth (web/mouth.js)
The base mesh has no morph targets and no jaw bone, so the mouth is built in code:
- 5 morph targets computed from the skin mesh: jaw open (rotation about the jaw hinge), upper lip raise, wide, pucker, lower lip tuck.
- Inner lip pocket re-materialled dark; dark cavity and throat behind it.
- Rounded-box teeth rows on a curved arch: upper row fixed to the skull, lower row rides with the jaw. Tapered, slightly curved faces, off-white vertex colours with shading toward the gum and corners. Scalloped gum line.
- Smooth tongue (groove, tapered tip) that lifts for the L shape.
- Upper teeth only show when the upper lip lifts or the jaw opens, lower teeth stay mostly behind the lower lip, closed shapes (X, A) fully cover them.

## Run
```
npm install
scripts/fetch_assets.sh            # CC0 assets, Rhubarb, Piper voices
pip install piper-tts pillow
VOICES=voices scripts/make_audio.sh en "Your text" en.wav 7
tools/Rhubarb-Lip-Sync-1.14.0-Linux/rhubarb -f json -o en.json en.wav
node scripts/render_clip.mjs en.wav en.json out/talk.mp4 24 720 1280
node scripts/stills.mjs out/stills      # close-ups of every mouth shape
```
Needs Google Chrome at /usr/bin/google-chrome (software GL, no GPU needed), ffmpeg, node 20+.

## Layout
- `web/` scene, mouth, look (hair, brows, shirt, camera)
- `scripts/` render, stills, audio, asset download (itch.io CC0 without login)
- `out/` sample outputs

## Silent fight scene (web/fight.js)
Two characters (Superhero_Male + Superhero_Female) face off on a dusk rooftop set: sequenced UAL combat clips (punches, haymaker, hits, roll dodge, K.O.), hit-stop, camera shake, 7 camera cuts, slow-mo, comic captions, vignette. CC0 audio: hits from OpenGameArt "37 Hits/Punches", music "Fast Fight Battle Music Looped", locally synthesized whooshes/boom.

```
node scripts/cues.mjs                    # writes /tmp/fight_audio_cues.json (impact wall times)
python3 scripts/make_fight_audio.py      # builds out/fight_mix.wav (downloads SFX/music first: see script header)
node scripts/render_fight.mjs out/fight.mp4 24 720 1280
node scripts/fight_probe.mjs /tmp/probe "anim:3.5,6.6,14.4"   # single frames for tuning
```
render_fight.mjs is resumable: `--start=N --end=M` renders a chunk and skips frames that already exist in /tmp/frames_fight.

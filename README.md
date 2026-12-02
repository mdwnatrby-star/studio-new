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

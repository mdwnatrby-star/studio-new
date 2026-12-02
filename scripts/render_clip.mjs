// usage: node scripts/render_clip.mjs <audio.wav> <rhubarb.json> <out.mp4> [fps=24] [w=720] [h=1280]
import {open} from './shot.mjs'; import {readFileSync,mkdirSync,rmSync} from 'fs'; import {execSync} from 'child_process';
const [wav,cuesFile,out,fps=24,W=720,H=1280]=[process.argv[2],process.argv[3],process.argv[4],+(process.argv[5]||24),+(process.argv[6]||720),+(process.argv[7]||1280)];
const cues=JSON.parse(readFileSync(cuesFile)).mouthCues;
const dur=+execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${wav}`).toString();
const dir='/tmp/frames';rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
const {page,close}=await open(W,H);
await page.evaluate((cues,W,H)=>{
 const S=window.S,m=window.mouth;
 const P=s=>m.SHAPES[s]||m.SHAPES.X, keys=Object.keys(m.SHAPES.X);
 const cueAt=t=>{for(let i=0;i<cues.length;i++)if(t>=cues[i].start&&t<cues[i].end)return i;return -1;};
 const ss=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
 window.renderAt=(t)=>{
  // anticipate: blend into the next cue during the last 60ms of the current one
  const i=cueAt(t);const cur=P(i<0?'X':cues[i].value);let p={...cur};
  if(i>=0&&i+1<cues.length){const nx=P(cues[i+1].value),k=ss(cues[i].end-0.07,cues[i].end+0.02,t);for(const q of keys)p[q]=cur[q]*(1-k)+nx[q]*k;}
  // short cues (<60ms) are damped so quick shapes do not pop
  m.set(p);
  S.mixer.setTime(t);S.root.updateMatrixWorld(true);S.rig.updateMatrixWorld(true);
  S.look.frameCamera(S,{dist:1.0,fov:30,aspect:W/H,dy:-0.02});
  S.renderer.setSize(W,H,false);S.renderer.render(S.scene,S.cam);};
},cues,W,H);
const n=Math.round(dur*fps);
for(let f=0;f<n;f++){await page.evaluate(t=>window.renderAt(t),f/fps);await page.screenshot({path:`${dir}/f${String(f).padStart(4,'0')}.png`});}
await close();
execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${dir}/f%04d.png -i ${wav} -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 160k -shortest ${out}`);
console.log('wrote',out,n,'frames',dur,'s');

import {open} from './shot.mjs'; import {readFileSync} from 'fs';
const cues=JSON.parse(readFileSync(process.argv[2])).mouthCues;const ts=process.argv.slice(4).map(Number);
const {page,close}=await open(720,1280);
await page.evaluate((cues)=>{const S=window.S,m=window.mouth;const cur=t=>{const c=cues.find(c=>t>=c.start&&t<c.end);return c?c.value:'X'};
 window.at=(t)=>{m.set(m.SHAPES[cur(t)]);S.mixer.setTime(t);S.root.updateMatrixWorld(true);S.rig.updateMatrixWorld(true);S.look.frameCamera(S,{dist:1.0,fov:30,aspect:720/1280,dy:-0.02});S.renderer.setSize(720,1280,false);S.renderer.render(S.scene,S.cam);return cur(t);};},cues);
for(const t of ts){const v=await page.evaluate(t=>window.at(t),t);console.log(t,v);await page.screenshot({path:`/tmp/w/ft_${t}.png`});}
await close();

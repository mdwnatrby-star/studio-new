// Close-up stills of every Rhubarb mouth shape. usage: node scripts/stills.mjs [outdir]
import {open} from './shot.mjs'; import {mkdirSync} from 'fs';
const out=process.argv[2]||'out/stills'; mkdirSync(out,{recursive:true});
const {page,close}=await open(640,520);
const views={front:[[0,1.628,0.5],[0,1.628,0.09],13],three_q:[[0.3,1.64,0.4],[0,1.625,0.09],13]};
for(const sh of 'XABCDEFGH'){
 for(const [vn,[cp,la,fov]] of Object.entries(views)){
  if(vn!=='front'&&!'ADFG'.includes(sh))continue;
  await page.evaluate((sh,cp,la,fov)=>{const S=window.S;window.mouth.set(window.mouth.SHAPES[sh]);S.root.updateMatrixWorld(true);S.cam.fov=fov;S.cam.aspect=640/520;S.cam.updateProjectionMatrix();S.cam.position.set(...cp);S.cam.lookAt(...la);S.renderer.setSize(640,520,false);S.renderer.render(S.scene,S.cam);},sh,cp,la,fov);
  await page.screenshot({path:`${out}/${vn}_${sh}.png`});
 }}
await close();

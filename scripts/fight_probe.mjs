// usage: node scripts/fight_probe.mjs <outdir> <f1,f2,...>   render specific wall frames
//        node scripts/fight_probe.mjs <outdir> anim:<t1,t2,...>  nearest wall frame to anim-time
import puppeteer from 'puppeteer-core';
import {serve} from './serve.mjs';
import {mkdirSync} from 'fs';

const [outdir, spec] = [process.argv[2], process.argv[3] || '0'];
mkdirSync(outdir, {recursive: true});
const srv = await serve(8123 + Math.floor(Math.random() * 500)); const port = srv.address().port;
const br = await puppeteer.launch({executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await br.newPage(); await page.setViewport({width: 720, height: 1280});
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => { console.log('[err]', e.message); process.exit(1); });
await page.goto(`http://localhost:${port}/web/fight.html?w=720&h=1280`);
await page.waitForFunction('window.fightReady', {timeout: 90000});
const meta = await page.evaluate(() => window.fightMeta);
console.log('plan:', meta.TOTAL_F, 'frames,', meta.dur.toFixed(2), 's wall');
console.log('audioCues:', JSON.stringify(meta.audioCues));

let frames;
if (spec.startsWith('anim:')) {
  const ts = spec.slice(5).split(',').map(Number);
  frames = await page.evaluate(ts => ts.map(t => {
    const P = window.fightPlan; let best = 0, bd = 1e9;
    for (let f = 0; f < P.length; f++) { const d = Math.abs(P[f] - t); if (d < bd) { bd = d; best = f; } }
    return best;
  }), ts);
} else frames = spec.split(',').map(Number);
for (const f of frames) {
  if (f < 0) continue;
  await page.evaluate(f => window.renderAt(f), f);
  await page.screenshot({path: `${outdir}/f${String(f).padStart(4, '0')}.png`});
  console.log('wrote', outdir, f);
}
await br.close(); srv.close();

// usage: node scripts/render_fight.mjs <out.mp4> [fps=24] [w=720] [h=1280] [--frames-only]
// Renders the fight scene frame by frame to /tmp/frames_fight, then muxes with out/fight_mix.wav if present.
import puppeteer from 'puppeteer-core';
import {serve} from './serve.mjs';
import {mkdirSync, existsSync, writeFileSync} from 'fs';
import {execSync} from 'child_process';

const [out, fps = 24, W = 720, H = 1280] = [process.argv[2], +(process.argv[3] || 24), +(process.argv[4] || 720), +(process.argv[5] || 1280)];
const framesOnly = process.argv.includes('--frames-only');
const fStart = +(process.argv.find(a => a.startsWith('--start='))?.split('=')[1] || 0);
const fEnd = +(process.argv.find(a => a.startsWith('--end='))?.split('=')[1] || 1e9);

const srv = await serve(8123 + Math.floor(Math.random() * 500)); const port = srv.address().port;
const br = await puppeteer.launch({executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await br.newPage(); await page.setViewport({width: W, height: H});
page.on('pageerror', e => { console.log('[err]', e.message); process.exit(1); });
await page.goto(`http://localhost:${port}/web/fight.html?w=${W}&h=${H}&fps=${fps}`);
await page.waitForFunction('window.fightReady', {timeout: 90000});
const meta = await page.evaluate(() => window.fightMeta);
console.log('plan:', meta.TOTAL_F, 'frames,', meta.dur.toFixed(2), 's wall,', meta.audioCues.length, 'impacts');
writeFileSync('/tmp/fight_audio_cues.json', JSON.stringify(meta.audioCues));

const dir = '/tmp/frames_fight'; mkdirSync(dir, {recursive: true});
const end = Math.min(meta.TOTAL_F, fEnd);
for (let f = fStart; f < end; f++) {
  if (existsSync(`${dir}/f${String(f).padStart(4, '0')}.png`)) continue;
  await page.evaluate(f => window.renderAt(f), f);
  await page.screenshot({path: `${dir}/f${String(f).padStart(4, '0')}.png`});
}
console.log('chunk done', fStart, end);
await br.close(); srv.close();
if (fEnd < meta.TOTAL_F) process.exit(0);

if (!framesOnly) {
  const aud = existsSync('out/fight_mix.wav') ? `-i out/fight_mix.wav -c:a aac -b:a 160k -shortest` : '';
  execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${dir}/f%04d.png ${aud} -c:v libx264 -pix_fmt yuv420p -crf 18 ${out}`);
  console.log('wrote', out);
} else console.log('frames only');

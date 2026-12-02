import puppeteer from 'puppeteer-core';
import {serve} from './serve.mjs';
import {writeFileSync} from 'fs';
const srv = await serve(8231); const port = srv.address().port;
const br = await puppeteer.launch({executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await br.newPage();
await page.goto(`http://localhost:${port}/web/fight.html?w=64&h=64`);
await page.waitForFunction('window.fightReady', {timeout: 90000});
const meta = await page.evaluate(() => window.fightMeta);
writeFileSync('/tmp/fight_audio_cues.json', JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta));
await br.close(); srv.close();

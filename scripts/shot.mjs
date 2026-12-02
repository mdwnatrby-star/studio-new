import puppeteer from 'puppeteer-core'; import {serve} from './serve.mjs';
export async function open(w=720,h=1280){const srv=await serve(8123+Math.floor(Math.random()*500));const port=srv.address().port;
 const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const page=await br.newPage();await page.setViewport({width:w,height:h});page.on('console',m=>console.log('[page]',m.text()));page.on('pageerror',e=>{console.log('[err]',e.message);process.exit(1)});
 await page.goto(`http://localhost:${port}/web/index.html?w=${w}&h=${h}`);await page.waitForFunction('window.ready&&window.mouthReady',{timeout:90000});
 return {page,close:async()=>{await br.close();srv.close();}};}

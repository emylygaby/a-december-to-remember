/* Dependency-free local Chromium driver for visual and touch regression checks. */
import assert from 'node:assert/strict';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { startServer } from '../scripts/serve.mjs';

export async function openBrowser() {
  let executable;
  for (const path of [process.env.BROWSER_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean)) {
    try {await access(path);executable=path;break;} catch { /* next installed browser */ }
  }
  assert.ok(executable,'Chrome/Edge indisponível; defina BROWSER_PATH.');
  const root=resolve('.');
  const profile=resolve('.tmp','browser-mobile-'+Date.now());
  assert.ok(profile.startsWith(join(root,'.tmp')+sep),'Perfil isolado dentro do workspace');
  await mkdir('.tmp',{recursive:true});
  const server=await startServer(0);
  const base=`http://127.0.0.1:${server.address().port}`;
  const browserProcess=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--remote-debugging-port=0',`--user-data-dir=${profile}`],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  const exited=new Promise(done=>browserProcess.once('exit',done));
  let socket;let sequence=0;const pending=new Map();const errors=[];
  async function close() {
    if(socket?.readyState===WebSocket.OPEN) {try {await send('Browser.close');}catch{/* already closing */}socket.close();}
    browserProcess.kill();
    await Promise.race([exited,new Promise(done=>setTimeout(done,2000))]);
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
    await new Promise(done=>server.close(done));
  }
  function send(method,params={},sessionId) {
    return new Promise((resolveReply,reject)=>{
      const id=++sequence;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method));},15000);
      pending.set(id,{resolveReply,reject,timer});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
    });
  }
  try {
    const endpoint=await new Promise((done,reject)=>{
      let output='';const timer=setTimeout(()=>reject(new Error('CDP indisponível: '+output.slice(-800))),15000);
      browserProcess.on('error',error=>{clearTimeout(timer);reject(error);});
      browserProcess.stderr.on('data',data=>{output+=data;const match=output.match(/DevTools listening on (ws:\/\/\S+)/);if(match){clearTimeout(timer);done(match[1]);}});
      browserProcess.once('exit',code=>{clearTimeout(timer);reject(new Error('Navegador encerrado: '+code));});
    });
    socket=new WebSocket(endpoint);
    await new Promise((done,reject)=>{socket.addEventListener('open',done,{once:true});socket.addEventListener('error',reject,{once:true});});
    socket.addEventListener('message',event=>{
      const result=JSON.parse(event.data);
      if(pending.has(result.id)){const request=pending.get(result.id);clearTimeout(request.timer);pending.delete(result.id);if(result.error)request.reject(new Error(JSON.stringify(result.error)));else request.resolveReply(result.result);}
      if(result.method==='Runtime.exceptionThrown')errors.push(result.params.exceptionDetails.text);
      if(result.method==='Network.responseReceived'&&result.params.response.status>=400)errors.push(result.params.response.url);
    });
    const {targetId}=await send('Target.createTarget',{url:'about:blank'});
    const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
    const cdp=(method,params)=>send(method,params,sessionId);
    async function evaluate(expression) {
      const reply=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
      if(reply.exceptionDetails)throw new Error(JSON.stringify(reply.exceptionDetails));
      return reply.result.value;
    }
    async function until(expression) {
      for(let index=0;index<80;index++){if(await evaluate(expression))return;await new Promise(done=>setTimeout(done,75));}
      throw new Error('Condição não alcançada: '+expression);
    }
    async function resize(width,height=844,mobile=width<900) {
      await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
      await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
      await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
    }
    async function tap(selector) {
      const point=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
    }
    async function capture(path,selector) {
      let clip;
      if(selector)clip=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:Math.max(0,r.left+scrollX),y:Math.max(0,r.top+scrollY),width:Math.min(r.width,innerWidth),height:r.height,scale:1}})()`);
      const {data}=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:!!clip,...(clip?{clip}:{})});
      await writeFile(path,Buffer.from(data,'base64'));
    }
    await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');await cdp('DOM.enable');
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await cdp('Page.navigate',{url:base+'/a-december-to-remember/'});
    await until('document.readyState==="complete" && !!window.DecemberCalendar');
    await evaluate(`Promise.all([document.fonts.ready,...[...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>null)})]).then(()=>true)`);
    return {cdp,evaluate,until,resize,tap,capture,close,errors,executable};
  } catch(error) {await close();throw error;}
}

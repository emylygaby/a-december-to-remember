import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

const auditOnly=process.argv.includes('--audit');
const capture=process.argv.includes('--capture');
const directory=auditOnly?'test-results/responsive-before':'test-results/responsive';
await mkdir(directory,{recursive:true});
const browser=await openBrowser();
const {evaluate,resize,tap,cdp}=browser;
const findings=[];const checks=[];const layouts=[];
function check(name,passed,detail) {
  if(passed)checks.push(name);else findings.push({name,detail});
  console.log((passed?'OK ':'FALHA ')+name+(passed?'':': '+JSON.stringify(detail)));
}
async function frame(selector,name) {
  if(capture)await browser.capture(`${directory}/${name}.png`,selector);
}
try {
  await evaluate(`document.getElementById('letter-toggle').click()`);
  for(const width of [320,375,390,430,768,1024,1440]) {
    await resize(width,width<600?844:1000,width<900);
    await evaluate(`window.scrollTo(0,0)`);
    const metrics=await evaluate(`(()=>{
      const visible=el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0&&!el.closest('[hidden],[aria-hidden="true"],.sr-only');
      const overflow=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const text=walker.currentNode;if(!text.textContent.trim()||!visible(text.parentElement)||['SCRIPT','STYLE','NOSCRIPT'].includes(text.parentElement.tagName))continue;
        const range=document.createRange();range.selectNodeContents(text);
        for(const r of range.getClientRects())if(r.width>0&&(r.left<-1||r.right>innerWidth+1))overflow.push({element:text.parentElement.className||text.parentElement.tagName,text:text.textContent.trim().slice(0,45),left:r.left,right:r.right});
      }
      const targets=[...document.querySelectorAll('a,button,summary,label:has(input)')].filter(visible).filter(el=>!el.matches('.skip-link')).map(el=>{const r=el.getBoundingClientRect();return {text:el.textContent.trim().slice(0,36),width:r.width,height:r.height}}).filter(r=>r.width<43.5||r.height<43.5);
      const images=[...document.querySelectorAll('.chapter-art>img')].map(img=>{const s=getComputedStyle(img);return {loaded:img.complete&&img.naturalWidth>0,ratio:parseFloat(s.width)/parseFloat(s.height)}});
      const small=[...document.querySelectorAll('.cover-place,.chapter-meta time,.chapter-index a span,.photo-picker,.remove-photo,.memory>figcaption span')].filter(visible).map(el=>({text:el.textContent.trim(),size:parseFloat(getComputedStyle(el).fontSize)})).filter(r=>r.size<12);
      return {viewport:innerWidth,page:document.documentElement.scrollWidth,overflow,targets,images,small};
    })()`);
    layouts.push({width,metrics});
    check(`${width}px: página e textos dentro da tela`,metrics.page<=width&&metrics.overflow.length===0,metrics.overflow);
    check(`${width}px: controles com alvos de toque de 44px`,metrics.targets.length===0,metrics.targets);
    check(`${width}px: sete ilustrações carregadas e proporcionais`,metrics.images.length===7&&metrics.images.every(img=>img.loaded&&Math.abs(img.ratio-640/520)<.01),metrics.images);
    check(`${width}px: datas e instruções sem texto minúsculo`,metrics.small.length===0,metrics.small);
    check(`${width}px: molduras cabem nas colunas do álbum`,await evaluate(`[...document.querySelectorAll('.memory-window')].every(el=>el.clientWidth<=el.parentElement.clientWidth)`));
    await frame('#capa',`${width}-cover`);
    await frame('#carta',`${width}-letter`);
    await frame('#chapter-04',`${width}-chapter-04`);
    await frame('#chapter-07',`${width}-chapters-07-08`);
    await frame('.little-adventures',`${width}-postcards`);
    await frame('#desejos',`${width}-bucket`);
    await frame('#mala',`${width}-packing`);
    await frame('#album',`${width}-album`);
    await frame('.closing',`${width}-closing`);

    if(width<900) {
      await tap('#letter-toggle');
      check(`${width}px: carta fecha por toque e atualiza aria-expanded`,await evaluate(`document.querySelector('#letter-content').hidden&&document.querySelector('#letter-toggle').getAttribute('aria-expanded')==='false'`));
      await tap('#letter-toggle');
      check(`${width}px: carta abre novamente por toque`,await evaluate(`!document.querySelector('#letter-content').hidden&&document.querySelector('#letter-toggle').getAttribute('aria-expanded')==='true'`));
      await tap('.mobile-menu summary');
      check(`${width}px: índice abre com toque`,await evaluate(`document.querySelector('.mobile-menu').open`));
      await tap('.mobile-menu a[href="#capitulos"]');
      check(`${width}px: âncora visível após navegar e menu fecha`,await evaluate(`!document.querySelector('.mobile-menu').open&&location.hash==='#capitulos'&&document.querySelector('#capitulos').getBoundingClientRect().top>=document.querySelector('.site-header').getBoundingClientRect().bottom`));
      await tap('[data-checklist="bucket"] label');
      check(`${width}px: lista responde ao toque no rótulo`,await evaluate(`document.querySelector('[data-checklist="bucket"] input').checked`));
      await tap('[data-checklist="bucket"] label');
    }
  }
  // Explicitly reproduce the menu in a phone held sideways.
  await resize(844,320,true);await tap('.mobile-menu summary');
  check('Paisagem: índice cabe e rola dentro da tela',await evaluate(`(()=>{const r=document.querySelector('.mobile-menu nav').getBoundingClientRect();return r.bottom<=innerHeight-4&&r.top>=0})()`));
  await tap('.mobile-menu a[href="#album"]');
  check('Paisagem: último destino do índice é acessível por toque',await evaluate(`!document.querySelector('.mobile-menu').open&&location.hash==='#album'`));
  await resize(390,844,true);await tap('.mobile-menu summary');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  check('Índice: Escape fecha e devolve o foco',await evaluate(`!document.querySelector('.mobile-menu').open&&document.activeElement.matches('.mobile-menu summary')`));
  await resize(390,844,true);await tap('.mobile-menu summary');
  await resize(1024,768,false);await resize(390,844,true);
  check('Redimensionar: menu não reaparece aberto após desktop',await evaluate(`!document.querySelector('.mobile-menu').open`));
  await evaluate(`document.querySelector('.mobile-menu').open=false`);

  // Use a local browser-generated fixture; compare the mount before/after loading it.
  for(const width of [320,375,390,430,768,1024,1440]) {
    await resize(width);
    const before=await evaluate(`document.querySelector('.memory-window').getBoundingClientRect().height`);
    await evaluate(`new Promise(done=>{const canvas=document.createElement('canvas');canvas.width=480;canvas.height=520;canvas.getContext('2d').fillRect(0,0,480,520);canvas.toBlob(blob=>{const file=new File([blob],'test.png',{type:'image/png'});const transfer=new DataTransfer();transfer.items.add(file);const input=document.querySelector('[data-memory="01"] input');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));done(true)},'image/png')})`);
    await browser.until(`!document.querySelector('[data-preview]').hidden`);
    const after=await evaluate(`document.querySelector('.memory-window').getBoundingClientRect().height`);
    check(`${width}px: álbum não salta ao escolher uma foto`,Math.abs(before-after)<2,{before,after});
    check(`${width}px: trocar e remover fotos têm áreas de toque separadas`,await evaluate(`(()=>{const memory=document.querySelector('[data-memory="01"]');const limits=memory.getBoundingClientRect();const controls=[...memory.querySelectorAll('.photo-picker,.remove-photo')].map(el=>el.getBoundingClientRect());return controls.every(r=>r.width>=44&&r.height>=44&&r.left>=limits.left-1&&r.right<=limits.right+1)&&(controls[0].right<=controls[1].left||controls[1].right<=controls[0].left||controls[0].bottom<=controls[1].top||controls[1].bottom<=controls[0].top)})()`));
    await tap('[data-memory="01"] .remove-photo');
  }
  // Modals and menu must remain usable with short viewports.
  await resize(430,320,true);
  await tap('[data-checklist="packing"] [data-reset]');
  const dialog=await evaluate(`(()=>{const el=document.querySelector('#reset-dialog');const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:innerHeight,scroll:getComputedStyle(el).overflowY}})()`);
  check('Paisagem: confirmação fica dentro da área visível',dialog.top>=0&&dialog.bottom<=dialog.height,dialog);
  await tap('#reset-dialog [value="cancel"]');
  for(const width of [320,375,390,430,768]) {
    await resize(width);
    await evaluate(`document.documentElement.style.fontSize='20px'`);
    check(`${width}px: texto ampliado a 125% sem rolagem horizontal`,await evaluate(`document.documentElement.scrollWidth<=innerWidth`));
    check(`${width}px: textos do álbum ampliados cabem nas molduras`,await evaluate(`(()=>{return [...document.querySelectorAll('.memory-placeholder')].every(el=>{const p=el.querySelector('p').getBoundingClientRect();const r=el.getBoundingClientRect();return p.bottom<=r.bottom-4&&p.top>=r.top+20})})()`));
    if(capture&&width===320)await frame('#album','320-enlarged-album');
    await evaluate(`document.documentElement.style.fontSize=''`);
  }
  check('Nenhum erro de JavaScript ou recurso HTTP',browser.errors.length===0,browser.errors);
  await writeFile(`${directory}/report.json`,JSON.stringify({checks,findings,layouts,browser:browser.executable},null,2));
  console.log(`\n${checks.length} verificações aprovadas; ${findings.length} problemas encontrados.`);
  if(!auditOnly)assert.equal(findings.length,0,'Há problemas de responsividade no relatório.');
} finally {await browser.close();}

import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, stat, access, rm, readdir } from 'node:fs/promises';
import { resolve, dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { startServer } from '../scripts/serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const reports = [];
function check(name, condition) { assert.ok(condition, name); reports.push(name); console.log('OK', name); }
const html = await readFile('index.html', 'utf8');
const css = await readFile('css/styles.css', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
check('IDs únicos no HTML', new Set(ids).size === ids.length);
for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (ref.startsWith('#')) assert.ok(ids.includes(ref.slice(1)), `Âncora existente: ${ref}`);
  else { assert.ok(ref.startsWith('./'), `Caminho relativo: ${ref}`); await access(ref); }
}
for (const [, ref] of css.matchAll(/url\("([^"]+)"\)/g)) await access(resolve('css', ref));
check('Todos os arquivos e âncoras existem; recursos relativos', true);
check('Oito dias em sete capítulos, com os dias 7 e 8 juntos', (html.match(/<article class="chapter[ "]/g) || []).length === 7 && html.includes('Chapters 07 &amp; 08') && html.includes('datetime="2027-01-01"') && html.includes('datetime="2027-01-02"'));
check('Oito molduras e seletores locais de imagem', (html.match(/data-memory="/g) || []).length === 8 && (html.match(/type="file"/g) || []).length === 8);
check('Vinte desejos e dez itens na mala', (html.match(/type="checkbox"/g) || []).length === 30);
check('Carta personalizada, vose e atividades novas presentes', ['Querida Mari,','Com carinho, Emy ♡','vose quer pintar desenhos comigo','Pintar desenhos com canetas ou lápis','Preparar um brownie'].every(text=>html.includes(text)));
check('Pedidos de remoção aplicados', !['album-session-note','Câmera ou celular','Roupa de banho, se houver piscina','Preparar panquecas','Pintar mini telas ou ecobags'].some(text=>html.includes(text)));
check('Carta, cafés opcionais e seções presentes', ['letter-content','countdown-message','Garden Café','Casa Paranaguá','bucket','packing','Making memories'].every(text => html.includes(text)));
check('Sem horários, contatos privados ou recursos remotos no HTML', !/\b\d{1,2}:\d{2}\b|\b(?:observatório|telefone)\b|(?:src|href)="https?:|(?:src|href)="\//i.test(html));
check('Nojekyll vazio', (await stat('.nojekyll')).size === 0);
for (const file of ['js/calendar.js','js/app.js','scripts/serve.mjs']) {
  const result = spawnSync(process.execPath, ['--check', file], {encoding:'utf8',windowsHide:true});
  assert.equal(result.status, 0, result.stderr);
}
check('Sintaxe de todos os scripts válida', true);
for (const name of ['cormorant-roman','cormorant-italic','baskerville-roman','baskerville-italic','pinyon-script']) {
  const font = await readFile(`assets/fonts/${name}.woff2`);
  assert.equal(font.subarray(0, 4).toString(), 'wOF2');
}
check('Cinco fontes WOFF2 locais válidas', true);
const sandbox = {Intl, Date}; vm.createContext(sandbox);
vm.runInContext(await readFile('js/calendar.js','utf8'), sandbox);
const calendarCases = [
  ['2026-12-02T12:00:00-03:00','before',24],
  ['2026-12-25T00:00:00-03:00','before',1],
  ['2026-12-26T02:59:59Z','before',1],
  ['2026-12-26T03:00:00Z','during',0],
  ['2026-12-31T23:59:59-03:00','during',0],
  ['2027-01-01T00:00:00-03:00','during',0],
  ['2027-01-02T23:59:59-03:00','during',0],
  ['2027-01-03T03:00:00Z','after',0],
  ['2028-02-29T12:00:00-03:00','after',0]
];
for (const [iso, phase, days] of calendarCases) {
  const result = sandbox.DecemberCalendar.getState(new Date(iso));
  assert.equal(result.phase, phase, iso); assert.equal(result.days, days, iso);
}
assert.equal(sandbox.DecemberCalendar.getState(new Date('2026-12-25T12:00:00-03:00')).message, 'Falta 1 dia para nossa aventura');
check('Nove casos de calendário, viradas de dia/ano e singular', true);

if (process.argv.includes('--browser')) {
  const candidates = [process.env.BROWSER_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
  let browserPath;
  for (const candidate of candidates.filter(Boolean)) {
    try {await access(candidate); browserPath = candidate; break;} catch { /* next installed browser */ }
  }
  assert.ok(browserPath, 'Defina BROWSER_PATH para Chrome, Chromium ou Edge instalado.');
  const server = await startServer(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  await mkdir('test-results', {recursive:true});
  await mkdir('.tmp', {recursive:true});
  await rm('test-results/report.json', {force:true});
  const profilePath = resolve('.tmp', 'browser-' + Date.now());
  assert.ok(profilePath.startsWith(join(root, '.tmp') + sep), 'Perfil dentro do diretório temporário do projeto');
  const browser = spawn(browserPath, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--remote-debugging-port=0',`--user-data-dir=${profilePath}`], {windowsHide:true,stdio:['ignore','ignore','pipe']});
  const browserExited = new Promise(done=>browser.once('exit',done));
  let ws;
  try {
    const endpoint = await new Promise((resolveEndpoint, reject) => {
      let output = '';
      const timeout = setTimeout(() => reject(new Error('Navegador não disponibilizou CDP. ' + output.slice(-1000))), 20000);
      browser.on('error', error => {clearTimeout(timeout); reject(error);});
      browser.stderr.on('data', data => {
        output += data.toString(); const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) {clearTimeout(timeout); resolveEndpoint(match[1]);}
      });
      browser.on('exit', code => {clearTimeout(timeout); reject(new Error(`Navegador saiu (${code}): ${output.slice(-1000)}`));});
    });
    ws = new WebSocket(endpoint);
    await new Promise((resolveOpen, reject) => {ws.addEventListener('open', resolveOpen, {once:true});ws.addEventListener('error', reject, {once:true});});
    let sequence = 0; const pending = new Map(); const errors = []; const networkFailures = [];
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const {resolveReply, reject, timer} = pending.get(message.id); clearTimeout(timer); pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error))); else resolveReply(message.result);
      }
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) networkFailures.push(message.params.response.url);
    });
    function send(method, params = {}, sessionId) {
      return new Promise((resolveReply, reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => {pending.delete(id);reject(new Error('CDP timeout: ' + method));}, 20000);
        pending.set(id,{resolveReply,reject,timer});
        ws.send(JSON.stringify({id,method,params,...(sessionId ? {sessionId} : {})}));
      });
    }
    const {targetId} = await send('Target.createTarget',{url:'about:blank'});
    const {sessionId} = await send('Target.attachToTarget',{targetId,flatten:true});
    const cdp = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => {
      const result = await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
      if(result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    async function until(expression) {
      for(let attempt=0;attempt<80;attempt++) {if(await evaluate(expression)) return;await new Promise(done=>setTimeout(done,100));}
      throw new Error('Condição não alcançada: ' + expression);
    }
    const navigate = async path => {
      await cdp('Page.navigate',{url:base+path});
      await until('document.readyState === "complete" && !!document.getElementById("diary-title")');
      await evaluate('document.fonts.ready.then(() => true)');
    };
    const screenshot = async name => {const {data} = await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(`test-results/${name}.png`,Buffer.from(data,'base64'));};
    const size = async width => cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');await cdp('DOM.enable');
    await size(1440);await navigate('/');
    check('Página raiz responde e scripts inicializam', await evaluate('document.querySelector("#letter-toggle").hidden === false'));
    await cdp('Emulation.setTimezoneOverride',{timezoneId:'Asia/Tokyo'});
    await evaluate(`window.RealDateForTest=Date;window.dateForTest='2026-12-25T23:30:00-03:00';window.Date=class extends RealDateForTest{constructor(...args){super(...(args.length?args:[window.dateForTest]))}};window.dispatchEvent(new Event('focus'))`);
    check('Contagem usa São Paulo mesmo em outro fuso e atualiza ao focar',await evaluate(`document.querySelector('#countdown-message').textContent==='Falta 1 dia para nossa aventura'`));
    await evaluate(`window.dateForTest='2026-12-26T00:00:00-03:00';window.dispatchEvent(new Event('focus'))`);
    check('Contagem muda para a aventura sem número negativo',await evaluate(`document.querySelector('#countdown-message').textContent==='Nossa aventura já começou!' && document.querySelector('#countdown-number').textContent==='♡'`));
    await evaluate(`window.dateForTest='2027-01-03T00:00:00-03:00';window.dispatchEvent(new Event('focus'))`);
    check('Contagem muda para as lembranças depois da viagem',await evaluate(`document.querySelector('#countdown-message').textContent==='Agora, ficam as nossas lembranças.'`));
    await evaluate(`window.Date=window.RealDateForTest;delete window.RealDateForTest;delete window.dateForTest;window.dispatchEvent(new Event('focus'))`);
    await cdp('Emulation.setTimezoneOverride',{timezoneId:''});
    await screenshot('desktop-cover');

    for (const width of [320,375,390,430,768,1024,1440]) {
      await size(width);
      const layout = await evaluate(`({body:document.documentElement.scrollWidth,viewport:innerWidth,overflow:[...document.querySelectorAll('main *,header *,footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && !e.closest('[aria-hidden="true"]') && getComputedStyle(e).position!=='absolute' && (r.right>innerWidth+1 || r.left<-1)}).map(e=>e.className).slice(0,8)})`);
      check(`Layout ${width}px sem rolagem horizontal`, layout.body <= layout.viewport);
      assert.deepEqual(layout.overflow, [], `Conteúdo cortado em ${width}px: ${layout.overflow.join(', ')}`);
    }
    await size(390);await screenshot('mobile-cover');
    // Press Enter on the actual focused button, rather than only dispatching a click.
    await evaluate('document.querySelector("#letter-toggle").focus()');
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await until('!document.querySelector("#letter-content").hidden');
    check('Carta abre por teclado com aria-expanded', await evaluate('!document.querySelector("#letter-content").hidden && document.querySelector("#letter-toggle").getAttribute("aria-expanded")==="true"'));
    await evaluate('document.querySelector("#letter-toggle").click()');
    check('Carta fecha', await evaluate('document.querySelector("#letter-content").hidden'));
    await evaluate('document.querySelector(".mobile-menu summary").click()');
    await evaluate(`document.querySelector('.mobile-menu a[href="#album"]').click()`);
    check('Índice mobile navega e fecha', await evaluate('!document.querySelector(".mobile-menu").open && location.hash==="#album"'));
    await evaluate('document.querySelector(".mobile-menu summary").click();document.querySelector(".mobile-menu summary").focus()');
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    check('Escape fecha o índice e devolve foco', await evaluate('!document.querySelector(".mobile-menu").open && document.activeElement.matches("summary")'));
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    check('Movimento reduzido desativa scroll suave', await evaluate('getComputedStyle(document.documentElement).scrollBehavior === "auto"'));
    await evaluate('document.querySelector("#open-diary").click()');
    await until('location.hash === "#carta"');
    check('Capa navega até a carta sem ocultar conteúdo', await evaluate('document.querySelector("#carta").getBoundingClientRect().top >= 65 && !document.querySelector("#livro").classList.contains("is-opening")'));

    await evaluate(`document.querySelector('[data-checklist="bucket"] input').click();document.querySelector('[data-checklist="packing"] input').click()`);
    check('Listas salvam apenas IDs em chaves independentes', await evaluate(`JSON.stringify(JSON.parse(localStorage.getItem('december2026.bucket.v1')))==='["drawings"]' && JSON.stringify(JSON.parse(localStorage.getItem('december2026.packing.v1')))==='["clothes"]'`));
    await navigate('/');
    check('Marcações restauram após recarregar', await evaluate(`document.querySelector('[data-checklist="bucket"] input').checked && document.querySelector('[data-checklist="packing"] input').checked`));
    await evaluate(`document.querySelector('[data-checklist="bucket"] [data-reset]').click()`);
    check('Reset exige confirmação',await evaluate('document.querySelector("#reset-dialog").open'));
    await evaluate(`new Promise(done=>{document.querySelector('#reset-dialog').addEventListener('close',()=>done(true),{once:true});document.querySelector('#reset-dialog [value="cancel"]').click()})`);
    check('Cancelar preserva as marcações',await evaluate(`document.querySelector('[data-checklist="bucket"] input').checked`));
    await evaluate(`document.querySelector('[data-checklist="bucket"] [data-reset]').click()`);
    await evaluate(`new Promise(done=>{document.querySelector('#reset-dialog').addEventListener('close',()=>done(true),{once:true});document.querySelector('#reset-dialog [value="confirm"]').click()})`);
    await until('!document.querySelector("#reset-dialog").open');
    check('Limpar desejos preserva a mala',await evaluate(`!document.querySelector('[data-checklist="bucket"] input').checked && document.querySelector('[data-checklist="packing"] input').checked`));
    await evaluate(`localStorage.setItem('december2026.bucket.v1','invalid-json');localStorage.setItem('december2026.packing.v1','{"bad":"shape"}')`);
    await navigate('/');
    check('Dados corrompidos não quebram listas',await evaluate(`![...document.querySelectorAll('input[type="checkbox"]')].some(i=>i.checked)`));
    await evaluate(`localStorage.setItem('december2026.bucket.v1','["drawings","unknown",1,"drawings"]')`);
    await navigate('/');
    check('IDs desconhecidos, tipos inválidos e duplicatas são filtrados',await evaluate(`localStorage.getItem('december2026.bucket.v1')==='["drawings"]'`));

    // Simulate denied storage before a fresh app execution.
    const {identifier:blockStorage} = await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})`});
    await navigate('/');
    await evaluate(`document.querySelector('[data-checklist="bucket"] input').click()`);
    check('Armazenamento bloqueado mantém estado em memória e aviso honesto',await evaluate(`document.querySelector('[data-checklist="bucket"] input').checked && document.querySelector('[data-storage-note]').textContent.includes('até recarregar')`));
    await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:blockStorage});
    await navigate('/a-december-to-remember/');
    check('Site funciona em subdiretório com fontes e assets carregados',await evaluate(`!!window.DecemberCalendar && document.fonts.check('16px "Pinyon Script"') && [...document.querySelectorAll('img[src]')].filter(img=>img.loading!=='lazy').every(img=>img.complete && img.naturalWidth>0)`));

    // Real file picker upload through CDP, with a tiny generated PNG fixture.
    await writeFile('test-results/valid.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64'));
    await writeFile('test-results/invalid.txt','not an image');
    await writeFile('test-results/broken.png','not decodable as PNG');
    await writeFile('test-results/oversized.png',Buffer.alloc(10 * 1024 * 1024 + 1));
    const upload = async file => {
      const {root:dom} = await cdp('DOM.getDocument');
      const {nodeId} = await cdp('DOM.querySelector',{nodeId:dom.nodeId,selector:'[data-memory="01"] input'});
      await cdp('DOM.setFileInputFiles',{nodeId,files:[resolve(file)]});
    };
    await upload('test-results/invalid.txt');
    check('Álbum rejeita tipo inválido',await evaluate(`document.querySelector('.photo-status').textContent.includes('JPEG')`));
    await upload('test-results/oversized.png');
    check('Álbum rejeita arquivo maior que o limite',await evaluate(`document.querySelector('.photo-status').textContent.includes('até 10 MB')`));
    await upload('test-results/broken.png');
    await until(`document.querySelector('.photo-status').textContent.includes('Não foi possível')`);
    check('Álbum rejeita imagem que não pode ser decodificada',true);
    await upload('test-results/valid.png');
    await until(`!document.querySelector('[data-preview]').hidden`);
    check('Foto local aparece sem envio',await evaluate(`document.querySelector('[data-preview]').src.startsWith('blob:') && !document.querySelector('.remove-photo').hidden`));
    const previousUrl = await evaluate(`document.querySelector('[data-preview]').src`);
    await upload('test-results/valid.png');
    await until(`document.querySelector('[data-preview]').src!==${JSON.stringify(previousUrl)}`);
    check('Troca revoga a URL anterior',await evaluate(`fetch(${JSON.stringify(previousUrl)}).then(()=>false,()=>true)`));
    await evaluate(`document.querySelector('.remove-photo').click()`);
    check('Foto pode ser removida e foco permanece no seletor',await evaluate(`document.querySelector('[data-preview]').hidden && !document.querySelector('[data-placeholder]').hidden && document.activeElement.matches('input[type="file"]')`));
    await upload('test-results/valid.png');await until(`!document.querySelector('[data-preview]').hidden`);
    await navigate('/a-december-to-remember/');
    check('Fotos não persistem após recarregar',await evaluate(`document.querySelector('[data-preview]').hidden && !Object.values(localStorage).some(v=>v.includes('blob:')||v.includes('base64'))`));

    // Validate XML using the browser's real parser, and CSS via its stylesheet parser.
    const vectorFiles = (await readdir('assets/illustrations')).filter(name=>name.endsWith('.svg'));
    check('SVGs são XML válidos',await evaluate(`Promise.all(${JSON.stringify(vectorFiles)}.map(async name=>{const xml=await(await fetch(new URL('./assets/illustrations/'+name,document.baseURI))).text();return !new DOMParser().parseFromString(xml,'image/svg+xml').querySelector('parsererror')})).then(results=>results.every(Boolean))`));
    check('CSS foi interpretado e fontes carregadas',await evaluate(`document.styleSheets[0].cssRules.length>100 && document.fonts.check('16px "Libre Baskerville"')`));
    const contrastFailures = await evaluate(`(()=>{
      const rgb = color => (color.match(/[\\d.]+/g)||[]).map(Number);
      const mix = (front,back) => {const a=front.length>3?front[3]:1;return front.slice(0,3).map((c,i)=>c*a+back[i]*(1-a))};
      const luminance = color => color.map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
      return [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().height>0&&!el.closest('[aria-hidden="true"]')&&[...el.childNodes].some(node=>node.nodeType===3&&node.textContent.trim())).map(el=>{
        const styles=getComputedStyle(el);let background=[255,255,255];const chain=[];for(let parent=el;parent;parent=parent.parentElement)chain.unshift(parent);
        chain.forEach(parent=>{background=mix(rgb(getComputedStyle(parent).backgroundColor),background)});
        const foreground=mix(rgb(styles.color),background);const a=luminance(foreground),b=luminance(background);const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        const minimum=parseFloat(styles.fontSize)>=24||(parseFloat(styles.fontSize)>=18.66&&Number(styles.fontWeight)>=700)?3:4.5;
        return {element:el.className||el.tagName,text:el.textContent.trim().slice(0,60),ratio:Math.round(ratio*100)/100,minimum};
      }).filter(result=>result.ratio<result.minimum);
    })()`);
    await writeFile('test-results/contrast.json',JSON.stringify(contrastFailures,null,2));
    assert.deepEqual(contrastFailures, [], 'Contraste insuficiente: '+JSON.stringify(contrastFailures));
    check('Contraste AA dos textos sobre as cores de fundo',true);
    await size(1440);await evaluate(`document.querySelector('#chapter-01').scrollIntoView()`);await screenshot('desktop-chapter');
    await size(390);await evaluate(`document.querySelector('#desejos').scrollIntoView()`);await screenshot('mobile-checklist');
    await size(1440);await evaluate(`document.querySelector('#album').scrollIntoView()`);await screenshot('desktop-album');
    await evaluate(`document.querySelector('#letter-toggle').click();document.querySelector('#carta').scrollIntoView()`);await screenshot('desktop-letter');
    await evaluate(`document.querySelector('#letter-toggle').click()`);
    await size(390);await evaluate(`document.querySelector('#chapter-01').scrollIntoView()`);await screenshot('mobile-chapter');
    await evaluate(`document.querySelector('#album').scrollIntoView()`);await screenshot('mobile-album');
    await size(320);await evaluate(`window.scrollTo(0,0)`);await screenshot('mobile-320-cover');
    await evaluate(`document.querySelector('#album').scrollIntoView()`);await screenshot('mobile-320-album');

    await cdp('Emulation.setScriptExecutionDisabled',{value:true});
    await navigate('/a-december-to-remember/');
    check('Sem JavaScript: carta e sete capítulos visíveis, listas utilizáveis',await evaluate(`!document.querySelector('#letter-content').hidden && document.querySelectorAll('.chapter').length===7 && document.querySelectorAll('input[type="checkbox"]').length===30 && document.querySelector('#letter-toggle').hidden`));
    await cdp('Emulation.setScriptExecutionDisabled',{value:false});
    check('Nenhuma exceção JavaScript ou recurso HTTP com erro',errors.length===0 && networkFailures.length===0);
    await writeFile('test-results/report.json',JSON.stringify({checks:reports,browser:browserPath,errors,networkFailures,date:new Date().toISOString()},null,2));
    await send('Browser.close');
  } finally {
    if(ws) ws.close();
    browser.kill();
    await Promise.race([browserExited,new Promise(done=>setTimeout(done,3000))]);
    // The absolute path was checked above; remove only this run's isolated profile.
    await rm(profilePath,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>console.warn('Perfil temporário ainda em uso:', profilePath));
    for(const name of ['valid.png','invalid.txt','broken.png','oversized.png']) await rm(join(root,'test-results',name),{force:true});
    await new Promise(done=>server.close(done));
  }
}
console.log(`\n${reports.length} verificações concluídas.`);

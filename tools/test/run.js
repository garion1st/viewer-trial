// 쓰는 법은 README.md. node run.js <묶음> [시험할 assets 폴더]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const S=process.env.TRIAL_WORK||'/tmp/trial-test',OLD=S+'/apk321/assets',NEW=process.argv[3]||S+'/new/assets',FX=S+'/fx/';
const ONLY=process.argv[2];const U='https://appassets.androidplatform.net/assets/index.html';
const mt={html:'text/html',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'};
let ok=0,ng=0;const T=(n,c,x='')=>{c?ok++:ng++;console.log((c?'OK   ':'FAIL ')+n+(x!==''?' — '+x:''))};
const HEX=['#EDA89B','#E3AE82','#CCB879','#A7C287','#7CC7AD','#6FC7CC','#81C1E2','#9DB9F0','#BEB1EC','#E5A7C3','#BAB9B3'];
const rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
const near=(a,b)=>a===b||(a<11&&b<11&&[1,9].includes(Math.abs(a-b)));
(async()=>{
 const br=await chromium.launch();
 const mk=async(root,w=412,h=915)=>{const c=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,timezoneId:'Asia/Seoul',locale:'ko-KR',hasTouch:true,isMobile:true});
  c.root=root;c.miss=[];c.errs=[];
  await c.route('**/*',r=>{const u=new URL(r.request().url());const f=path.join(c.root,decodeURIComponent(u.pathname).replace(/^\/assets\//,''));
   if(u.host!=='appassets.androidplatform.net'||!fs.existsSync(f)){c.miss.push(r.request().url());return r.fulfill({status:404,body:''})}
   r.fulfill({status:200,contentType:mt[f.split('.').pop()]||'text/plain',body:fs.readFileSync(f)})});
  await c.addInitScript(()=>{window.__rd=[];window.AndroidTrial={setReading:(on,h)=>window.__rd.push([on,h,Date.now()]),getVersion:()=>'시험',setSystemBars(){},checkUpdate(){},changeBackupFolder(){},exitApp(){window.__exited=1},saveBackup(j){window.__saved=j;setTimeout(()=>window.__backupResult(true,''),10)}}});
  const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>c.errs.push(String(e)));p.on('console',m=>{if(m.type()==='error'||/warn/.test(m.type()))c.errs.push(m.text())});return [c,p]};
 const at=(p,t)=>p.clock.setFixedTime(new Date(t+'+09:00'));
 const load=async p=>{await p.goto('about:blank');await p.goto(U);await p.waitForFunction(()=>window.__app&&document.querySelectorAll('#books li,.empty:not(.hide)').length);await p.waitForTimeout(250)};
 const imp=async(p,L)=>{const n=(await metas(p)).length;await p.setInputFiles('#file',L.map(f=>({name:f,mimeType:'application/octet-stream',buffer:fs.readFileSync(FX+f)})));
  for(let i=0;i<60&&(await metas(p)).length<n+L.length;i++)await p.waitForTimeout(100);await p.waitForTimeout(700)};
 const metas=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('viewer',1);q.onsuccess=()=>{const c=q.result.transaction('meta').objectStore('meta').getAll();c.onsuccess=()=>r(c.result)}}));
 const open=async(p,name)=>{const ms=await metas(p),m=ms.find(x=>x.name.includes(name));if(!m)throw Error('책 없음 '+name+' '+JSON.stringify(ms.map(x=>x.name))+p.context().errs.join());await p.evaluate(id=>__app.openBook(id),m.id);await p.waitForFunction(()=>__app.B);await p.waitForTimeout(60)};
 const close=async p=>{await p.evaluate(()=>__app.closeBook());await p.waitForTimeout(60)};
 const look=p=>p.evaluate(()=>{const r=getComputedStyle(document.getElementById('reader')),f=getComputedStyle(document.getElementById('flow'));return{bg:r.backgroundColor,fg:r.color,font:f.fontFamily,wt:f.fontWeight,size:f.fontSize,al:f.textAlign,rc:JSON.parse(localStorage.getItem('readColor')||'null'),set:JSON.parse(localStorage.getItem('set')||'null'),pos:__app.B&&{c:__app.cur.c,o:__app.curOffset()}}});
 const pick=async(p,q)=>{if(!await p.evaluate(()=>document.getElementById('colorBox').open))await p.click('#colorBox summary');await p.click('#sheet '+q)};
 const num=l=>HEX.findIndex(h=>rgb(h)===l.fg)+1;
 const shot=(p,n)=>p.screenshot({path:`${S}/shots/${n}.png`});

 if(ONLY==='1'){console.log('[1] 글꼴');
 const [c,p]=await mk(OLD);await load(p);await imp(p,['겨울밤.txt']);await open(p,'겨울밤');await p.waitForTimeout(800);
  const o=await p.evaluate(()=>[...document.fonts].filter(f=>/Pretendard/.test(f.family)).map(f=>f.status));T('옛 판 재현: 글꼴 안 나옴',o[0]!=='loaded',o.join());await shot(p,'글꼴_옛판');await c.close();
  const [d,q]=await mk(NEW);await load(q);await imp(q,['겨울밤.txt']);await open(q,'겨울밤');await q.waitForTimeout(1200);
  const n=await q.evaluate(()=>[...document.fonts].filter(f=>/Pretendard/.test(f.family)).map(f=>f.status));T('새 판 document.fonts',n[0]==='loaded',n.join());
  const cdp=await d.newCDPSession(q);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#flow p'});
  const pf=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;T('실제로 그린 글꼴',pf.length&&pf.every(f=>/Pretendard/.test(f.familyName)),pf.map(f=>f.familyName+'×'+f.glyphCount).join());
  const l=await look(q);T('배경·굵기·글자색',l.bg===rgb('#1F3028')&&l.wt==='550'&&num(l)===l.rc.today,JSON.stringify([l.bg,l.fg,l.wt,l.rc]));await shot(q,'글꼴_새판');
  T('새 폰 첫 설정은 줄 간격 1.7·왼쪽',l.set.lh===1.7&&l.set.align==='left');T('없는 파일 요청·오류 없음',!d.miss.length&&!d.errs.length,[...d.miss,...d.errs].join('|'));await d.close()}

 if(ONLY==='2'){console.log('[2] PDF');
 const ink=(p)=>p.evaluate(()=>{const c=document.querySelector('#pdfbox canvas'),x=c.getContext('2d').getImageData(0,0,c.width,Math.floor(c.height*.32)).data;let n=0;for(let i=0;i<x.length;i+=4)if(x[i]<128)n++;return n});
 for(const [root,tag] of [[OLD,'옛판'],[NEW,'새판']]){const [c,p]=await mk(root);await load(p);await imp(p,['옛글꼴.pdf','완성형.pdf']);const r={};
  for(const n of ['옛글꼴','완성형']){await open(p,n);await p.waitForSelector('#pdfbox canvas');await p.waitForTimeout(500);r[n]=await ink(p);await shot(p,`PDF_${n}_${tag}`);await close(p)}
  for(const n in r)T(`${tag} ${n}.pdf 한글 자리 먹칠 점`,tag==='옛판'?r[n]===0:r[n]>300,r[n]);
  const th=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('viewer',1);q.onsuccess=()=>{const c=q.result.transaction('files').objectStore('files').getAllKeys();c.onsuccess=()=>r(c.result.filter(k=>/__thumb/.test(k)).length)}}));
  if(tag==='새판'){T('PDF 표지 그림 둘 다 생김',th===2,th);T('새판 없는 파일·오류 없음',!c.miss.length&&!c.errs.length,[...c.miss,...c.errs].slice(0,4).join('|'));
   await open(p,'옛글꼴');await p.evaluate(()=>__app.next());await p.evaluate(()=>__app.next());await p.waitForTimeout(700);await close(p);await load(p);await open(p,'옛글꼴');T('PDF 위치 기억',await p.evaluate(()=>__app.B.page)===2)}
  else console.log('     옛판 오류:',c.errs.slice(0,2).join('|').slice(0,200));await c.close()}

 }
 if(ONLY==='3'){console.log('[3] 돌리기');
 const [c,p]=await mk(NEW);await at(p,'2027-01-10T12:00:00');await load(p);await imp(p,['겨울밤.txt','시험소설 1권.epub']);
  T('책을 안 열면 안 뽑음',(await look(p)).rc===null);
  const seq=[];let bad=0,forced=0;
  for(let i=0;i<44;i++){const d=new Date(Date.UTC(2027,0,10+i)).toISOString().slice(0,10);await at(p,d+'T12:00:00');const before=(await look(p)).rc;await open(p,'겨울밤');const l=await look(p);if(num(l)!==l.rc.today||l.rc.day!==d)bad++;
   if(before){const left=before.left.length?before.left:[...Array(11)].map((_,k)=>k+1);if(near(before.today,l.rc.today)){left.some(x=>!near(x,before.today))?bad++:forced++}}
   seq.push(l.rc.today);await close(p)}
  const cyc=[0,1,2,3].map(k=>new Set(seq.slice(k*11,k*11+11)).size);T('44일: 바퀴마다 열한 색 한 번씩',cyc.every(x=>x===11),seq.join(' '));T('바퀴 바뀔 때 같은 색·옆 색 아님',[11,22,33].every(k=>!near(seq[k],seq[k-1])));T('피할 수 있는데 이어진 날 0',bad===0,'어쩔 수 없이 이웃이 온 날 '+forced);

  await at(p,'2027-03-01T03:59:59');await open(p,'겨울밤');let a=await look(p);T('새벽 3시 59분은 전날',a.rc.day==='2027-02-28',a.rc.day);
  await at(p,'2027-03-01T04:00:00');await p.evaluate(()=>__app.next());await p.evaluate(()=>{window.__setSheet()});await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="size"][data-d="1"]');let b=await look(p);T('읽는 도중 4시: 안 바뀜(쪽 넘김·설정 포함)',b.fg===a.fg&&b.rc.day==='2027-02-28'&&b.size==='20px');
  await p.click('#sheet [data-close]');await close(p);await open(p,'시험소설');b=await look(p);T('4시 뒤 새로 열면 바뀜',b.rc.day==='2027-03-01'&&b.fg!==a.fg);
  await close(p);await open(p,'겨울밤');T('같은 날 다른 책도 같은 색',(await look(p)).fg===b.fg);
  const ep=await (async()=>{await close(p);await open(p,'시험소설');return p.evaluate(()=>['#flow font','#flow td'].map(s=>{const e=getComputedStyle(document.querySelector(s));return e.color+'/'+e.backgroundColor}))})();T('책이 적어 둔 검은 글자·흰 칸이 칠판에 안 묻힘',ep.every(x=>x===b.fg+'/rgba(0, 0, 0, 0)'),ep.join(' '));
  await close(p);const left=(await look(p)).rc.left.length;await at(p,'2027-03-09T09:00:00');await load(p);T('쉬는 동안·앱만 켜면 안 뽑음',(await look(p)).rc.day==='2027-03-01');
  await open(p,'겨울밤');let r=await look(p);T('여드레 쉰 뒤 한 색만 씀',r.rc.day==='2027-03-09'&&r.rc.left.length===(left||11)-1,left+'→'+r.rc.left.length);

  console.log('\n[4] 고정');
  await p.evaluate(()=>window.__setSheet());const fx=r.rc.today===5?8:5;await pick(p,`[data-fix="${fx}"]`);let f=await look(p);T('고정하면 바로 그 색',num(f)===fx&&f.rc.today===r.rc.today,'고정 '+fx+', 뽑힌 색 '+f.rc.today);await p.waitForTimeout(1600);await shot(p,'보기설정');
  await p.click('#sheet [data-close]');await close(p);await at(p,'2027-03-10T09:00:00');await open(p,'겨울밤');f=await look(p);T('고정 중에도 뒤에서 뽑음',num(f)===fx&&f.rc.day==='2027-03-10'&&f.rc.today!==r.rc.today);
  await load(p);await p.waitForFunction(()=>__app.B,null,{timeout:8000});T('껐다 켜도 고정 유지·읽던 책 이어짐',num(await look(p))===fx);
  await p.evaluate(()=>window.__setSheet());await pick(p,'[data-fix="0"]');const g=await look(p);T('풀면 오늘 뽑힌 색이 바로',num(g)===f.rc.today&&g.rc.fix===0);

  console.log('\n[5] 백업·되살리기');
  await pick(p,'[data-fix="9"]');await p.click('#sheet [data-close]');await close(p);
  await p.evaluate(()=>{localStorage.setItem('libCols','4')});await p.evaluate(()=>__trialBackup('manual'));const bk=await p.evaluate(()=>window.__saved);const J=JSON.parse(bk),st=(await look(p)).rc;
  T('백업에 남은 색·오늘 색·날짜·고정',JSON.stringify(J.readColor)===JSON.stringify(st),JSON.stringify(J.readColor));T('백업 settings에 옛 색 칸 없음',!('bg'in J.settings)&&!('fg'in J.settings)&&!('theme'in J.settings));
  fs.writeFileSync(S+'/tmp/new.json',bk);
  const [c2,q]=await mk(NEW);await at(q,'2027-03-10T20:00:00');await load(q);await q.setInputFiles('#restoreFile',S+'/tmp/new.json');await q.waitForTimeout(500);let n=await look(q);T('새 폰에 되살리기: 색 상태 그대로',JSON.stringify(n.rc)===JSON.stringify(st)&&n.set.size===20);
  await imp(q,['겨울밤.txt']);await open(q,'겨울밤');n=await look(q);T('되살린 뒤 같은 날은 다시 안 뽑음, 위치도 돌아옴',n.rc.today===st.today&&num(n)===9&&n.pos.o>0,JSON.stringify(n.pos));await c2.close();await c.close()}

 if(ONLY==='6a'||ONLY==='6b'){console.log('[6] 3.2.1(잎새) → 새 판');
 const touched=ONLY==='6a';const [c,p]=await mk(OLD);await at(p,'2027-01-02T12:00:00');
  await load(p);if(!touched){await p.evaluate(()=>localStorage.setItem('set',JSON.stringify({font:3,theme:1,size:22,lh:1.9,mx:24,my:28,wt:400,bg:null,fg:null,align:'justify'})));await load(p)}
  await imp(p,['겨울밤.txt','시험소설 1권.epub','시험소설 2권.epub','옛글꼴.pdf']);
  if(touched){await p.evaluate(()=>window.__setSheet());await p.click('[data-pre=slot1]');await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="size"][data-d="1"]');await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="lh"][data-d="0.1"]');await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="mx"][data-d="4"]');await p.click('#sheet [data-close]')}
  await p.evaluate(()=>{const o=[...document.querySelectorAll('#books [data-drag]')].map(x=>x.dataset.drag).reverse();localStorage.setItem('libOrder',JSON.stringify(o));localStorage.setItem('sort','"manual"')});await load(p);
  await open(p,'겨울밤');for(let i=0;i<9;i++)await p.evaluate(()=>__app.next());await p.waitForTimeout(900);const o=await look(p),sl=await p.evaluate(()=>document.getElementById('flow').style.lineHeight);await close(p);await p.waitForTimeout(300);
  const ob=await p.evaluate(async()=>{await __trialBackup('manual');return window.__saved});fs.writeFileSync(S+'/tmp/old.json',ob);
  await load(p);const TH=()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('viewer',1);q.onsuccess=()=>{const s=q.result.transaction('files').objectStore('files'),c=s.getAllKeys();c.onsuccess=()=>{const g=s.get(c.result.find(k=>/__thumb/.test(k)));g.onsuccess=()=>r(String(g.result).length)}}}));const th0=await TH();const order=await p.evaluate(()=>[...document.querySelectorAll('#books .t')].map(x=>x.textContent)),pos0=(await metas(p)).find(m=>m.name==='겨울밤').pos;
  console.log('     옛 폰의 colorUnified 저장값:',await p.evaluate(()=>JSON.parse(localStorage.getItem('set')||'{}').colorUnified));const t=touched?'설정을 만진 폰':'설정을 안 만진 폰(옛값 저장)';T(t+': 옛 판은 잎새였음',o.bg===rgb('#d3dccd'));
  c.root=NEW;await load(p);await p.waitForTimeout(1500);console.log('     옛 판에서 만든 PDF 표지 크기(글자 수):',th0,'→ 새 판',await TH());const order2=await p.evaluate(()=>[...document.querySelectorAll('#books .t')].map(x=>x.textContent));T(t+': 책장 순서 그대로',order.length&&order.join()===order2.join(),order2.join(' / '));
  await open(p,'겨울밤');await p.waitForTimeout(1200);const n=await look(p),nl=await p.evaluate(()=>document.getElementById('flow').style.lineHeight);
  T(t+': 칠판으로',n.bg===rgb('#1F3028')&&num(n)===n.rc.today);T(t+': 크기·줄 간격·정렬·여백 그대로',n.size===o.size&&nl===sl&&n.al===o.al&&(!touched||['size','lh','mx','my','align'].every(k=>n.set[k]===o.set[k])),[o.size,sl,o.al,'→',n.size,nl,n.al].join(' '));
  const pos1=(await metas(p)).find(m=>m.name==='겨울밤').pos,co=await p.evaluate(()=>({c:__app.cur.c,o:__app.cur.o,cnt:__app.pageMap&&__app.pageMap.total}));T(t+': 위치 그대로',JSON.stringify(pos0)===JSON.stringify(pos1)&&co.o===pos0.o&&n.pos.o<=pos0.o,JSON.stringify([pos0,co,n.pos]));
  if(touched){await shot(p,'독서화면');
   await p.evaluate(()=>{window.__setSheet()});await pick(p,'[data-fix="7"]');await p.click('#sheet [data-close]');const before=await look(p);await close(p);
   await p.setInputFiles('#restoreFile',S+'/tmp/old.json');await p.waitForTimeout(500);await open(p,'겨울밤');const a=await look(p);T('옛 백업(잎새) 되살리기: 옛 색 안 돌아옴, 색 상태 유지',a.bg===rgb('#1F3028')&&num(a)===7&&JSON.stringify(a.rc)===JSON.stringify(before.rc)&&!a.set.bg);await close(p);
   const v=JSON.parse(ob);Object.assign(v.settings,{bg:'#000000',fg:'#c9ced6',theme:3,font:3,wt:400,size:24,lh:2,align:'justify'});delete v.settings.colorUnified;fs.writeFileSync(S+'/tmp/older.json',JSON.stringify(v));
   await p.setInputFiles('#restoreFile',S+'/tmp/older.json');await p.waitForTimeout(500);await open(p,'겨울밤');const e=await look(p);T('더 옛 백업(다른 색·글꼴): 칠판·Pretendard 유지, 크기·줄 간격은 백업 것',e.bg===rgb('#1F3028')&&/Pretendard/.test(e.font)&&e.wt==='550'&&e.size==='24px'&&e.set.lh===2,[e.size,e.set.lh,e.al].join(' '));
   await load(p);await p.waitForFunction(()=>__app.B,null,{timeout:8000});const e2=await look(p);T('다시 켜도 그대로',e2.size==='24px'&&e2.set.lh===2&&e2.bg===rgb('#1F3028'));
   for(const bad of ['"x"','{"left":[99,"a",3,3],"today":50,"day":5,"fix":-1}','[]']){await p.evaluate(b=>{localStorage.setItem('readColor',b);localStorage.setItem('reading','null')},bad);await load(p);await open(p,'겨울밤');const z=await look(p);T('망가진 색 값에도 열림 '+bad.slice(0,20),num(z)>0&&num(z)===z.rc.today);await close(p)}
   await open(p,'겨울밤');await p.touchscreen.tap(206,450);await p.waitForTimeout(80);await p.touchscreen.tap(206,450);await p.waitForTimeout(500);T('메뉴에 색 바꾸기 단추 없음',await p.evaluate(()=>!document.getElementById('readThemeBtn')&&!document.getElementById('mbot').classList.contains('hide')));await shot(p,'독서메뉴');
   T('메뉴에서 뒤로가기 전 책 열림',await p.evaluate(()=>!!__app.B));await p.evaluate(()=>__trialBack());await p.evaluate(()=>__trialBack());T('뒤로가기: 메뉴→책장',await p.evaluate(()=>!__app.B&&!document.getElementById('lib').classList.contains('hide')));await p.waitForTimeout(300);await shot(p,'책장');
   await p.locator('#books [data-id]').filter({hasText:'겨울밤'}).first().tap();await p.waitForFunction(()=>__app.B,null,{timeout:5000});T('책장에서 눌러 열기',await p.evaluate(()=>__app.B.meta.name)==='겨울밤');await close(p);
   T('열 수·출석 그대로',await p.evaluate(()=>!!localStorage.getItem('attendDays')&&document.querySelectorAll('#books li').length>=3));}
  T(t+': 없는 파일·오류 없음',c.miss.every(u=>/assets\/fonts\/Pretendard/.test(u))&&!c.errs.filter(x=>!/404|requestFullscreen/.test(x)).length,c.errs.filter(x=>!/404|requestFullscreen/.test(x)).join('|'));await c.close()}
 if(ONLY==='8'){const shots8={};for(const w of [360,412])for(const z of [1,1.15,1.3,1.5,2]){const [c,p]=await mk(NEW,w,w===360?800:915);await load(p);await imp(p,['겨울밤.txt']);await open(p,'겨울밤');await p.evaluate(()=>window.__setSheet());
   const o=await p.evaluate(()=>document.getElementById('colorBox').open);if(z===1){T(w+': 처음엔 접힘',!o);await p.waitForTimeout(900);await shot(p,'설정_접음_'+w)}
   await pick(p,'[data-fix="5"]');const open2=await p.evaluate(()=>document.getElementById('colorBox').open);if(z===1)T(w+': 색을 골라도 안 접힘',open2);
   const r=await p.evaluate(z=>{const sh=document.getElementById('sheet');const L=[...sh.querySelectorAll('*')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);L.forEach(([e,f])=>e.style.setProperty('font-size',f*z+'px','important'));
    const b=[...sh.querySelectorAll('.colorGrid button')].map(e=>{const R=e.getBoundingClientRect();let out=0;for(const k of e.children){const g=document.createRange();g.selectNodeContents(k);for(const q of g.getClientRects())if(q.left<R.left+1||q.right>R.right-1||q.top<R.top||q.bottom>R.bottom)out++}return{x:Math.round(R.left),y:Math.round(R.top),w:Math.round(R.width*10)/10,out}});
    return{n:b.length,cols:new Set(b.map(x=>x.x)).size,rows:new Set(b.map(x=>x.y)).size,ws:[...new Set(b.map(x=>x.w))],out:b.reduce((a,x)=>a+x.out,0),sx:sh.scrollWidth-sh.clientWidth}},z);
   T(`${w}px 글자 ${z}배: 3칸 4줄, 같은 너비, 안 넘침`,r.n===12&&r.cols===3&&r.rows===4&&Math.max(...r.ws)-Math.min(...r.ws)<.3&&!r.out&&r.sx<=0,JSON.stringify(r));
   if(z===1||z===2){await p.waitForTimeout(1600);await shot(p,`설정_폄_${w}_${z}`)}
   if(z===1){await p.click('#sheet [data-close]');await p.evaluate(()=>window.__setSheet());T(w+': 닫았다 다시 열면 접힘',await p.evaluate(()=>!document.getElementById('colorBox').open));
    await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="size"][data-d="1"]');T(w+': 글자 조정 값을 연달아 눌러도 안 접힘',await p.evaluate(()=>{for(let i=0;i<3;i++)document.querySelector('#sheet [data-step="lh"][data-d="0.1"]').click();const r=document.querySelector('#sheet [data-r=mx]');r.value=28;r.dispatchEvent(new Event('change'));return document.getElementById('textBox').open}))}
   await c.close()}}
 const scan=(p,n)=>p.evaluate(n=>{const P=c=>{const m=c.match(/[\d.]+/g).map(Number);return[m[0],m[1],m[2],m[3]??1]};const L=c=>{const v=c.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};const out=[];let cnt=0;
   const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;const sheet=document.getElementById('sheet'),so=!sheet.classList.contains('hide');
   while(t=w.nextNode()){if(!t.data.trim())continue;const e=t.parentElement;if(/SCRIPT|STYLE|TITLE/.test(e.tagName)||!e.checkVisibility())continue;if(so&&!sheet.contains(e))continue;if(e.closest('.coverWrap'))continue;
    const g=document.createRange();g.selectNodeContents(t);const r=g.getBoundingClientRect();if(!r.width||(r.bottom<0||r.top>innerHeight)&&!e.closest('#lib,#sheet'))continue;cnt++;
    let a=[],x=e;while(x){const b=P(getComputedStyle(x).backgroundColor);if(b[3]>0)a.push(b);if(b[3]>=1)break;x=x.parentElement}let bg=a.length&&a[a.length-1][3]>=1?a.pop():[32,44,64,1];for(const b of a.reverse())bg=bg.map((v,i)=>i<3?v*(1-b[3])+b[i]*b[3]:1);
    const f=P(getComputedStyle(e).color),A=L(f)+.05,B=L(bg)+.05,c=Math.max(A,B)/Math.min(A,B);if(c<4.5&&!(f[0]===255&&bg[0]===232&&bg[1]===130))out.push(t.data.trim().slice(0,12)+' '+c.toFixed(1))}
   return{n,cnt,low:[...new Set(out)]}},n);
 const over=p=>p.evaluate(()=>{const L=document.getElementById('lib');return L.scrollWidth-L.clientWidth});
 if(ONLY==='9a'||ONLY==='9b'){const w=ONLY==='9a'?360:412;const [c,p]=await mk(S+'/apk322/assets',w,w===360?800:915);await at(p,'2027-01-02T12:00:00');await load(p);await imp(p,['겨울밤.txt','시험소설 1권.epub','시험소설 2권.epub','옛글꼴.pdf']);
  await p.evaluate(()=>window.__setSheet());await pick(p,'[data-fix="6"]');await p.click('#sheet details:not(#colorBox) summary');await p.click('#sheet [data-step="size"][data-d="1"]');await p.click('#sheet [data-close]');await open(p,'겨울밤');for(let i=0;i<5;i++)await p.evaluate(()=>__app.next());await p.waitForTimeout(900);const o=await look(p);await close(p);await p.waitForTimeout(300);const pos=(await metas(p)).find(m=>m.name==='겨울밤').pos;
  c.root=NEW;await load(p);await open(p,'겨울밤');const n=await look(p);T(w+': 3.2.2에서 올려도 독서 화면·설정·위치·색 그대로',['bg','fg','font','wt','size','al'].every(k=>n[k]===o[k])&&JSON.stringify([n.rc,n.set])===JSON.stringify([o.rc,o.set])&&JSON.stringify(pos)===JSON.stringify((await metas(p)).find(m=>m.name==='겨울밤').pos)&&JSON.stringify(n.pos)===JSON.stringify(o.pos));await close(p);
  const R=[],sc=async n=>{R.push(await scan(p,n));const v=await over(p);if(v>0)T(n+' 가로 넘침',false,v)};const tab=t=>p.click(`#botnav [data-tab="${t}"]`),quiet=()=>p.waitForTimeout(1700);
  const page=()=>p.evaluate(()=>document.getElementById('my').dataset.page),back=()=>p.evaluate(()=>__trialBack());
  await p.evaluate(()=>__trialBackup('manual'));await quiet();await sc('책장');await shot(p,`n_책장_${w}`);await p.evaluate(()=>{const o=localStorage.libOrder;__libSort='manual';__refreshLib()});await p.waitForTimeout(300);await shot(p,`n_책장_순서_${w}`);await p.evaluate(()=>{__libSort='recent';__refreshLib()});await p.waitForTimeout(200);
  const lg=await p.evaluate(()=>{const a=document.getElementById('libLegend').getBoundingClientRect(),sp=[...document.querySelectorAll('#libLegend span')].map(x=>x.getBoundingClientRect()),b=document.getElementById('searchBtn').getBoundingClientRect();return{끝:Math.round(sp[2].right),단추:Math.round(b.left),겹침:sp[1].left<sp[0].right-.5||sp[2].left<sp[1].right-.5||sp[2].right>b.left}});console.log('     '+w+' 범례:',JSON.stringify(lg));
  T(w+': 세 탭에 큰 제목 없음, 책장 단추는 있음',await p.evaluate(()=>!document.querySelector('#hNorm h1,#my h1,#attendPage h1')&&['searchBtn','moveBtn','selBtn'].every(i=>document.getElementById(i).checkVisibility())));
  await p.click('#moveBtn');await sc('순서');await p.click('#moveBtn');await p.click('#selBtn');await p.click('#selAll');await p.waitForTimeout(200);await sc('선택');await shot(p,`n_선택_${w}`);await p.click('[data-sa=reset]');await p.waitForTimeout(200);await sc('확인창-처음');await p.click('[data-cf=cancel]');await p.click('[data-sa=del]');await p.waitForTimeout(300);await sc('확인창-삭제');await shot(p,`n_확인창_${w}`);await p.click('[data-cf=cancel]');await p.click('#selCancel');
  await p.click('#searchBtn');await p.fill('#q','없는책');await p.waitForTimeout(200);await sc('검색 빈 결과');await p.fill('#q','');await p.click('#searchBtn');await p.locator('#books [data-grp]').first().tap();await p.waitForTimeout(300);await sc('시리즈 안');await shot(p,`n_시리즈_${w}`);await p.click('#seriesBack');
  const id=(await metas(p)).find(m=>m.name==='겨울밤').id;const bx=await p.locator(`#books [data-id="${id}"]`).first().boundingBox();await p.mouse.move(bx.x+30,bx.y+40);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(200);await sc('책 메뉴');await p.click('[data-act=series]');await sc('시리즈 지정');await p.click('#sheet [data-close]');
  await tab('home');await p.waitForTimeout(900);await sc('홈');await shot(p,`n_홈_${w}`);const h=await p.evaluate(()=>{const L=document.getElementById('lib'),i=document.getElementById('homeAnim').getBoundingClientRect(),s=document.querySelector('#home svg').getBoundingClientRect(),n=document.getElementById('botnav').getBoundingClientRect();return{그림높이:i.height,기대:innerHeight-310,그림끝:i.bottom,막대:n.top,제목:[s.width,s.height].map(Math.round),굴림:L.scrollHeight-L.clientHeight,lab:document.querySelector('#home svg').getAttribute('aria-label')}});T(w+': 홈 그림 크기 그대로·막대에 안 가림·안 굴러감',Math.abs(h.그림높이-h.기대)<1&&h.그림끝<=h.막대&&h.굴림<=0&&h.lab==='귤이의 책방',JSON.stringify(h));
  await tab('attend');await p.waitForTimeout(300);await sc('출석부');await shot(p,`n_출석부_${w}`);
  await tab('my');await p.waitForTimeout(500);await sc('설정');await shot(p,`n_설정_${w}`);const ro=await p.evaluate(()=>[...document.querySelectorAll('[data-p=root]>button')].map(b=>b.innerText.replace(/\s+/g,' ')));T(w+': 첫 화면 넷',ro.length===4&&/^앱 정보 v시험/.test(ro[0])&&/^보기 설정/.test(ro[1])&&/^책 가져오기$/.test(ro[2])&&/^백업 마지막 백업 1-2 /.test(ro[3])&&await p.evaluate(()=>{const n=document.getElementById('botnav').getBoundingClientRect().top,i=document.querySelector('#my>img').getBoundingClientRect();return[...document.querySelectorAll('[data-p=root]>button')].filter(b=>b.getBoundingClientRect().bottom<=n).length===3&&Math.abs(i.height-(innerHeight-300))<1}),ro.join(' | '));
  await p.evaluate(()=>{const L=document.getElementById('lib');L.scrollTop=L.scrollHeight});await p.waitForTimeout(150);await shot(p,`n_설정_아래_${w}`);const top0=await p.evaluate(()=>document.getElementById('lib').scrollTop);
  const fc=p.waitForEvent('filechooser',{timeout:3000});await p.click('#myImport');T(w+': 책 가져오기 바로 열림',!!await fc);
  const go=async(x,n)=>{await p.click(`#my .myP:not(.hide) [data-to="${x}"]:not(.myBack)`);await p.waitForTimeout(250);await sc('설정>'+n);await shot(p,`n_설정_${n}_${w}`);return page()};
  await go('view','보기설정');await go('color','독서색');await p.click('#myColor [data-fix="3"]');let l=await look(p);T(w+': 설정 탭에서 색 고정',l.rc.fix===3);await p.click('#myColor [data-fix="0"]');await p.click('#myColor [data-fix="6"]');await quiet();
  const chips=await p.evaluate(()=>{const b=[...document.querySelectorAll('#myColor button')].map(x=>x.getBoundingClientRect());return[new Set(b.map(x=>Math.round(x.left))).size,new Set(b.map(x=>Math.round(x.top))).size]});T(w+': 색 3칸 4줄',chips.join()==='3,4');
  T(w+': 뒤로가기 한 단계',await back()&&await page()==='view');T(w+': 지금 상태 표시',(await p.textContent('#myColorRow'))==='청록색 고정');
  await go('text','글자조정');const s0=(await look(p)).set;for(const q of ['size','lh','mx','my'])await p.click(`#myText [data-step="${q}"][data-d^="-"]`);await p.click('#myText [data-al=justify]');l=await look(p);T(w+': 글자 조정 다섯 가지 다 됨·그 자리에 머묾',l.set.size===s0.size-1&&Math.abs(l.set.lh-(s0.lh-.1))<.01&&l.set.mx===s0.mx-4&&l.set.my===s0.my-4&&l.set.align==='justify'&&await page()==='text');
  await p.click('#my .myP:not(.hide) .myBack');await go('cols','책장열수');await p.click('[data-cols="4"]');T(w+': 열 수 바뀜·표시 맞음',await p.evaluate(()=>localStorage.libCols==='4'&&document.querySelectorAll('#myCols .on').length===1&&document.querySelector('#myCols .on').dataset.cols==='4'&&/repeat\(4|(\S+px ?){4}/.test(document.getElementById('books').style.gridTemplateColumns)));await back();T(w+': 열 수 줄',(await p.textContent('#myColsRow'))==='4열');
  await back();T(w+': 첫 화면으로, 보던 자리로',await page()==='root'&&Math.abs(await p.evaluate(()=>document.getElementById('lib').scrollTop)-top0)<2);
  await go('backup','백업');await p.evaluate(()=>{window.__saved=null});await p.click('#myBackupNow');await p.waitForTimeout(200);const bk=await p.evaluate(()=>window.__saved);T(w+': 지금 백업',!!bk);const J=JSON.parse(bk);J.libCols='2';fs.writeFileSync(S+`/tmp/r${w}.json`,JSON.stringify(J));
  const rc=p.waitForEvent('filechooser',{timeout:3000});await p.click('#myRestore');await(await rc).setFiles(S+`/tmp/r${w}.json`);await p.waitForTimeout(500);T(w+': 되살리기 뒤 열 수 표시도 맞음',(await p.textContent('#myColsRow'))==='2열'&&await p.evaluate(()=>document.querySelector('#myCols .on').dataset.cols==='2'));
  await p.evaluate(()=>{AndroidTrial.changeBackupFolder=()=>window.__f=1;AndroidTrial.checkUpdate=()=>window.__u=1});await p.click('#myBackupDir');T(w+': 폴더 바꾸기',await p.evaluate(()=>window.__f===1));
  await p.evaluate(()=>window.__backupResult(false,'쓰기 실패'));await back();T(w+': 백업 실패도 첫 화면에 보임',/백업 실패: 쓰기 실패/.test(await p.textContent('#mySyncRow')));
  await quiet();await quiet();await go('app','앱정보');T(w+': 서재 정보·판 번호',/책 4권/.test(await p.textContent('#myLib'))&&/v시험/.test(await p.textContent('#myUpd')));await p.click('#myUpd');await p.waitForTimeout(200);await sc('확인창-업데이트');await p.click('[data-cf=ok]');await p.waitForTimeout(100);T(w+': 업데이트 확인',await p.evaluate(()=>window.__u===1));
  await p.click('#myGreet');T(w+': 배너 다시 보기',await p.evaluate(()=>!document.body.classList.contains('tab-my')&&document.getElementById('greet').checkVisibility()));await tab('my');T(w+': 탭을 다시 열면 첫 화면',await page()==='root');
  await back();T(w+': 설정 첫 화면에서 뒤로 → 홈',await p.evaluate(()=>document.body.classList.contains('tab-home')));await quiet();await back();await p.waitForTimeout(200);await sc('나가기창');await shot(p,`n_나가기_${w}`);await p.click('[data-cf=cancel]');
  await tab('shelf');await open(p,'시험소설');await p.evaluate(()=>document.getElementById('bmBtn').click());await p.evaluate(()=>window.__setSheet());T(w+': 독서 중 보기 설정은 바로 창으로',await p.evaluate(()=>document.querySelectorAll('#sheet details').length===2&&!document.querySelector('#sheet [data-cols]')));await p.evaluate(()=>document.querySelectorAll('#sheet details').forEach(d=>d.open=true));await sc('독서 중 보기 설정');
  await p.click('#sheet [data-close]');await p.evaluate(()=>document.getElementById('bmListBtn').click());await p.waitForTimeout(200);await sc('책갈피 목록');await p.evaluate(()=>document.querySelector('#sheet [data-ren]')?.click());await sc('책갈피 이름');await p.evaluate(()=>__trialBack());await p.evaluate(()=>document.getElementById('tocBtn').click());await sc('목차');await p.evaluate(()=>__trialBack());await p.evaluate(()=>document.getElementById('pgbtn').click());await sc('페이지 이동');await p.evaluate(()=>__trialBack());
  await p.evaluate(()=>{for(const i of ['mtop','mbot','ttsbar','ttsPill'])document.getElementById(i).classList.remove('hide')});const keep=['mtop','mbot','ttsbar','ttsPill'];const tr=await scan(p,'독서 메뉴·읽어주기');R.push(tr);await shot(p,`n_읽어주기_${w}`);
  const low=R.filter(r=>r.low.length);console.log('     화면 '+R.length+'곳, 글자 '+R.reduce((a,r)=>a+r.cnt,0)+'개. 대비 4.5 미만:',low.map(r=>r.n+'['+r.low.join(', ')+']').join(' ')||'없음');T(w+': 3배도 안 되게 묻힌 글자 없음',!R.some(r=>r.low.some(x=>+x.split(' ').pop()<3)),R.flatMap(r=>r.low.filter(x=>+x.split(' ').pop()<3).map(x=>r.n+':'+x)).join(', '));
  T(w+': 오류 없음',!c.errs.filter(x=>!/404|requestFullscreen/.test(x)).length&&!c.miss.length,c.errs.join('|'));await c.close()}
 if(ONLY==='10'){const [c,p]=await mk(S+'/apk323/assets');await c.addInitScript(()=>{window.__rf=0;const o=Element.prototype.requestFullscreen;Element.prototype.requestFullscreen=function(){window.__rf++;return o.call(this)}});await at(p,'2027-01-02T21:00:00');await load(p);await imp(p,['겨울밤.txt','시험소설 1권.epub','시험소설 2권.epub','옛글꼴.pdf']);
  await p.evaluate(()=>localStorage.setItem('fs','false'));await open(p,'겨울밤');for(let i=0;i<7;i++)await p.evaluate(()=>__app.next());await p.waitForTimeout(900);const o=await look(p);await p.evaluate(()=>__app.closeBook());await p.waitForTimeout(300);
  c.root=NEW;await load(p);const rd=()=>p.evaluate(()=>window.__rd.length?window.__rd.at(-1).slice(0,2).join():'없음');const cls=()=>p.evaluate(()=>[getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.body).backgroundColor]);
  T('책장에서는 전체화면 아님',!/^true/.test(await rd()),await rd());
  await p.locator('#books [data-id]').filter({hasText:'겨울밤'}).first().tap();await p.waitForFunction(()=>__app.B);await p.waitForTimeout(300);const n=await look(p);
  T('fs=false로 꺼 둔 폰도 전체화면 켬',await rd()==='true,#1F3028',await rd());T('바탕까지 독서 배경색',(await cls()).every(x=>x===rgb('#1F3028')));T('읽던 위치·색·설정 그대로',JSON.stringify([n.rc,n.set])===JSON.stringify([o.rc,o.set])&&(await p.evaluate(()=>__app.cur.o))===o.pos.o||Math.abs((await p.evaluate(()=>__app.cur.o))-o.pos.o)<300,JSON.stringify([o.pos,await p.evaluate(()=>({c:__app.cur.c,o:__app.cur.o}))]));
  T('시간·배터리 줄 보임, 글자와 안 겹침',await p.evaluate(()=>{const s=document.getElementById('sbar'),f=document.getElementById('flow');return s.checkVisibility()&&document.getElementById('sTime').textContent&&f.getBoundingClientRect().top>=s.getBoundingClientRect().bottom}));
  // 막대가 숨겨져 화면이 커지거나 돌아가도 자리 유지
  const o0=await p.evaluate(()=>__app.cur.o);await p.setViewportSize({width:412,height:963});await p.waitForTimeout(500);const o1=await p.evaluate(()=>[__app.cur.o,__app.curOffset()]);await p.setViewportSize({width:915,height:412});await p.waitForTimeout(500);await p.setViewportSize({width:412,height:915});await p.waitForTimeout(500);const o2=await p.evaluate(()=>__app.cur.o);T('화면 크기·회전 바뀌어도 자리 유지',o0===o1[0]&&o1[1]<=o0&&o0===o2,[o0,...o1,o2].join());
  // 꾹 누르기
  const cnt=()=>p.evaluate(()=>window.__rd.length);const c0=await cnt(),pg=await p.evaluate(()=>__app.cur.p);await p.mouse.move(206,450);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(200);T('꾹 눌러도 책 그대로',await p.evaluate(()=>!!__app.B)&&await p.evaluate(()=>__app.cur.p)===pg&&await cnt()===c0);
  // 뒤로가기 한 단계씩
  const back=()=>p.evaluate(()=>__trialBack());await p.waitForTimeout(400);await p.touchscreen.tap(206,450);await p.waitForTimeout(80);await p.touchscreen.tap(206,450);await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('setBtn').click());await p.waitForTimeout(100);
  const st=()=>p.evaluate(()=>[!document.getElementById('sheet').classList.contains('hide'),!document.getElementById('mbot').classList.contains('hide'),!!__app.B].map(Number).join(''));const sq=[await st()];for(let i=0;i<3;i++){await back();await p.waitForTimeout(150);sq.push(await st()+(await rd()).slice(0,1))}T('뒤로가기: 창→메뉴→책→책장',sq.join(' ')==='111 011t 001t 000f',sq.join(' '));
  T('닫으면 막대·바탕 밤남색으로',await rd()==='false,#1F3028'&&(await cls()).every(x=>x===rgb('#202C40'))&&await p.evaluate(()=>!document.getElementById('lib').classList.contains('hide')));
  // 저절로 열림
  await open(p,'시험소설 1');await load(p);await p.waitForFunction(()=>__app.B,null,{timeout:8000});T('앱을 켜 저절로 열린 책도 전체화면',await rd()==='true,#1F3028');T('웹 전체화면 요청은 안 씀',await p.evaluate(()=>window.__rf)===0);
  // 다음 권
  const r0=await cnt();await p.evaluate(()=>{const b=document.createElement('i')});const id2=(await metas(p)).find(m=>m.name==='시험소설 2권').id;await p.evaluate(i=>__app.openBook(i),id2);await p.waitForFunction(()=>__app.B?.meta.name==='시험소설 2권');T('다음 권으로 가도 전체화면 안 풀림',await p.evaluate(k=>window.__rd.slice(k).every(x=>x[0]),r0));await close(p);
  // 못 여는 책
  await p.evaluate(()=>__app.openBook('없는것'));await p.waitForTimeout(300);T('없는 책이면 풀림',/^false/.test(await rd()));await p.setInputFiles('#file',{name:'깨진책.epub',mimeType:'application/octet-stream',buffer:Buffer.from('abc')});await p.waitForTimeout(900);const bid=(await metas(p)).find(m=>m.name==='깨진책').id;c.errs.length=0;await p.evaluate(i=>__app.openBook(i),bid);await p.waitForTimeout(600);T('깨진 책이면 책장으로, 풀림',/^false/.test(await rd())&&await p.evaluate(()=>!__app.B&&!document.documentElement.classList.contains('reading')));
  await open(p,'옛글꼴');T('PDF도 전체화면',/^true/.test(await rd()));await p.waitForTimeout(400);await shot(p,'r_PDF');await close(p);await open(p,'겨울밤');await p.waitForTimeout(2000);await shot(p,'r_읽기');await close(p);
  // 앱 정보 그림
  await p.click('#botnav [data-tab="my"]');const im=()=>p.evaluate(()=>[...document.querySelectorAll('#my>img')].filter(x=>x.checkVisibility()).map(x=>x.getAttribute('src')+' '+Math.round(x.getBoundingClientRect().height-innerHeight)+' '+(x.complete&&x.naturalWidth>0)).join('|'));const a=await im();await p.click('[data-p=root] [data-to=app]');await p.waitForTimeout(400);const a2=await im();const fit=await p.evaluate(()=>{const i=document.getElementById('appImg'),r=i.getBoundingClientRect(),q=document.querySelector('[data-p=app]').getBoundingClientRect();return{w:r.width,h:r.height,gap:r.top-q.bottom,ok:i.naturalWidth===900&&i.naturalHeight===1200&&Math.abs(r.width/r.height-.75)<.005&&r.top>=q.bottom&&r.left>=0&&r.right<=innerWidth}});await p.waitForTimeout(1500);await shot(p,'r_앱정보');await p.evaluate(()=>{document.getElementById('lib').scrollTop=9999});await p.waitForTimeout(200);await shot(p,'r_앱정보_아래');await back();const a3=await im();
  await p.click('[data-p=root] [data-to=view]');const a4=await im();T('앱 정보 그림 자리가 따로 있고 단계마다 하나만 보임',a==='assets/my.webp -300 true'&&a===a3&&a===a4&&/^assets\/my-app\.webp .* true$/.test(a2)&&fit.ok&&await p.evaluate(()=>document.querySelectorAll('#my>img').length===2),[a,a2,JSON.stringify(fit)].join(' / '));
  T('오류 없음',!c.errs.filter(x=>!/404|requestFullscreen|Permissions|Corrupted zip/.test(x)).length,c.errs.join('|').slice(0,200));await c.close()}
 if(ONLY==='7'){const [c,p]=await mk(OLD);await load(p);await imp(p,['옛글꼴.pdf']);await open(p,'옛글꼴');await p.evaluate(()=>{__app.next();__app.next()});await p.waitForTimeout(900);await close(p);
  const th=()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('viewer',1);q.onsuccess=()=>{const s=q.result.transaction('files').objectStore('files'),k=s.getAllKeys();k.onsuccess=()=>{const g=s.get(k.result.find(x=>/__thumb/.test(x))||'x');g.onsuccess=()=>r(String(g.result||'').length)}}}));const a=await th();
  c.root=NEW;await load(p);await p.click('#selBtn');await p.click('#selAll');await p.click('[data-sa=del]');await p.click('[data-cf=ok]');await p.waitForTimeout(500);T('지워짐',(await metas(p)).length===0);
  await imp(p,['옛글꼴.pdf']);const b=await th();T('지우고 다시 가져오면 표지 새로 생김',b>a,a+'→'+b);await open(p,'옛글꼴');T('읽던 쪽도 돌아옴',await p.evaluate(()=>__app.B.page)===2,await p.evaluate(()=>__app.B.page));await c.close()}
 await br.close();console.log(`[${ONLY}] 성공 ${ok} / 실패 ${ng}`);
})().catch(e=>{console.error('중단',e);process.exit(1)});

// 에뮬레이터 안 앱의 웹뷰에 붙어 JS 실행: node emu.js "<식>"
const {execFileSync:x}=require('child_process');const S=process.env.TRIAL_WORK||'/tmp/trial-test',A=S+'/sdk/platform-tools/adb';
(async()=>{const pid=x(A,['shell','pidof','com.example.viewertrial']).toString().trim();x(A,['forward','tcp:9333','localabstract:webview_devtools_remote_'+pid]);
 const l=await(await fetch('http://127.0.0.1:9333/json')).json();const w=new WebSocket(l.find(t=>t.type==='page').webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*/,'ws://127.0.0.1:9333'));await new Promise(r=>w.onopen=r);
 const r=await new Promise((ok,no)=>{w.onmessage=m=>{const d=JSON.parse(m.data);if(d.id===1)ok(d)};w.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:process.argv[2],awaitPromise:true,returnByValue:true,userGesture:process.argv[3]==='g'}}));setTimeout(()=>no('시간 초과'),90000)});
 console.log(JSON.stringify(r.result.result?.value??r.result));w.close()})().catch(e=>{console.log('오류',String(e));process.exit(1)})

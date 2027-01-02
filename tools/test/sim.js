const s=require('fs').readFileSync(__dirname+'/../../app/src/main/assets/index.html','utf8');const a=s.indexOf("const READ_BG="),b=s.indexOf("let S=Object.assign");
let D;const LS={get:(k,d)=>d,set(){}};const code=s.slice(a,b).replace('const day=readDay()','const day=D.v');D={v:0};
new Function('LS','D','console',code+`
let pr=0,forced=0,same=0,rep=0,wrong=0,N=1100000,seen=new Set(),cnt=Array(12).fill(0);
for(let i=0;i<N;i++){D.v='d'+i;if(i%11===0)seen=new Set();const L=RC.left.length?RC.left:COLORS.map((_,i)=>i+1);drawColor();const n=RC.today;cnt[n]++;if(seen.has(n))rep++;seen.add(n);
 if(pr&&n===pr)same++;if(pr&&nearColor(n,pr)){forced++;if(L.some(x=>!nearColor(x,pr)))wrong++}pr=n}
console.log('110만 날: 바퀴 안 겹침',rep,'/ 같은 색 연속',same,'/ 피할 수 있었는데 이웃',wrong,'/ 어쩔 수 없는 이웃',(forced/N*100).toFixed(2)+'%','/ 색별 횟수',cnt.slice(1).join(' '))`)(LS,D,console);

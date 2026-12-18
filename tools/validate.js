// 사용법: node tools/validate.js   (모든 세트와 index.json 검사, 문제가 있으면 종료 코드 1)
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const errs=[];const warn=[];
const T=new Set(['일치','추론','보기적용','밑줄','구조','어휘']);
const idx=JSON.parse(fs.readFileSync(path.join(root,'index.json'),'utf8'));
if(!Array.isArray(idx.sets))errs.push('index.json: sets 배열이 없음');
const files=fs.readdirSync(path.join(root,'sets')).filter(f=>f.endsWith('.json')).sort();
const ids=new Set();
for(const f of files){
 const where='sets/'+f;let s;
 try{s=JSON.parse(fs.readFileSync(path.join(root,'sets',f),'utf8'))}catch(e){errs.push(where+': JSON 오류 '+e.message);continue}
 const E=m=>errs.push(where+': '+m);
 if(!/^d\d{2,4}$/.test(s.id||''))E('id 형식(dNN)');
 if(f!==s.id+'.json')E('파일 이름과 id 불일치');
 if(!Number.isInteger(s.day)||s.day!==parseInt(String(s.id).slice(1),10))E('day가 id 숫자와 다름');
 ids.add(s.id);
 const ps=s.passages||[];
 if(ps.length!==3)E('지문은 3개');
 {const n1=ps.filter(p=>p.kind==='평가원').length,n2=ps.filter(p=>p.kind==='LEET').length;if(!((n1===2&&n2===1)||(n1===0&&n2===3)))E('구성은 평가원 2 + LEET 1 또는 LEET 3');}
 const answers=[];
 ps.forEach((p,i)=>{
  const P=m=>E(`${i+1}번 지문(${p.id}): `+m);
  if(p.id!==`${s.id}p${i+1}`)P('passage id는 '+s.id+'p'+(i+1));
  for(const k of ['title','kind','field'])if(typeof p[k]!=='string'||!p[k])P(k+' 없음');
  if(!Number.isInteger(p.stars)||p.stars<1||p.stars>5)P('stars 1~5');
  if(!Number.isInteger(p.limit)||p.limit<60||p.limit>1800)P('limit 60~1800초');
  if(!Array.isArray(p.paras)||!p.paras.length)P('paras 없음');
  const text=(p.paras||[]).join('');const len=(p.paras||[]).filter(x=>x[0]!=='#').join('').length;
  const [lo,hi]=p.kind==='LEET'?[1900,2900]:[1500,2500];
  if(len<lo||len>hi)P(`지문 길이 ${len}자 (기준 ${lo}~${hi}자)`);
  const nq=(p.qs||[]).length;
  if(p.kind==='LEET'?nq!==3:(nq<4||nq>6))P(`문항 수 ${nq} (평가원 4~6, LEET 3)`);
  const marks=new Set((text.match(/⟦([㉠-㉦ⓐ-ⓔ])/g)||[]).map(x=>x[1]));
  if((text.match(/⟦/g)||[]).length!==(text.match(/⟧/g)||[]).length)P('⟦ ⟧ 짝이 맞지 않음');
  (p.qs||[]).forEach((q,j)=>{
   const Q=m=>P(`${j+1}번 문항: `+m);
   if(!T.has(q.t))Q('t는 '+[...T].join('/')+' 중 하나');
   if(typeof q.s!=='string'||!q.s)Q('발문 s 없음');
   if(q.b!=null&&typeof q.b!=='string')Q('보기 b는 문자열');
   if(!Array.isArray(q.c)||q.c.length!==5||q.c.some(x=>typeof x!=='string'||!x))Q('선지 c 5개');
   if(!Array.isArray(q.e)||q.e.length!==5||q.e.some(x=>typeof x!=='string'||!x))Q('해설 e 5개');
   if(!Number.isInteger(q.a)||q.a<1||q.a>5)Q('정답 a 1~5');
   if(q.pts!=null&&q.pts!==3)Q('pts는 3만 허용');
   for(const m of ((q.s||'')+(q.c||[]).join('')).match(/[㉠-㉦ⓐ-ⓔ]/g)||[])if(!marks.has(m))Q(`'${m}'를 언급하지만 지문에 ⟦${m}…⟧ 표시가 없음`);
   if(new Set(q.c||[]).size!==5)Q('선지 중복');
   const np=(p.paras||[]).filter(x=>x[0]!=='#').length;
   for(const e of q.e||[])for(const m of String(e).match(/(\d+)문단/g)||[])if(parseInt(m)>np)Q(`해설이 '${m}'을 가리키지만 문단은 ${np}개`);
   answers.push(q.a);
  });
 });
 const n=answers.length,cnt=[1,2,3,4,5].map(k=>answers.filter(a=>a===k).length);
 if(Math.max(...cnt)>Math.ceil(n*0.4))E(`정답 위치 쏠림 ${JSON.stringify(cnt)} (한 번호가 40% 초과)`);
 if(cnt.filter(c=>c>0).length<3)E(`정답 위치가 3가지 미만 ${JSON.stringify(cnt)}`);
 if(JSON.stringify(s).length>60000)E('세트 크기 60KB 초과');
}
const listed=(idx.sets||[]).map(x=>x&&x.id);
for(const id of listed)if(!ids.has(id))errs.push(`index.json에 ${id}가 있지만 sets/${id}.json이 없음`);
for(const id of ids)if(!listed.includes(id))errs.push(`sets/${id}.json이 index.json에 없음`);
if(JSON.stringify(listed)!==JSON.stringify([...listed].sort()))errs.push('index.json의 순서가 id 순이 아님');
console.log(`검사한 세트 ${files.length}개`);
if(errs.length){console.log('문제 '+errs.length+'건:\n- '+errs.join('\n- '));process.exit(1)}
console.log('통과');

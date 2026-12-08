// generated from src/reducer.js by build.py
/* Shared state reducer. Runs in the browser (offline/local mode) and in the Netlify Function. No imports. */
const LIM={users:600,ideas:800,comments:300,solutions:100,msgs:3000,events:400,bv:500};
function emptyState(){return {v:0,users:{},ideas:[],votes:{},comments:{},solutions:{},conns:[],msgs:[],reads:{},bv:[],events:[]}}
function clip(s,n){return String(s==null?'':s).slice(0,n).trim()}
function tags(a,n){return Array.isArray(a)?[...new Set(a.slice(0,n).map(x=>clip(x,30)).filter(Boolean))]:[]}
function rid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function okId(x){return typeof x==='string'&&/^[\w:-]{1,48}$/.test(x)}
function bad(m){const e=new Error('invalid: '+m);e.invalid=true;throw e}
function pushEv(st,e){st.events.unshift(Object.assign({id:rid(),d:new Date().toISOString()},e));if(st.events.length>LIM.events)st.events.length=LIM.events}
function applyAction(st,a){
 if(!a||typeof a!=='object')bad('action');
 const now=new Date().toISOString();
 for(const k of ['users','votes','comments','solutions','reads'])if(!st[k]||typeof st[k]!=='object')st[k]={};
 for(const k of ['ideas','conns','msgs','bv','events'])if(!Array.isArray(st[k]))st[k]=[];
 switch(a.type){
 case 'profile':{const u=a.user||{};if(!okId(u.id))bad('id');const name=clip(u.name,40);if(name.length<2)bad('name');
  const isNew=!st.users[u.id];if(isNew&&Object.keys(st.users).length>=LIM.users)bad('limit');
  st.users[u.id]={id:u.id,name,bu:clip(u.bu,20),role:clip(u.role,60),desk:!!u.desk,skills:tags(u.skills,12),interests:tags(u.interests,12),bio:clip(u.bio,280),since:(st.users[u.id]||{}).since||now};
  if(isNew)pushEv(st,{t:'join',u:u.id});break}
 case 'idea':{const i=a.idea||{};if(!okId(i.id)||!okId(i.author))bad('id');if(st.ideas.some(x=>x.id===i.id))break;if(st.ideas.length>=LIM.ideas)bad('limit');
  const route=['idea','problem','challenge'].includes(i.route)?i.route:'idea';const title=clip(i.title,140),problem=clip(i.problem,2000);if(!title||!problem)bad('empty');
  const d=i.demo||{};
  const n={id:i.id,route,title,problem,solution:clip(i.solution,2000),area:clip(i.area,140),author:i.author,anon:!!i.anon,bu:clip(i.bu,20),benefits:tags(i.benefits,6),depts:tags(i.depts,8),feas:['E','M','C'].includes(i.feas)?i.feas:'',img:okId(i.img)?i.img:'',ill:clip(i.ill,20),demo:{gender:clip(d.gender,2),work:clip(d.work,2),place:clip(d.place,4)},status:'submitted',date:now.slice(0,10),ts:now};
  st.ideas.push(n);pushEv(st,{t:'idea',u:n.anon?'':n.author,ref:n.id});break}
 case 'vote':{if(!okId(a.ref)||!okId(a.u))bad('id');const l=st.votes[a.ref]||[];const has=l.includes(a.u);
  if(a.on&&!has)l.push(a.u);if(!a.on&&has)l.splice(l.indexOf(a.u),1);if(l.length)st.votes[a.ref]=l;else delete st.votes[a.ref];break}
 case 'comment':{if(!okId(a.ref)||!okId(a.u))bad('id');const t=clip(a.t,1000);if(!t)bad('empty');const l=st.comments[a.ref]||(st.comments[a.ref]=[]);if(l.length>=LIM.comments)bad('limit');
  l.push({id:'c'+rid(),u:a.u,t,d:now});pushEv(st,{t:'comment',u:a.u,ref:a.ref,x:t.slice(0,160)});break}
 case 'solution':{if(!okId(a.ref)||!okId(a.u))bad('id');const t=clip(a.t,1000);if(!t)bad('empty');const l=st.solutions[a.ref]||(st.solutions[a.ref]=[]);if(l.length>=LIM.solutions)bad('limit');
  const sid='s'+rid();l.push({id:sid,u:a.u,t,d:now});pushEv(st,{t:'solution',u:a.u,ref:a.ref,sid,x:t.slice(0,160)});break}
 case 'connect':{if(!okId(a.a)||!okId(a.b)||a.a===a.b)bad('id');const k=[a.a,a.b].sort().join('|');const has=st.conns.includes(k);
  if(a.on&&!has){st.conns.push(k);pushEv(st,{t:'connect',u:a.a,ref:a.b})}if(!a.on&&has)st.conns.splice(st.conns.indexOf(k),1);break}
 case 'msg':{if(!okId(a.from)||!okId(a.to)||a.from===a.to)bad('id');const t=clip(a.t,1000);if(!t)bad('empty');
  st.msgs.push({id:'m'+rid(),from:a.from,to:a.to,t,d:now});if(st.msgs.length>LIM.msgs)st.msgs.splice(0,st.msgs.length-LIM.msgs);
  const r=st.reads[a.from]||(st.reads[a.from]={});r[a.to]=now;break}
 case 'read':{if(!okId(a.u)||!okId(a.w))bad('id');const r=st.reads[a.u]||(st.reads[a.u]={});r[a.w]=now;break}
 case 'bv':{if(!okId(a.u))bad('id');const title=clip(a.title,140);if(!title)bad('empty');if(st.bv.length>=LIM.bv)bad('limit');
  st.bv.push({id:'b'+rid(),u:a.u,title,desc:clip(a.desc,2000),bu:clip(a.bu,20),date:now.slice(0,10)});break}
 default:bad('type')}
 st.v=(st.v||0)+1;return st}

export { applyAction, emptyState };

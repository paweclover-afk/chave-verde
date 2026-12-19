(function(root){
 'use strict';
 const D=typeof module==='object'&&module.exports?require('./development-content.js'):root.RitmoDevelopmentContent;
 const lessons=D.modules.flatMap(m=>m.lessons.map(l=>({...l,module:m.id}))),lessonIds=new Set(lessons.map(l=>l.id)),moduleIds=D.modules.map(m=>m.id),resourceIds=new Set([...D.modules.flatMap(m=>m.materials.map(r=>r.id)),...D.links.map(l=>l.id)]);
 const journalFields=[['emotion','Estado emocional (opcional)'],['minutes','Tempo de estudo (minutos)'],['lesson','Aula estudada'],['knowledge','Conhecimento adquirido'],['skill','Habilidade praticada'],['virtue','Virtude praticada'],['christianValue','Valor cristão aplicado (opcional)'],['situation','Situação enfrentada'],['control','O que depende de mim'],['reaction','Minha reação'],['learning','Aprendizado'],['difficulty','Dificuldades'],['actions','Ações realizadas'],['reflection','Reflexões'],['gratitude','Gratidão (opcional)'],['victory','Pequena vitória'],['next','Próxima prioridade / próximo passo']];
 const indicators=['Concentração','Constância','Comunicação','Pensamento crítico','Autocontrole','Coragem','Paciência','Humildade','Espiritualidade','Decisões','Equilíbrio'];
 const reviewQuestions=['O que aprendi sem consultar minhas anotações?','Qual ação comprovou que apliquei um ensinamento?','Qual situação enfrentei de forma diferente?','O que não funcionou e por quê?','Qual pequena mudança tentarei na próxima semana?'];
 const checklist=['Estudar uma aula ou ler 10 páginas.','Praticar 15–30 minutos de concentração.','Recordar um conhecimento sem consultar a aula.','Aplicar um ensinamento em uma ação real.','Identificar uma emoção ou pensamento relevante.','Registrar uma pequena vitória e uma oportunidade de melhoria.','Reservar tempo para descanso.'];
 const retrieval=D.shared.find(s=>s.title==='Banco de perguntas para revisão').body.split('\n').filter(l=>/^\d+\./.test(l)).map((l,i)=>{const [question,...answer]=l.replace(/^\d+\. /,'').split(' — ');return {id:'review-'+(i+1),question,answer:answer.join(' — ')};});
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v),text=(v,max)=>typeof v==='string'&&v.length<=max;
 const day=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 const today=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
 function validateEvent(e,date){
  if(!object(e)||Object.keys(e).some(k=>!['id','at','type','key','value'].includes(k))||!text(e.id,80)||!/^[a-z0-9-]{10,80}$/i.test(e.id)||!text(e.at,40)||!Number.isFinite(Date.parse(e.at))||today(new Date(e.at))!==date||!text(e.key,150))throw Error('Registro de desenvolvimento inválido.');
  const v=e.value;
  if(e.type==='lesson'){if(!lessonIds.has(e.key)||typeof v!=='boolean')throw Error('Conclusão de aula inválida.');}
  else if(e.type==='favorite'){if(!lessonIds.has(e.key)&&!resourceIds.has(e.key)||typeof v!=='boolean')throw Error('Favorito inválido.');}
  else if(e.type==='note'){if(!lessonIds.has(e.key)||!text(v,8000))throw Error('Anotação inválida.');}
  else if(e.type==='resume'){if(!lessonIds.has(e.key)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>1)throw Error('Ponto de leitura inválido.');}
  else if(e.type==='journal'){if(!day(e.key)||!object(v)||Object.keys(v).some(k=>!journalFields.some(f=>f[0]===k))||Object.values(v).some(x=>!text(x,2000))||v.minutes&&(!/^\d+$/.test(v.minutes)||Number(v.minutes)>1440))throw Error('Diário inválido.');}
  else if(e.type==='check'){const [d,id]=e.key.split('|');if(!day(d)||!/^(check-\d+|custom-[a-z0-9-]{10,80})$/.test(id||'')||!object(v)||Object.keys(v).some(k=>!['title','done','deleted'].includes(k))||!text(v.title,180)||!v.title.trim()||typeof v.done!=='boolean'||typeof v.deleted!=='boolean')throw Error('Checklist inválido.');}
  else if(e.type==='start'){if(!['plan90',...moduleIds].includes(e.key)||!day(v))throw Error('Início do plano inválido.');}
  else if(e.type==='challenge'){const [module,start,num]=e.key.split('|');if(!['plan90',...moduleIds].includes(module)||!day(start)||!/^\d+$/.test(num||'')||Number(num)<1||Number(num)>(module==='plan90'?90:30)||typeof v!=='boolean')throw Error('Dia de desafio inválido.');}
  else if(e.type==='review'){if(!day(e.key)||!object(v)||Object.keys(v).some(k=>!['answers','scores','evidence'].includes(k))||!Array.isArray(v.answers)||v.answers.length!==5||v.answers.some(a=>!text(a,2000))||!object(v.scores)||Object.entries(v.scores).some(([k,n])=>!indicators.includes(k)||!Number.isFinite(n)||n<0||n>10)||!text(v.evidence,4000))throw Error('Revisão inválida.');}
  else if(e.type==='retrieval'){if(!retrieval.some(q=>q.id===e.key)||!text(v,4000))throw Error('Resposta de revisão inválida.');}
  else throw Error('Tipo de estudo inválido.');
 }
 function validate(value,date){if(!day(date)||!object(value)||Object.keys(value).some(k=>k!=='events')||!Array.isArray(value.events)||value.events.length>500)throw Error('Histórico de desenvolvimento inválido.');const seen=new Set();for(const e of value.events){validateEvent(e,date);if(seen.has(e.id))throw Error('Registro duplicado.');seen.add(e.id);}return value;}
 const canonical=v=>Array.isArray(v)?v.map(canonical):object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 function combine(old,next){if(!old)return next;if(!next)return old;const map=new Map(old.events.map(e=>[e.id,e]));for(const e of next.events){const previous=map.get(e.id);if(previous&&JSON.stringify(canonical(previous))!==JSON.stringify(canonical(e)))throw Error('Registro já salvo não pode ser substituído.');map.set(e.id,e);}return {events:[...map.values()].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))};}
 function snapshot(history){
  const out={completed:{},favorites:{},notes:{},positions:{},journals:{},checks:{},starts:{},challenges:{},reviews:{},retrieval:{},resume:null};
  const events=Object.values(history||{}).flatMap(d=>d.events||[]).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id));
  for(const e of events){const target={lesson:'completed',favorite:'favorites',note:'notes',journal:'journals',check:'checks',start:'starts',challenge:'challenges',review:'reviews',retrieval:'retrieval'}[e.type];if(target)out[target][e.key]=e.value;else if(e.type==='resume'){out.positions[e.key]=e.value;out.resume={lesson:e.key,position:e.value};}}
  return out;
 }
 function progress(history){const s=snapshot(history),done=lessons.filter(l=>s.completed[l.id]).length;return {done,total:lessons.length,percent:Math.round(done/lessons.length*100),modules:D.modules.map(m=>{const n=m.lessons.filter(l=>s.completed[l.id]).length;return {id:m.id,done:n,total:m.lessons.length,percent:Math.round(n/m.lessons.length*100)};})};}
 function dailyChecks(s,date){const all=new Map(checklist.map((title,i)=>['check-'+(i+1),{id:'check-'+(i+1),title,done:false,deleted:false}]));for(const [key,value] of Object.entries(s.checks)){if(key.startsWith(date+'|')){const id=key.split('|')[1];all.set(id,{id,...value});}}return [...all.values()].filter(x=>!x.deleted);}
 function dayNumber(start,date,max){if(!start||!day(date))return null;return Math.max(1,Math.min(max,Math.floor((Date.parse(date+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000)+1));}
 function weekStart(date){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
 const api={lessons,journalFields,indicators,reviewQuestions,checklist,retrieval,day,today,validate,combine,snapshot,progress,dailyChecks,dayNumber,weekStart};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RitmoDevelopmentCore=api;
})(typeof window==='object'?window:globalThis);

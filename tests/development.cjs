const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../ritmo/development-content.js'),C=require('../ritmo/development-core.js'),T=require('../ritmo/tracker.js'),{validateDay,createHandler}=require('../lib/ritmo.cjs'),{merge}=require('../ritmo/sync-merge.js');
let counter=0;const ev=(type,key,value)=>({id:'event-fixture-'+(++counter),at:'2026-12-19T10:00:'+String(counter%60).padStart(2,'0')+'.000Z',type,key,value});
const history=(...events)=>({'2026-12-19':{events}});
test('conteúdo integral contém os quatro módulos na ordem, 27 aulas e todos os exercícios',()=>{
 assert.deepEqual(D.modules.map(m=>m.id),['neuroplasticidade','aristoteles','cristianismo','estoicismo']);assert.deepEqual(D.modules.map(m=>m.lessons.length),[6,7,7,7]);assert.equal(new Set(C.lessons.map(l=>l.id)).size,27);
 const original=fs.readFileSync(require.resolve('../docs/PROJECT-LEARNING_CONTENT.md'),'utf8').replace(/\r\n/g,'\n');for(const m of D.modules){assert.ok(original.includes(m.intro));for(const l of m.lessons){assert.ok(original.includes(l.body),l.id);assert.ok(l.summary&&l.practice&&l.reflection&&l.references);}for(const s of m.sections)assert.ok(original.includes(s.body));}
 assert.equal(C.retrieval.length,12);assert.equal(C.checklist.length,7);assert.equal(D.links.length,6);assert.match(D.editorial,/reflexões autorais/);assert.match(C.lessons.find(l=>l.id==='estoicismo-a05').body,/Nietzsche/);assert.match(C.lessons.find(l=>l.id==='cristianismo-a06').body,/fenômeno biológico distinto/);
});
test('progresso conta somente aulas concluídas e permite desmarcar sem duplicar',()=>{
 const id=C.lessons[0].id,h=history(ev('favorite',id,true),ev('note',id,'Aprendi'),ev('resume',id,.4));assert.equal(C.progress(h).percent,0);
 h['2026-12-19'].events.push(ev('lesson',id,true),ev('lesson',id,true));assert.equal(C.progress(h).done,1);assert.equal(C.progress(h).modules[0].done,1);
 h['2026-12-19'].events.push(ev('lesson',id,false));assert.equal(C.progress(h).done,0);
 for(const l of C.lessons)h['2026-12-19'].events.push(ev('lesson',l.id,true));assert.equal(C.progress(h).percent,100);
});
test('checklists são independentes por data; calendário não exige sequência',()=>{
 const s=C.snapshot(history(ev('check','2026-12-19|check-1',{title:'Leitura curta',done:true,deleted:false}),ev('check','2026-12-19|custom-1234567890',{title:'Praticar oratória',done:false,deleted:false})));
 assert.equal(C.dailyChecks(s,'2026-12-19').length,8);assert.equal(C.dailyChecks(s,'2026-12-19')[0].done,true);assert.equal(C.dailyChecks(s,'2026-12-20')[0].done,false);assert.equal(C.dailyChecks(s,'2026-12-20').length,7);
 assert.equal(C.weekStart('2027-01-03'),'2026-12-28');assert.equal(C.dayNumber('2026-12-19','2026-12-20',30),2);assert.equal(C.dayNumber('2026-12-19','2027-12-20',90),90);
});
test('validação rejeita conteúdo inválido, datas, indicadores e ids duplicados',()=>{
 const id=C.lessons[0].id,valid=ev('lesson',id,true);assert.doesNotThrow(()=>C.validate({events:[valid]},'2026-12-19'));
 for(const e of [{...valid,key:'aula-falsa'},{...valid,value:'true'},{...valid,at:'invalid'},ev('note',id,'x'.repeat(8001)),ev('check','2026-12-19|check-1',{title:'',done:true,deleted:false}),ev('challenge','plan90|2026-12-19|91',true),ev('review','2026-12-14',{answers:Array(5).fill(''),scores:{Coragem:11},evidence:''})])assert.throws(()=>C.validate({events:[e]},'2026-12-19'));
 assert.throws(()=>C.validate({events:[valid,valid]},'2026-12-19'));assert.throws(()=>C.validate({events:[valid]},'2026-12-18'));
});
test('combina aparelhos, preserva abas antigas e ignora ordem das propriedades do banco',()=>{
 const a=ev('lesson',C.lessons[0].id,true),b=ev('note',C.lessons[1].id,'Exemplo');const left={events:[a]},right={events:[b]};
 assert.equal(C.combine(left,right).events.length,2);assert.deepEqual(C.combine(left,undefined),left);
 const reordered={value:a.value,key:a.key,type:a.type,at:a.at,id:a.id};assert.equal(C.combine(left,{events:[reordered]}).events.length,1);
 assert.throws(()=>C.combine(left,{events:[{...a,value:false}]}));assert.equal(merge({development:{events:[]}},{development:left},{development:right}).development.events.length,2);
});
test('API e backup validam estudo sem misturar treino, espanhol e finanças',()=>{
 const development={events:[ev('lesson',C.lessons[0].id,true)]},p={agenda:[],water:0,mobility:Array(6).fill(false),mealchoices:[0,3,5,6],selection:'off',sessions:[],notes:'',trainingTime:'07:00',development};
 assert.equal(validateDay('2026-12-19',p,{workouts:[]}).development,development);assert.throws(()=>validateDay('2000-01-01',p,{workouts:[]}));
 const state={agenda:{},water:{},mobility:{},mealchoices:{},selections:{},notes:{},daybyday:{},foodPlans:{},development:{'2026-12-19':development},trainingTime:'07:00'};
 assert.doesNotThrow(()=>T.validateBackup({app:'ritmo-leonarda',version:2,state,sessions:[],legacy:{}},{workouts:[]}));
 const source=fs.readFileSync(require.resolve('../ritmo/cloud.js'),'utf8'),body=source.split(' function collect(backup){')[1].split('\n function queueState')[0];const out=vm.runInNewContext('(function(backup){'+body.trim().replace(/}$/, '')+'})({state:s,sessions:[]})',{s:state,extras:{},Tracker:T,RitmoPersonalPlan:{workoutForDate:()=>null},window:{PLAN:{}}});assert.equal(out['2026-12-19'].development,development);assert.equal(out['2026-12-19'].water,0);
});
test('servidor restringe desenvolvimento à conta do Adilson',async()=>{
 const previous=[process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY];process.env.SUPABASE_URL='https://test.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='test';let writes=0;
 const user={id:'leonarda',email:'leonardadivitaa@gmail.com',email_confirmed_at:'2026-01-01'};
 const client={auth:{getUser:async()=>({data:{user}})},from(table){const result={data:table==='ritmo_members'?{user_id:user.id}:table==='ritmo_plans'?{payload:{workouts:[]}}:null};const q={select(){return q;},eq(){return q;},single:async()=>result,maybeSingle:async()=>result};return q;},rpc(){writes++;throw Error('Não deve gravar');}};
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 try{await createHandler(()=>client)({method:'POST',headers:{host:'chaveverde.com',origin:'https://chaveverde.com',cookie:'__Secure-ritmo-a=test','x-ritmo-user':'leonarda'},query:{action:'save'},body:{day:'2026-12-19',revision:0,event:'11111111-1111-4111-8111-111111111111',payload:{development:{events:[]}}}},res);assert.equal(res.code,403);assert.equal(writes,0);}finally{for(const [i,key] of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'].entries())if(previous[i]===undefined)delete process.env[key];else process.env[key]=previous[i];}
});
class E{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.style={};this._text='';this.value='';this.dataset={};this.className='';this.classList={add:()=>{}};this.scrollHeight=100;}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...children){for(const c of children){c.parent=this;this.children.push(c);}}prepend(c){c.parent=this;this.children.unshift(c);}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}setAttribute(k,v){this.attrs[k]=v;}scrollIntoView(){}getBoundingClientRect(){return {top:0};}
 querySelector(selector){return all(this).find(e=>selector.startsWith('.')?e.className.split(' ').includes(selector.slice(1)):e.tagName===selector)||null;}
}
function all(node){return [node,...node.children.flatMap(all)];}
function ui(){const root={RitmoDevelopmentContent:D,RitmoDevelopmentCore:C,RitmoCloud:{blocked:()=>false},addEventListener(){},scrollY:0,scrollTo(){}},host=new E('div'),h={};let saves=0;
 const document={body:new E('body'),createElement:t=>new E(t),createTextNode:text=>{const e=new E('text');e.textContent=text;return e;}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../ritmo/development.js'),'utf8'),{window:root,document,crypto:{randomUUID:()=> 'event-ui-'+(++counter)},Date,confirm:()=>false,requestAnimationFrame:fn=>fn()});root.RitmoDevelopment.mount(host,h,()=>{saves++;return true;});
 const click=text=>{const e=all(host).find(e=>e.tagName==='button'&&e.textContent===text);assert.ok(e,'Botão ausente: '+text);if(e.onclick)e.onclick();else{let p=e.parent;while(p&&p.tagName!=='form')p=p.parent;assert.ok(p);p.onsubmit({preventDefault(){}});}};
 const fill=(label,value)=>{const e=all(host).find(e=>e.attrs['aria-label']===label);assert.ok(e,label);e.value=value;e.oninput?.();return e;};return {host,h,root,click,fill,saves:()=>saves};
}
test('aula salva favorito, anotação e conclusão; diário persiste campos',()=>{
 const u=ui();u.click('Começar · Ambiente e aprendizagem');u.click('☆ Favoritar');u.fill('Minhas anotações','Minha aplicação real');u.click('Salvar anotação');u.click('Marcar aula como concluída');assert.equal(C.progress(u.h).done,1);assert.equal(C.snapshot(u.h).notes['neuroplasticidade-a01'],'Minha aplicação real');assert.equal(C.snapshot(u.h).favorites['neuroplasticidade-a01'],true);
 u.click('Diário');u.fill('Conhecimento adquirido','Praticar atenção');u.fill('Próxima prioridade / próximo passo','Ler sem notificações');u.click('Salvar diário');assert.equal(C.snapshot(u.h).journals[C.today()].knowledge,'Praticar atenção');
});
test('anotação não salva é preservada ao cancelar saída; erro de sincronização é visível',()=>{
 const u=ui();u.click('Começar · Ambiente e aprendizagem');u.fill('Minhas anotações','Ainda escrevendo');u.click('Diário');assert.ok(u.host.textContent.includes('Minhas anotações'));
 u.click('☆ Favoritar');assert.ok(u.host.textContent.includes('Salve sua anotação'));assert.equal(C.snapshot(u.h).favorites['neuroplasticidade-a01'],undefined);
 u.root.RitmoCloud.blocked=()=>true;u.click('Salvar anotação');assert.ok(u.host.textContent.includes('Atualize os registros'));assert.equal(C.snapshot(u.h).notes['neuroplasticidade-a01'],undefined);
});
test('checklist, revisão semanal e plano de 90 dias salvam sem concluir aulas',()=>{
 const u=ui(),check=all(u.host).find(e=>e.tagName==='input'&&e.type==='checkbox');check.checked=true;check.onchange();assert.equal(C.progress(u.h).done,0);
 u.click('Explorar');u.click('🗓️ Revisão semanal');u.fill(C.reviewQuestions[0],'O ambiente favorece a prática');u.click('Salvar revisão semanal');assert.equal(C.snapshot(u.h).reviews[C.weekStart(C.today())].answers[0],'O ambiente favorece a prática');
 u.click('Explorar');u.click('🌱 Plano de 90 dias');u.click('Iniciar plano');assert.equal(C.snapshot(u.h).starts.plan90,C.today());assert.equal(C.progress(u.h).done,0);
});

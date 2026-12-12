const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../ritmo/spanish-course.js'),books=require('../ritmo/spanish-books.js'),{merge}=require('../ritmo/sync-merge.js'),{validateDay}=require('../lib/ritmo.cjs');
const answers=l=>C.questions(l).map(q=>q.answer);
const a=(lesson=C.lessons[0],at='2026-12-12T10:00:00Z')=>({lesson:lesson.id,answers:answers(lesson),at});
test('24 lições em seis níveis; cinco desafios corrigíveis por lição',()=>{
 assert.equal(C.lessons.length,24);assert.equal(new Set(C.lessons.map(l=>l.id)).size,24);
 for(let i=0;i<6;i++)assert.equal(C.lessons.filter(l=>l.level===i).length,4);
 for(const l of C.lessons){assert.equal(C.questions(l).length,5);assert.equal(C.grade(l.id,answers(l)),5);for(const q of C.questions(l)){if(q.options)assert.ok(q.options.includes(q.answer));else assert.equal(q.words.join(' '),q.answer);}}
 assert.equal(books.length,6);for(const b of books){assert.ok(b.text.length>500);assert.ok(b.options[b.answer]);}
});
test('desbloqueio exige 80%, e revisão não duplica XP',()=>{
 const history={};assert.equal(C.unlocked('es-01',history),true);assert.equal(C.unlocked('es-02',history),false);
 const first=a();first.answers[0]='errada';first.answers[1]='errada';history['2026-12-12']={attempts:{'attempt-one':first}};
 assert.equal(C.progress(history).passed,0);assert.equal(C.unlocked('es-02',history),false);
 first.answers[1]=answers(C.lessons[0])[1];assert.equal(C.unlocked('es-02',history),true);
 history['2026-12-12'].attempts['attempt-two']=a();assert.equal(C.progress(history).xp,50);assert.equal(C.progress(history).attempts,2);
 for(const l of C.lessons)history['2026-12-12'].attempts[l.id+'-complete']=a(l);
 assert.equal(C.progress(history).percent,100);assert.equal(C.progress(history).next,null);assert.equal(C.progress(history).xp,1200);
});
test('dados rejeitam lição falsa, respostas malformadas e dia divergente',()=>{
 const valid={attempts:{'attempt-valid':a()},readings:{'book-1':true}};assert.doesNotThrow(()=>C.validate(valid,'2026-12-12'));
 for(const change of [{lesson:'fake'},{answers:['x']},{answers:Array(5).fill('x'.repeat(401))},{at:'invalid'},{at:'2026-12-11T10:00:00Z'}])assert.throws(()=>C.validate({attempts:{'attempt-valid':{...a(),...change}}},'2026-12-12'));
 assert.throws(()=>C.validate({readings:{'book-7':true}},'2026-12-12'));assert.throws(()=>C.validate({readings:{'book-1':false}},'2026-12-12'));
 assert.equal(C.londonDay(new Date('2027-06-01T23:30:00Z')),'2027-06-02');
});
test('API aceita estudo no dia correto; dois aparelhos preservam tentativas diferentes',()=>{
 const base={agenda:[],water:0,mobility:Array(6).fill(false),mealchoices:[0,3,5,6],selection:'off',sessions:[],notes:'',trainingTime:'07:00'};
 const learning={attempts:{'attempt-valid':a()}};assert.equal(validateDay('2026-12-12',{...base,learning},{workouts:[]}).learning,learning);
 assert.throws(()=>validateDay('2026-12-11',{...base,learning},{workouts:[]}));
 const result=merge({learning:{attempts:{}}},{learning:{attempts:{'attempt-phone':a()}}},{learning:{attempts:{'attempt-pc':a()}}});assert.equal(Object.keys(result.learning.attempts).length,2);
});
test('aba antiga não apaga estudos e prática já salva é imutável',()=>{
 const old={attempts:{'attempt-first':a()},readings:{'book-1':true}};
 assert.deepEqual(C.combine(old,undefined),old);
 const combined=C.combine(old,{attempts:{'attempt-second':a()}});assert.equal(Object.keys(combined.attempts).length,2);assert.equal(combined.readings['book-1'],true);
 assert.throws(()=>C.combine(old,{attempts:{'attempt-first':{...a(),answers:Array(5).fill('errado')}}}));
});
test('fila online inclui estudo sem alterar finanças nem tarefas',()=>{
 const source=fs.readFileSync(require.resolve('../ritmo/cloud.js'),'utf8'),body=source.split(' function collect(backup){')[1].split('\n function queueState')[0];
 const payload={};const learning={'2026-12-12':{attempts:{'attempt-valid':a()}}},s={agenda:{},water:{},mobility:{},mealchoices:{},selections:{},notes:{},daybyday:{},foodPlans:{},learning,finance:{currency:'EUR'},trainingTime:'07:00'};
 const out=vm.runInNewContext('(function(backup){'+body.trim().replace(/}$/, '')+'})({state:s,sessions:[]})',{s,extras:payload,Tracker:{financeDay:'2000-01-01'},RitmoPersonalPlan:{workoutForDate:()=>null},window:{PLAN:{}}});
 assert.equal(out['2026-12-12'].learning,learning['2026-12-12']);assert.equal(out['2000-01-01'].finance,s.finance);assert.equal(out['2026-12-12'].agenda.length,0);
});

// Small DOM double: exercises event handlers without network or production data.
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attributes={};this.className='';this.disabled=false;this._text='';this.classList={add:(v)=>{this.className+=' '+v;}};}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this._text='';this.children=nodes;}setAttribute(k,v){this.attributes[k]=v;}
}
function ui(){const root={RitmoSpanishCourse:C,RitmoSpanishBooks:books,RitmoCloud:{blocked:()=>false}},host=new Element('div'),history={};let saves=0;
 vm.runInNewContext(fs.readFileSync(require.resolve('../ritmo/spanish.js'),'utf8'),{window:root,document:{createElement:t=>new Element(t)},crypto:{randomUUID:()=> 'attempt-ui-test'},Date,confirm:()=>true});
 root.RitmoSpanish.mount(host,history,()=>{saves++;return true;});
 const all=()=>{const out=[];function visit(n){out.push(n);n.children.forEach(visit);}visit(host);return out;};
 const click=text=>{const b=all().find(n=>n.tagName==='button'&&n.textContent===text);assert.ok(b,'Botão ausente: '+text);assert.equal(b.disabled,false);b.onclick();};
 return {root,host,history,all,click,saves:()=>saves};
}
test('jogo completo salva apenas ao confirmar; biblioteca registra leitura',()=>{
 const u=ui();u.click('Continuar · Hola, Adilson');u.click('Começar os 5 desafios →');
 for(const answer of ['olá','obrigado','boa noite','Buenos días.']){u.click(answer);u.click('Próximo desafio →');}
 for(const word of C.lessons[0].sentence.split(' '))u.click(word);
 u.click('Conferir frase');u.click('Ver resultado');assert.equal(u.saves(),0);u.click('Salvar meu estudo');assert.equal(u.saves(),1);assert.equal(C.progress(u.history).passed,1);
 u.click('Biblioteca + áudio');u.click('Abrir livro →');u.click(books[0].options[0]);u.click('Marcar livro como lido');assert.equal(u.saves(),2);assert.equal(u.history[C.londonDay()].readings['book-1'],true);
});
test('áudio informa indisponibilidade sem bloquear estudo e sem pedir microfone',()=>{
 const u=ui();u.click('Continuar · Hola, Adilson');u.click('▶ Ouvir');assert.match(u.host.textContent,/Áudio indisponível/);assert.equal(u.saves(),0);u.click('Começar os 5 desafios →');assert.ok(u.root.RitmoSpanish.busy());
});

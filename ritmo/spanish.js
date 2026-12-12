(function(root){
 'use strict';
 const C=root.RitmoSpanishCourse,books=root.RitmoSpanishBooks;
 let host,history,onSave,session=null,tab='path',reader=null,speed=.85,audioToken=0;
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,action,cls='secondary')=>{const b=node('button',text,cls);b.type='button';b.onclick=action;return b;};
 const card=(title)=>{const s=node('section',undefined,'card es-card');if(title)s.append(node('h3',title));return s;};
 const today=()=>C.londonDay();
 function stop(){audioToken++;if(root.speechSynthesis)root.speechSynthesis.cancel();}
 function audio(text,status){
  stop();
  if(!root.speechSynthesis||!root.SpeechSynthesisUtterance){status.textContent='Áudio indisponível neste navegador. O texto continua disponível para leitura.';return;}
  const token=audioToken,words=text.split(/\s+/),chunks=[];let chunk='';
  for(const word of words){if((chunk+' '+word).length>180){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+word;}if(chunk)chunks.push(chunk);
  const voices=root.speechSynthesis.getVoices(),voice=voices.find(v=>v.lang.toLowerCase().startsWith('es')&&v.localService)||voices.find(v=>v.lang.toLowerCase().startsWith('es'));
  let index=0;
  function next(){if(token!==audioToken)return;if(index===chunks.length){status.textContent='Áudio concluído.';return;}
   const utterance=new root.SpeechSynthesisUtterance(chunks[index++]);utterance.lang=voice?.lang||'es-ES';if(voice)utterance.voice=voice;utterance.rate=speed;
   utterance.onend=next;utterance.onerror=e=>{if(token===audioToken&&e.error!=='interrupted'&&e.error!=='canceled')status.textContent='Não foi possível reproduzir. Confira se há uma voz em espanhol disponível no aparelho.';};
   status.textContent='Ouvindo em espanhol · trecho '+index+'/'+chunks.length;root.speechSynthesis.speak(utterance);
  }next();
 }
 function audioControls(text){
  const box=node('div',undefined,'es-audio'),status=node('p','Áudio pela voz do aparelho; a disponibilidade varia por navegador.','smallnote');status.setAttribute('role','status');
  const controls=node('div',undefined,'es-actions'),rateLabel=node('label','Velocidade'),rate=node('select');rate.setAttribute('aria-label','Velocidade do áudio');
  for(const [value,title] of [[.7,'Lenta'],[.85,'Tranquila'],[1,'Normal']]){const opt=node('option',title);opt.value=value;rate.append(opt);}rate.value=String(speed);rate.onchange=()=>{speed=Number(rate.value);stop();status.textContent='Velocidade alterada. Toque em Ouvir para recomeçar.';};rateLabel.append(rate);
  controls.append(button('▶ Ouvir',()=>audio(text,status)),button('Pausar / continuar',()=>{if(!root.speechSynthesis)return;if(root.speechSynthesis.paused){root.speechSynthesis.resume();status.textContent='Reproduzindo.';}else{root.speechSynthesis.pause();status.textContent='Áudio pausado.';}}),button('■ Parar',()=>{stop();status.textContent='Áudio interrompido.';}));
  box.append(controls,rateLabel,status);return box;
 }
 function commit(value){
  if(root.RitmoCloud.blocked())throw Error('Atualize os registros antes de salvar seu estudo.');
  const d=today(),previous=history[d],next={...(previous||{}),...value};C.validate(next,d);history[d]=next;
  if(onSave()===false){if(previous)history[d]=previous;else delete history[d];throw Error('Não foi possível guardar o estudo neste aparelho. Tente sincronizar antes de continuar.');}
 }
 function render(){
  host.replaceChildren();if(session){renderSession();return;}if(reader){renderBook();return;}
  const p=C.progress(history),hero=card();hero.classList.add('es-hero');hero.append(node('span','ESPAÑOL · NO SEU RITMO','tag'),node('h2','Adilson, um passo a cada dia.'),node('p','Uma trilha guiada do primeiro “hola” a desafios de interpretação. Estude, escute, jogue e leia.'));
  const stats=node('div',undefined,'es-stats');for(const [v,t] of [[p.passed+'/'+p.total,'lições concluídas'],[p.xp,'XP conquistados'],[p.percent+'%','da trilha']]){const box=node('div');box.append(node('strong',v),node('small',t));stats.append(box);}const bar=node('progress');bar.max=100;bar.value=p.percent;bar.setAttribute('aria-label','Progresso no espanhol');hero.append(stats,bar);
  const next=C.lessons.find(l=>l.id===p.next);hero.append(button(next?'Continuar · '+next.title:'Revisar a primeira lição',()=>openLesson(next||C.lessons[0]),'primary'));host.append(hero);
  const tabs=node('div',undefined,'es-tabs');tabs.setAttribute('aria-label','Áreas de espanhol');for(const [id,title] of [['path','Níveis'],['books','Biblioteca + áudio'],['progress','Meu progresso']]){const b=button(title,()=>{tab=id;render();},tab===id?'primary':'secondary');b.setAttribute('aria-pressed',String(tab===id));tabs.append(b);}host.append(tabs);
  if(tab==='books'){renderLibrary();return;}if(tab==='progress'){renderProgress(p);return;}
  const plan=card('Seu plano de estudo');plan.append(node('p','Reserve cerca de 15 minutos: 3 para revisar, 5 para aprender, 5 para jogar e 2 para ouvir e repetir. Faça uma lição por dia e use um dia da semana para reler e revisar.','smallnote'),node('p','Acerte pelo menos 4 de 5 desafios para liberar o próximo passo. Cada lição concluída vale 50 XP, uma única vez.','smallnote'));host.append(plan);
  for(const [index,level] of C.levels.entries()){
   const group=card(),heading=node('div',undefined,'es-level-heading'),own=C.lessons.filter(l=>l.level===index),complete=own.filter(l=>(p.best[l.id]||0)>=4).length;
   heading.append(node('span',String(index+1),'es-level-number'),node('h3','Level '+(index+1)+' · '+level[0]),node('small',complete+'/4'));group.append(heading,node('p',level[1],'smallnote'));
   const list=node('div',undefined,'es-lessons');for(const lesson of own){const can=C.unlocked(lesson.id,history),best=p.best[lesson.id],done=best>=4,b=button('',()=>openLesson(lesson),'es-lesson');b.disabled=!can;b.append(node('span',done?'✓':can?'▶':'🔒','es-lesson-icon'),node('span',lesson.title),node('small',done?'Concluída · '+best+'/5':can?'5 desafios · ~10 min':'Conclua a anterior'));list.append(b);}group.append(list);host.append(group);
  }
  host.append(node('p','Os níveis organizam esta trilha e não certificam fluência. Para avançar de verdade, pratique também conversação, escuta e escrita fora dos jogos.','smallnote'));
 }
 function openLesson(lesson){if(!C.unlocked(lesson.id,history))return;stop();session={lesson,step:'learn',index:0,answers:[],checked:false,tokens:[],result:null};render();}
 function renderSession(){
  const s=session,l=s.lesson;host.append(button('← Voltar aos níveis',()=>{if(leave())render();}));
  const box=card('Level '+(l.level+1)+' · '+l.title);box.append(node('span',l.topic,'tag'));
  if(s.step==='learn'){
   box.append(node('p','PASSO 1 · Entenda e escute','es-step'),node('p',l.explanation,'es-explanation'));
   const words=node('dl',undefined,'es-vocabulary');for(const [es,pt] of l.words){words.append(node('dt',es),node('dd',pt));}box.append(words);
   const example=node('div',undefined,'es-example');example.lang='es';example.append(node('strong',l.sentence),node('p',l.translation));box.append(example,audioControls(l.words.map(w=>w[0]).join('. ')+'. '+l.sentence));
   box.append(node('p','PASSO 2 · Diga em voz alta','es-step'),node('p','Ouça e repita o exemplo três vezes. Depois tente dizer uma frase parecida sobre sua própria vida. Esta prática é livre, sem avaliação de pronúncia.','smallnote'),button('Começar os 5 desafios →',()=>{stop();s.step='quiz';render();},'primary'));host.append(box);return;
  }
  if(s.step==='result'){renderResult(box);host.append(box);return;}
  const questions=C.questions(l),q=questions[s.index];box.append(node('p','PASSO 3 · Desafio '+(s.index+1)+' de 5','es-step'));const bar=node('progress');bar.max=5;bar.value=s.index;bar.setAttribute('aria-label','Desafios respondidos');box.append(bar,node('h2',q.prompt,'es-question'));
  const feedback=node('p',undefined,'es-feedback');feedback.setAttribute('role','status');
  const submitAnswer=answer=>{if(s.checked)return;s.answers[s.index]=answer;s.checked=true;stop();render();};
  if(q.kind==='order'){
   const target=node('div',s.tokens.map(i=>q.words[i]).join(' ')||'Toque nas palavras na ordem correta.','es-sentence');target.lang='es';box.append(target);
   const tokens=node('div',undefined,'es-tokens');const indexed=q.words.map((text,i)=>({text,i}));if(!s.wordOrder)s.wordOrder=indexed.map(x=>x.i).sort(()=>Math.random()-.5);
   for(const i of s.wordOrder){const b=button(q.words[i],()=>{s.tokens.push(i);render();});b.disabled=s.checked||s.tokens.includes(i);b.lang='es';tokens.append(b);}box.append(tokens);
   const controls=node('div',undefined,'es-actions');const undo=button('Desfazer palavra',()=>{s.tokens.pop();render();});undo.disabled=s.checked||!s.tokens.length;const check=button('Conferir frase',()=>submitAnswer(s.tokens.map(i=>q.words[i]).join(' ')),'primary');check.disabled=s.checked||s.tokens.length!==q.words.length;controls.append(undo,check);box.append(controls);
  }else{
   if(!s.optionOrder)s.optionOrder=q.options.map((_,i)=>i).sort(()=>Math.random()-.5);
   const options=node('div',undefined,'es-options');for(const i of s.optionOrder){const value=q.options[i],b=button(value,()=>submitAnswer(value),'secondary');b.disabled=s.checked;if(s.checked&&value===q.answer)b.dataset.answer='correct';if(s.checked&&value===s.answers[s.index]&&value!==q.answer)b.dataset.answer='wrong';options.append(b);}box.append(options);
   if(q.audio)box.append(audioControls(q.audio));
  }
  if(s.checked){const ok=s.answers[s.index]===q.answer;feedback.textContent=(ok?'✓ Acertou! ':'Vamos aprender: ')+q.explanation;feedback.dataset.correct=String(ok);box.append(feedback,button(s.index===4?'Ver resultado':'Próximo desafio →',()=>{stop();if(s.index===4){s.result=C.grade(l.id,s.answers);s.step='result';}else{s.index++;s.checked=false;s.tokens=[];s.optionOrder=null;s.wordOrder=null;}render();},'primary'));}
  host.append(box);
 }
 function renderResult(box){
  const s=session,passed=s.result>=4;box.append(node('h2',passed?'¡Muy bien! Lição concluída.':'Boa prática. Vamos revisar?'),node('strong',s.result+'/5 · '+(s.result*20)+'% de acertos','es-score'),node('p',passed?'Você deu mais um passo. Salve a prática para registrar sua evolução e liberar a próxima lição.':'Com 4 acertos você libera o próximo passo. Salve esta tentativa e revise as explicações antes de tentar novamente.','smallnote'));
  for(const [i,q] of C.questions(s.lesson).entries()){if(s.answers[i]!==q.answer){const p=node('p',q.prompt+' → '+q.answer,'es-review');box.append(p);}}
  const status=node('p',undefined,'smallnote');status.setAttribute('role','status');
  const save=button('Salvar meu estudo',()=>{try{const d=today(),attempts={...(history[d]?.attempts||{})};attempts[crypto.randomUUID()]={lesson:s.lesson.id,answers:s.answers.slice(),at:new Date().toISOString()};commit({attempts});session=null;tab='progress';render();}catch(e){status.textContent=e.message;}},'primary');box.append(save,status,button('Revisar a explicação',()=>{s.step='learn';s.answers=[];s.index=0;s.checked=false;s.tokens=[];s.wordOrder=null;s.optionOrder=null;render();}));
 }
 function renderLibrary(){
  const intro=card('Pequenos livros, grandes passos');intro.append(node('p','Seis histórias originais em espanhol, do simples ao mais elaborado. Leia, escute e confira a compreensão. Cada leitura fica registrada na sua conta. Todas estão disponíveis para explorar.','smallnote'));host.append(intro);
  for(const book of books){const done=Object.values(history).some(d=>d.readings?.[book.id]),b=card();b.append(node('span','LEVEL '+(book.level+1)+' · HISTÓRIA ORIGINAL','tag'),node('h3',book.title),node('p',book.subtitle,'smallnote'),node('p',book.text.split(/\s+/).length+' palavras · '+(done?'✓ Leitura concluída':'Texto + áudio'),'smallnote'),button(done?'Reler e ouvir':'Abrir livro →',()=>{reader={book,size:18,answer:null};stop();render();},'primary'));host.append(b);}
 }
 function renderBook(){
  const r=reader,b=r.book;host.append(button('← Voltar à biblioteca',()=>{stop();reader=null;tab='books';render();}));const box=card(b.title);box.append(node('p',b.subtitle,'smallnote'),audioControls(b.text));
  const font=node('div',undefined,'es-actions');font.append(button('A−',()=>{r.size=Math.max(16,r.size-2);render();}),button('A+',()=>{r.size=Math.min(26,r.size+2);render();}));box.append(font);
  const article=node('article',undefined,'es-reading');article.lang='es';article.style.fontSize=r.size+'px';for(const paragraph of b.text.split('\n\n'))article.append(node('p',paragraph));box.append(article);
  const glossary=node('details');glossary.append(node('summary','Vocabulário de apoio'));for(const [es,pt] of b.glossary)glossary.append(node('p',es+' — '+pt,'smallnote'));box.append(glossary,node('h3','Confira sua compreensão'),node('p',b.question));
  const options=node('div',undefined,'es-options');for(const [i,option] of b.options.entries()){const choice=button(option,()=>{r.answer=i;render();});choice.setAttribute('aria-pressed',String(r.answer===i));options.append(choice);}box.append(options);
  const status=node('p',r.answer===null?'':r.answer===b.answer?'✓ Isso mesmo. Você pode concluir a leitura.':'Releia o texto e tente novamente.','smallnote');status.setAttribute('role','status');box.append(status);
  const done=button('Marcar livro como lido',()=>{try{commit({readings:{...(history[today()]?.readings||{}),[b.id]:true}});stop();reader=null;tab='books';render();}catch(e){status.textContent=e.message;}},'primary');done.disabled=r.answer!==b.answer;box.append(done);host.append(box);
 }
 function renderProgress(p){
  const box=card('Seu acompanhamento'),daily=C.attempts?C.attempts(history):Object.values(history).flatMap(d=>Object.values(d.attempts||{})),todayCount=Object.values(history[today()]?.attempts||{}).length,readCount=books.filter(b=>Object.values(history).some(d=>d.readings?.[b.id])).length;
  box.append(node('p',todayCount?'✓ Você já praticou hoje. Continue no seu ritmo.':'Seu próximo passo de hoje: aprender e salvar uma lição.','es-step'),node('p',p.attempts+' práticas salvas · '+readCount+'/6 livros lidos.','smallnote'));
  if(!p.next)box.append(node('p','Você concluiu a trilha. Continue revisando e praticando conversação e escrita.','smallnote'));
  const last=daily.slice().sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20);if(!last.length)box.append(node('p','Seu histórico aparecerá aqui depois que você salvar a primeira prática.','smallnote'));
  const list=node('ul',undefined,'es-history');for(const a of last){const l=C.lessons.find(x=>x.id===a.lesson),score=C.grade(a.lesson,a.answers);const date=new Date(a.at).toLocaleString('pt-BR',{timeZone:'Europe/London',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});const li=node('li');li.append(node('strong',l.title),node('span',date+' · '+score+'/5 · '+(score>=4?'Concluída':'Em prática')));list.append(li);}box.append(list,node('p','O histórico mostra as 20 práticas mais recentes. As anteriores continuam salvas. Horários de Londres. Confira “Salvo online” no topo para confirmar a sincronização.','smallnote'));host.append(box);
 }
 function leave(){if(session&&session.step==='quiz'&&session.answers.length&&!confirm('Sair da prática? As respostas desta tentativa ainda não foram salvas.'))return false;if(session?.step==='result'&&!confirm('Sair sem salvar esta prática?'))return false;stop();session=null;reader=null;return true;}
 root.RitmoSpanish={mount(container,data,save){host=container;history=data;onSave=save;render();},busy:()=>!!session||!!reader,leave};
})(window);

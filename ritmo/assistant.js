(function(root){
 'use strict';
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function answer(question,data){
  const q=normalize(question),tasks=[...data.tasks].sort((a,b)=>a.time.localeCompare(b.time)),meals=[...data.meals].sort((a,b)=>a.time.localeCompare(b.time)),done=tasks.filter(t=>t.done),pending=tasks.filter(t=>!t.done);
  const label=data.dateLabel||data.date;
  const list=rows=>rows.map(t=>(t.done?'✓ ':'○ ')+t.time+' — '+t.name).join('\n');
  if(/refeic|dieta|aliment|comer|almoc|jantar|cafe|lanche|pos.?treino/.test(q)){
   if(!meals.length)return 'Ainda não há refeições cadastradas nesta conta. Adicione seu plano na aba Refeições.';
   let chosen=meals;
   if(/proxim|agora/.test(q))chosen=meals.filter(m=>m.time>=data.time).slice(0,1);
   else {
    const number=q.match(/(?:refeicao|ref)\s*(\d+)/);
    const term=/almoc/.test(q)?'almoco':/jantar/.test(q)?'jantar':/lanche/.test(q)?'lanche':/cafe/.test(q)?'cafe':/pos.?treino/.test(q)?'pos-treino':null;
    if(number)chosen=meals.filter(m=>normalize(m.title).includes('refeicao '+number[1]));
    else if(term)chosen=meals.filter(m=>normalize(m.title).includes(term));
   }
   if(!chosen.length)return /proxim|agora/.test(q)?'Não há outra refeição com horário previsto para hoje. Você pode consultar todas as refeições do seu plano.':'Não encontrei essa refeição pelo nome. Pergunte “Quais são minhas refeições?” para ver o plano cadastrado.';
   return 'Refeições de '+label+':\n\n'+chosen.map(m=>m.time+' — '+m.title+'\n'+m.text).join('\n\n')+(data.foodNotes?'\n\nOrientações do plano: '+data.foodNotes:'');
  }
  if(/agua|hidrat/.test(q))return 'Você registrou '+Number(data.water||0).toLocaleString('pt-BR')+' litros de água em '+label+'.';
  if(/trein|academia/.test(q))return data.workout?'Treino de '+label+': '+data.workout.title+'.\n'+(data.workout.notes||'Confira os exercícios e registre suas cargas na aba Treino.'):'Não há treino programado para '+label+'. Consulte a aba Treino se quiser selecionar outro.';
  if(/conclui|ja fiz|realiz|terminei|complet|progres|porcent/.test(q))return 'Em '+label+', você concluiu '+done.length+' de '+tasks.length+' tarefas'+(tasks.length?' ('+Math.round(done.length/tasks.length*100)+'%).':'.')+(done.length?'\n\n'+list(done):' Ainda não há atividades marcadas como feitas.');
  if(/taref|atividad|rotina|falta|penden|proxim|hoje|amanha/.test(q)){
   if(!tasks.length)return 'Ainda não há tarefas para '+label+'. Use + Atividade para organizar seu dia.';
   const rows=/falta|penden/.test(q)?pending:/proxim/.test(q)?pending.filter(t=>t.time>=data.time).slice(0,1):tasks;
   return rows.length?'Sua rotina de '+label+':\n\n'+list(rows)+'\n\n'+done.length+' de '+tasks.length+' concluídas.':'Não há '+(/proxim/.test(q)?'outra tarefa pendente com horário a partir de agora.':'tarefas pendentes. Parabéns pelo seu dia!');
  }
  return 'Olá, '+data.name+'! Posso consultar suas refeições, tarefas, treino e água registrados no Ritmo. Experimente: “O que falta fazer hoje?”, “Qual é minha próxima refeição?” ou “O que já concluí?”. Respondo sobre seu plano cadastrado; não altero tarefas nem prescrições.';
 }
 function mount(snapshot){
  if(document.getElementById('ritmo-assistant'))return;
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const launch=el('button','Conversar','assistant-launch'),dialog=el('dialog',null,'assistant-dialog'),header=el('div',null,'assistant-header'),title=el('h2','Assistente Ritmo'),close=el('button','Fechar','secondary');
  dialog.id='ritmo-assistant';title.id='assistant-title';dialog.setAttribute('aria-labelledby',title.id);launch.type=close.type='button';launch.setAttribute('aria-haspopup','dialog');
  header.append(title,close);const hint=el('p','Pergunte sobre suas refeições e tarefas. Sem assinatura de IA.','smallnote'),log=el('div',null,'assistant-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');
  const form=el('form',null,'assistant-form'),label=el('label','Sua pergunta'),input=el('input'),send=el('button','Enviar','primary');input.type='text';input.maxLength=500;input.required=true;input.placeholder='O que falta fazer hoje?';label.append(input);send.type='submit';form.append(label,send);
  const chips=el('div',null,'assistant-chips');let last='';
  const canSpeak='speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
  const stop=()=>{if(canSpeak)window.speechSynthesis.cancel();};
  function speak(text){stop();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='pt-BR';utterance.rate=1;window.speechSynthesis.speak(utterance);}
  function bubble(text,mine){const box=el('div',null,'assistant-bubble'+(mine?' assistant-mine':''));box.append(el('p',text));if(!mine&&canSpeak){const listen=el('button','Ouvir resposta','secondary');listen.type='button';listen.onclick=()=>speak(text);box.append(listen);}log.append(box);while(log.children.length>24)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;}
  function ask(question){bubble(question,true);try{const nextDay=/amanha/.test(normalize(question));last=answer(question,snapshot(nextDay?1:0));bubble(last,false);if(/^leia|^ler|^fale/.test(normalize(question))&&canSpeak)speak(last);}catch{bubble('Não consegui consultar sua rotina agora. Feche o chat, confira a sincronização e tente novamente.',false);}}
  for(const text of ['Tarefas de hoje','Próxima refeição','O que já concluí?']){const chip=el('button',text,'secondary');chip.type='button';chip.onclick=()=>ask(text);chips.append(chip);}
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;input.value='';ask(text);input.focus();};
  const footer=el('div',null,'assistant-footer');let recognition;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(Recognition){const mic=el('button','Falar pergunta','secondary');mic.type='button';mic.onclick=()=>{stop();try{recognition=new Recognition();recognition.lang='pt-BR';recognition.interimResults=false;recognition.maxAlternatives=1;mic.disabled=true;mic.textContent='Ouvindo…';recognition.onresult=e=>{const transcript=e.results?.[0]?.[0]?.transcript;if(transcript){ask(transcript.slice(0,500));if(canSpeak)speak(last);}};recognition.onend=()=>{mic.disabled=false;mic.textContent='Falar pergunta';};recognition.onerror=()=>{bubble('O ditado não ficou disponível. Você pode digitar sua pergunta abaixo.',false);};recognition.start();}catch{mic.disabled=false;mic.textContent='Falar pergunta';bubble('O ditado não ficou disponível. Digite sua pergunta abaixo.',false);}};footer.append(mic);}
  if(canSpeak){const silence=el('button','Parar áudio','secondary');silence.type='button';silence.onclick=stop;footer.append(silence);}
  dialog.append(header,hint,chips,log,form,footer);document.getElementById('app-shell').append(launch);document.body.append(dialog);
  launch.onclick=()=>{dialog.showModal();if(!log.children.length)bubble(answer('',snapshot(0)),false);input.focus();};close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stop();recognition?.abort();});
 }
 const api={answer,mount};if(typeof module==='object'&&module.exports)module.exports=api;else root.RitmoAssistant=api;
})(typeof window==='object'?window:globalThis);

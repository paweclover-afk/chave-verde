const {test}=require('node:test'),assert=require('node:assert/strict');
const {answer}=require('../ritmo/assistant.js');
const data={name:'Teste',date:'2026-12-06',dateLabel:'06/12/2026',time:'09:00',water:1.5,tasks:[{name:'Ler',time:'10:00',done:false},{name:'Café',time:'07:00',done:true}],meals:[{title:'Refeição 1',time:'07:00',text:'Porção A'},{title:'Refeição 3 · Pós-treino',time:'10:30',text:'Porção B'}]};
test('consulta tarefas e progresso sem alterar registros',()=>{
 const before=JSON.stringify(data);assert.match(answer('O que falta fazer hoje?',data),/10:00 — Ler/);assert.doesNotMatch(answer('O que falta fazer hoje?',data),/07:00 — Café/);assert.match(answer('o que já concluí?',data),/1 de 2 tarefas \(50%\)/);assert.equal(JSON.stringify(data),before);
});
test('próxima refeição e pós-treino usam horários e porções cadastrados',()=>{
 const text=answer('Qual é minha próxima refeição?',data);assert.match(text,/10:30/);assert.match(text,/Porção B/);assert.doesNotMatch(text,/Porção A/);
 assert.match(answer('Leia meu pós-treino',data),/Porção B/);
 assert.match(answer('refeição 1',data),/Porção A/);
});
test('conta vazia e pergunta desconhecida não inventam refeições ou conselhos',()=>{
 assert.match(answer('minhas refeições',{...data,meals:[]}),/Ainda não/);
 assert.match(answer('Quanto devo comer?',{...data,meals:[]}),/Ainda não/);
 assert.match(answer('qual é o melhor investimento?',data),/plano cadastrado/);
 assert.match(answer('água',data),/1,5 litros/);
 assert.doesNotMatch(answer('tarefas',{...data,name:'Outra',tasks:[]}),/Café|Ler/);
});

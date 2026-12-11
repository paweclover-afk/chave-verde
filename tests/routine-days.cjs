const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../ritmo/tracker.js');
const routine={id:'weekly',name:'Leitura',time:'08:00',details:'',category:'study',done:false,from:'2026-12-11'};
test('rotina aceita vários dias e mantém formatos anteriores',()=>{
 for(const repeat of [['1','3','5'],'daily','2'])assert.doesNotThrow(()=>T.validateDaybyday({routines:[{...routine,repeat}]}));
 for(const repeat of [[],['1','1'],['7'],['daily'],[1]])assert.throws(()=>T.validateDaybyday({routines:[{...routine,repeat}]}));
});
test('agenda inclui rotina somente nos dias selecionados',()=>{
 const source=fs.readFileSync(require.resolve('../ritmo/app.js'),'utf8');
 const condition=source.match(/!\((routine.repeat==='daily'.*?)\)\|\|state.daybyday/)[1];
 for(let day=0;day<7;day++)assert.equal(vm.runInNewContext(condition,{routine:{repeat:['1','3','5']},weekday:String(day)}),[1,3,5].includes(day));
 assert.equal(vm.runInNewContext(condition,{routine:{repeat:'daily'},weekday:'0'}),true);
 assert.equal(vm.runInNewContext(condition,{routine:{repeat:'2'},weekday:'2'}),true);
});

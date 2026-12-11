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

test('atividade única futura salva na data escolhida e abre o mesmo dia',()=>{
 const source=fs.readFileSync(require.resolve('../ritmo/app.js'),'utf8');
 const body=source.slice(source.indexOf('function editDaybyday(item)')).split('form.onsubmit=event=>{')[1].split('\n };')[0];
 const state={daybyday:{'2026-12-11':{items:[]}}};let persisted=false;
 const context={event:{preventDefault(){}},error:{},window:{RitmoCloud:{blocked:()=>false}},name:{value:'Consulta'},time:{value:'09:00'},details:{value:''},category:{value:'self'},repeatChecks:[{checked:true,value:'once'}],item:undefined,d:'2026-12-11',activityDate:{value:'2027-01-15'},state,crypto:{randomUUID:()=> 'future-task'},daybydayItems:date=>(state.daybyday[date]??={items:[]}).items,persist:()=>{persisted=true;},dialog:{close(){}},switchView(){},toast(){},dateLabel:d=>d,selected:null};
 vm.runInNewContext('(function(){'+body+'})()',context);
 assert.equal(state.daybyday['2026-12-11'].items.length,0);
 assert.equal(state.daybyday['2027-01-15'].items[0].name,'Consulta');
 assert.equal(state.daybyday['2027-01-15'].items[0].done,false);
 assert.equal(context.selected.getFullYear(),2027);assert.equal(context.selected.getMonth(),0);assert.equal(context.selected.getDate(),15);assert.equal(persisted,true);
});

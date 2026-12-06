const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {validateDay}=require('../lib/ritmo.cjs');
test('preferência de tema só pode ser salva na configuração própria',()=>{
 const p={agenda:[],water:0,mobility:Array(6).fill(false),mealchoices:[0,3,5,6],selection:'off',sessions:[],notes:'',trainingTime:'07:00',preferences:{theme:'light'}};
 for(const theme of ['dark','light','carbon','ocean','forest'])assert.equal(validateDay('2000-01-04',{...p,preferences:{theme}},{workouts:[]}).preferences.theme,theme);
 assert.throws(()=>validateDay('2026-12-06',p,{workouts:[]}),/tema/);
 assert.throws(()=>validateDay('2000-01-04',{...p,preferences:{theme:'invalid'}},{workouts:[]}),/tema/);
});
test('tema troca imediatamente e preferências locais ficam separadas por conta',()=>{
 const storage=new Map(),events=[];
 const context={document:{documentElement:{dataset:{}},getElementById(){return null;},querySelector(){return null;}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{addEventListener(){},dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,values){this.type=type;this.detail=values.detail;}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../ritmo/theme.js'),'utf8'),context);
 const theme=context.window.RitmoTheme;
 theme.bindAccount('adilson');theme.set('light');assert.equal(theme.get(),'light');
 theme.bindAccount('leonarda');assert.equal(theme.get(),'dark');
 theme.bindAccount('adilson');assert.equal(theme.get(),'light');
 theme.bindAccount('adilson','dark');assert.equal(theme.get(),'dark');
 for(const id of ['carbon','ocean','forest']){theme.set(id);assert.equal(theme.get(),id);assert.equal(context.document.documentElement.dataset.theme,'dark');}
 assert.equal(events.length,4);assert.equal(events[0].detail.theme,'light');
});

const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {validateDay}=require('../lib/ritmo.cjs');
test('preferência de tema só pode ser salva na configuração própria',()=>{
 const p={agenda:[],water:0,mobility:Array(6).fill(false),mealchoices:[0,3,5,6],selection:'off',sessions:[],notes:'',trainingTime:'07:00',preferences:{theme:'light'}};
 for(const theme of ['dark','light','carbon','ocean','forest','arete'])assert.equal(validateDay('2000-01-04',{...p,preferences:{theme}},{workouts:[]}).preferences.theme,theme);
 assert.throws(()=>validateDay('2026-12-06',p,{workouts:[]}),/tema/);
 assert.throws(()=>validateDay('2000-01-04',{...p,preferences:{theme:'invalid'}},{workouts:[]}),/tema/);
});
test('tema troca imediatamente e preferências locais ficam separadas por conta',()=>{
 const storage=new Map(),events=[];
 const context={document:{documentElement:{dataset:{}},getElementById(){return null;},querySelector(){return null;}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{addEventListener(){},dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,values){this.type=type;this.detail=values.detail;}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../ritmo/theme.js'),'utf8'),context);
 const theme=context.window.RitmoTheme;
 theme.bindAccount('adilson');theme.set('light');assert.equal(theme.get(),'light');
 theme.bindAccount('leonarda');assert.equal(theme.get(),'carbon');assert.equal(theme.needsChoice(),true);
 theme.bindAccount('adilson');assert.equal(theme.get(),'light');
 theme.bindAccount('adilson','dark');assert.equal(theme.get(),'dark');
 for(const id of ['carbon','ocean','forest','arete']){theme.set(id);assert.equal(theme.get(),id);assert.equal(context.document.documentElement.dataset.theme,'dark');}
 assert.equal(events.length,5);assert.equal(events[0].detail.theme,'light');
});

test('login é neutro mesmo com tema rosa antigo, e escolha continua por conta',()=>{
 const storage=new Map([['ritmo-black-pink-v1','dark'],['ritmo-theme-adilson','ocean']]),events=[];
 const context={document:{documentElement:{dataset:{}},getElementById(){return null;},querySelector(){return null;}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{addEventListener(){},dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,values){this.type=type;this.detail=values.detail;}}};
 const source=fs.readFileSync(require.resolve('../ritmo/theme.js'),'utf8');vm.runInNewContext(source,context);const theme=context.window.RitmoTheme;
 assert.equal(theme.get(),'carbon');assert.equal(context.document.documentElement.dataset.auth,'guest');assert.equal(theme.needsChoice(),false);
 theme.bindAccount('adilson');assert.equal(theme.get(),'ocean');assert.equal(theme.needsChoice(),false);
 theme.set('carbon');assert.equal(storage.get('ritmo-theme-adilson'),'carbon');
 theme.guest();assert.equal(theme.get(),'carbon');assert.equal(context.document.documentElement.dataset.auth,'guest');
 theme.bindAccount('leonarda','dark');assert.equal(theme.get(),'dark');assert.equal(theme.needsChoice(),false);
 theme.bindAccount('new-account');assert.equal(theme.needsChoice(),true);theme.set('forest');assert.equal(theme.needsChoice(),false);
 vm.runInNewContext(source,context);assert.equal(context.window.RitmoTheme.get(),'carbon');context.window.RitmoTheme.bindAccount('new-account');assert.equal(context.window.RitmoTheme.get(),'forest');
 context.window.RitmoTheme.bindAccount('new-account','light');assert.equal(context.window.RitmoTheme.get(),'light');
});

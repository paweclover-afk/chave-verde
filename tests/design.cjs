const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const profile=fs.readFileSync(require.resolve('../ritmo/profile.css'),'utf8'),theme=fs.readFileSync(require.resolve('../ritmo/theme.css'),'utf8'),app=fs.readFileSync(require.resolve('../ritmo/app.js'),'utf8');
const vars=body=>Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[\da-f]{6}|#[\da-f]{3})(?![\da-f])/gi)].map(m=>[m[1],m[2]]));
const rule=(css,selector)=>css.split(selector+'{')[1].split('}')[0];
function luminance(hex){if(hex.length===4)hex='#'+hex.slice(1).split('').map(x=>x+x).join('');const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('seis paletas mantêm contraste nos textos e no botão principal',()=>{
 const dark=vars(rule(theme,':root[data-theme=dark]'));
 for(const name of ['dark','carbon','ocean','forest','light','arete']){
  const p={...dark,...vars(rule(profile,name==='light'?':root[data-theme=light]':':root[data-palette='+name+']'))};
  for(const [a,b] of [['ink','bg'],['ink','panel'],['muted','panel'],['accent-ink','green']])assert.ok(contrast(p[a],p[b])>=4.5,name+': '+a+'/'+b+' = '+contrast(p[a],p[b]));
 }
});
class E{constructor(tag,text,cls){this.tag=tag;this.text=text;this.cls=cls;this.children=[];this.attrs={};this.dataset={};}append(...children){this.children.push(...children);}setAttribute(k,v){this.attrs[k]=v;}}
test('opções compactas têm estado acessível e seleção aciona somente o tema escolhido',()=>{
 let selected=0;const source=app.slice(app.indexOf('function themeOption('),app.indexOf('function renderProfile()'));
 const option=vm.runInNewContext(source+';themeOption',{el:(...args)=>new E(...args),window:{RitmoTheme:{get:()=> 'carbon'}}})({id:'carbon',name:'Preto Carbon',description:'Grafite'},()=>selected++);
 assert.equal(option.attrs['aria-pressed'],'true');assert.equal(option.children[0].attrs['aria-hidden'],'true');assert.equal(option.children[2].text,'✓');option.onclick();assert.equal(selected,1);
});
test('detalhes de sincronização podem ser abertos e problemas sinalizam expansão',()=>{
 const state={dataset:{}},details={dataset:{}},button={dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;}};state.closest=()=>details;
 const source=app.slice(app.indexOf('function updateHomeSync(){'),app.indexOf("$('home-online').onclick="));
 const update=vm.runInNewContext(source+';updateHomeSync',{$:id=>id==='cloudstatus'?state:button});
 state.dataset.kind='saved';update();assert.equal(button.textContent,'Salvo online');assert.equal(button.attrs['aria-expanded'],'false');
 details.dataset.expanded='true';update();assert.equal(button.attrs['aria-expanded'],'true');
 details.dataset.expanded='false';details.dataset.attention='true';state.dataset.kind='error';update();assert.equal(button.textContent,'Verificar sincronização');assert.equal(button.attrs['aria-expanded'],'true');
});


test('anel usa a mesma contagem de tarefas: vazio, parcial, completo e desmarcado',()=>{
 const nodes=Object.fromEntries(['activitycount','home-percent','activity-ring','activity-ring-fill'].map(id=>[id,{style:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;}}]));
 const source=app.slice(app.indexOf('function updateActivityProgress('),app.indexOf('function renderHomeLayout('));
 const update=vm.runInNewContext(source+';updateActivityProgress',{$:id=>nodes[id]});
 for(const [done,total,pct] of [[0,0,0],[3,4,75],[4,4,100],[2,4,50],[3,5,60]]){
  update(done,total);assert.equal(nodes['home-percent'].textContent,pct+'%');assert.equal(nodes['activitycount'].textContent,done+' de '+total+' tarefas');assert.equal(nodes['activity-ring'].attrs['aria-valuenow'],String(pct));assert.equal(nodes['activity-ring-fill'].style.strokeDashoffset,String(100-pct));
 }
});

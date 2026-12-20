(function(){
 'use strict';
 const root=document.documentElement;let accountKey=null,choiceNeeded=false;
 const themes=[{id:'arete',name:'ARETÉ',description:'Preto quente, dourado suave e marfim.'},{id:'dark',name:'Preto e rosa',description:'Fundo preto com destaques em rosa.'},{id:'light',name:'Claro',description:'Fundo claro com detalhes em verde.'},{id:'carbon',name:'Preto Carbon',description:'Preto profundo com textura discreta de carbono.'},{id:'ocean',name:'Oceano',description:'Azul profundo com detalhes em azul-céu.'},{id:'forest',name:'Floresta',description:'Verde escuro com detalhes em menta.'}];
 const valid=theme=>themes.some(t=>t.id===theme);
 function read(key){try{return localStorage.getItem(key);}catch{return null;}}
 // The public login never inherits a previous user's palette.
 root.dataset.theme='dark';root.dataset.palette='carbon';root.dataset.auth='guest';
 function updateTheme(){const dark=root.dataset.theme==='dark',button=document.getElementById('theme-toggle');if(button){button.textContent='Tema: '+(dark?'Preto e rosa':'Claro');button.setAttribute('aria-pressed',String(dark));button.setAttribute('aria-label',dark?'Ativar tema claro':'Ativar tema escuro');}document.querySelector('meta[name="theme-color"]')?.setAttribute('content',({arete:'#141210',carbon:'#0b0d10',ocean:'#0b0f14',forest:'#0c100e'})[root.dataset.palette]||(dark?'#050505':'#f5f6f2'));}
 function set(theme,notify=true,store=true){if(!valid(theme))return;root.dataset.theme=theme==='light'?'light':'dark';root.dataset.palette=theme;if(accountKey&&store){try{localStorage.setItem(accountKey,theme);}catch{}choiceNeeded=false;}updateTheme();if(notify&&accountKey)window.dispatchEvent(new CustomEvent('ritmo-theme-change',{detail:{theme}}));}
 window.RitmoTheme={themes,get:()=>root.dataset.palette,set,needsChoice:()=>choiceNeeded,guest(){accountKey=null;choiceNeeded=false;root.dataset.auth='guest';set('carbon',false);},bindAccount(id,online){
  accountKey='ritmo-theme-'+id;const local=read(accountKey),saved=valid(online)?online:valid(local)?local:null;
  root.dataset.auth='signed-in';set(saved||'carbon',false,!!saved);choiceNeeded=!saved;
 }};
 updateTheme();let promptEvent=null;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;const native=document.getElementById('install-native');if(native)native.hidden=false;});
 window.addEventListener('appinstalled',()=>{promptEvent=null;document.getElementById('install-app').hidden=true;document.getElementById('install-help').close();});
 window.addEventListener('DOMContentLoaded',()=>{
  updateTheme();const dialog=document.getElementById('install-help'),install=document.getElementById('install-app');
  const toggle=document.getElementById('theme-toggle');if(toggle)toggle.onclick=()=>set(root.dataset.theme==='dark'?'light':'dark');
  if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
  install.onclick=()=>{document.getElementById('install-native').hidden=!promptEvent;document.getElementById('install-status').textContent='';dialog.showModal();};
  document.getElementById('install-close').onclick=()=>dialog.close();
  document.getElementById('install-confirm').onclick=async()=>{if(!promptEvent)return;const event=promptEvent;promptEvent=null;document.getElementById('install-native').hidden=true;try{await event.prompt();const choice=await event.userChoice;document.getElementById('install-status').textContent=choice.outcome==='accepted'?'Instalação solicitada. Confira o ícone na tela inicial.':'Você pode instalar depois, seguindo as instruções acima.';}catch{document.getElementById('install-status').textContent='Siga as instruções do seu navegador acima para adicionar à tela inicial.';}};
  if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/ritmo/sw.js',{scope:'/ritmo/',updateViaCache:'none'}).catch(()=>{});
 });
})();

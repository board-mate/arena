// Minimal DOM boundary for exercising the actual UI module without a browser.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture({game='idolalive',query='?mode=solo',store=new Map(),fetch}={}){
 let html='',cache=new Map();const handlers={};
 const make=(key,attrs='')=>{if(cache.has(key))return cache.get(key);const dataset={};for(const m of attrs.matchAll(/data-([\w-]+)="([^"]*)"/g))dataset[m[1].replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=m[2];const e={dataset,content:game,textContent:'',value:'',handlers:{},addEventListener(type,fn){this.handlers[type]=fn;}};cache.set(key,e);return e;};
 const app={get innerHTML(){return html;},set innerHTML(s){html=s;cache=new Map();},querySelector(q){const m=q.match(/^#([\w-]+)$/);if(!m||!html.includes(`id="${m[1]}"`))return null;return make(q);},querySelectorAll(q){const m=q.match(/^\[data-([\w-]+)\]$/);if(!m)return[];return [...html.matchAll(new RegExp(`<[^>]*data-${m[1]}="[^"]*"[^>]*>`,'g'))].map((x,i)=>make(q+i,x[0]));}};
 const sync={textContent:''},storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const ctx={console,JSON,Math,Date,Map,Set,URLSearchParams,confirm:()=>true,localStorage:storage,sessionStorage:storage,location:{search:query},document:{querySelector:q=>q==='#app'?app:q==='#sync'?sync:q.startsWith('meta')?{content:game}:app.querySelector(q),addEventListener(){}},window:{BOARDMATE_CONFIG:{supabaseUrl:'http://test.invalid',supabaseAnonKey:'public-test'},addEventListener(name,fn){handlers[name]=fn;}},setInterval(){},setTimeout(){return 1;},clearTimeout(){},fetch};
 ctx.document.body={classList:{add(){}}};
 return {async load(E,D){Object.assign(ctx,E,D);vm.createContext(ctx);const source=fs.readFileSync(path.join(__dirname,'../arcade/ui.js'),'utf8').replace(/^import .*?;\r?\n/gm,'').replace(/boot\(\);\s*$/,'globalThis.bootReady=boot();');vm.runInContext(source,ctx);await ctx.bootReady;return this;},run:s=>vm.runInContext(s,ctx),app,sync,store,handlers,async click(selector,n=0){const e=selector.startsWith('#')?app.querySelector(selector):app.querySelectorAll(selector)[n];if(!e)throw Error('UI element missing: '+selector);const fn=e.onclick||e.handlers.click;if(!fn)throw Error('UI handler missing: '+selector);await fn({target:e});},html:()=>html};
}
module.exports={fixture};

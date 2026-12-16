const A=require('node:assert/strict'),{test,after}=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),C=require('istanbul-lib-coverage');
const script=n=>fs.readFileSync('baseline/'+n+'.js','utf8'), saveKey='lantern-tide-progress-v1';
const records=[];
function boot(disk=new Map(), unavailable=false,{missing=null,noCanvas=false}={}){
 const controls=new Map(), events=new Map(), render=[],steps=[],writes=[];
 const ids=new Map(['game','start','reset','intro','fruit','lamps','message'].map(id=>[id,{firstChild:{textContent:''},classList:{add(c){this[c]=true}}}]));
 const ctx={createLinearGradient:()=>({addColorStop(){}})}; for(const k of ['clearRect','fillRect','beginPath','arc','fill','moveTo','lineTo','save','translate','rotate','ellipse','restore','roundRect','fillText','stroke'])ctx[k]=(...args)=>render.push([k,...args]);
 Object.assign(ids.get('game'),{width:960,height:560,getContext:()=>noCanvas?null:ctx});
 for(const k of ['left','right','flipLeft','flipRight','invalid']){const e={dataset:{key:k},listeners:new Map(),setPointerCapture(id){this.capture=id},addEventListener(t,f){this.listeners.set(t,f)}};controls.set(k,e);}
 let cb,time=100,lastState;
 const box={document:{querySelector:q=>q===missing?null:ids.get(q.slice(1)),querySelectorAll:()=>[...controls.values()]},localStorage:{getItem(k){if(unavailable)throw Error('unavailable');return disk.get(k)??null},setItem(k,v){if(unavailable)throw Error('unavailable');writes.push(JSON.parse(v));disk.set(k,v)}},
 addEventListener:(k,f)=>events.set(k,f),requestAnimationFrame:f=>{cb=f;}};
 box.window=box;vm.createContext(box);vm.runInContext(script('engine'),box);
 const real=box.IslandEngine;
 box.IslandEngine={...real,step(s,k,dt){steps.push({...k});lastState=real.step(s,k,dt);return lastState}};
 records.push(box);
 vm.runInContext(script('game'),box);
 return {id:k=>ids.get(k),state:()=>lastState,steps,writes,render,real,disk, controls,frame(n=1){for(let i=0;i<n;i++){render.length=0;cb(time+=1000/60);}},key(type,key){let prevented=false;events.get(type)({key,preventDefault(){prevented=true}});return prevented},blur(){events.get('blur')()},pointer(key,type){const x=controls.get(key);x.listeners.get(type)({pointerId:7,preventDefault(){}});}};
}
test('Start gates simulation; keyboard release, blur and canceled touch clear real frame input',()=>{
 const u=boot();u.frame(3);A.equal(u.steps.length,0);A.ok(u.render.find(c=>c[0]==='clearRect'));A.equal(u.id('lamps').textContent,'0 / 3');A.equal(u.controls.get('invalid').listeners.size,0);
 u.id('start').onclick();A.equal(u.id('intro').classList.hidden,true);A.equal(u.key('keydown','ArrowRight'),true);A.equal(u.key('keydown','q'),false);
 u.frame(3);A.equal(u.steps.at(-1).right,true);A.equal(u.key('keyup','ArrowRight'),true);u.frame();A.equal(u.steps.at(-1).right,false);A.equal(u.key('keyup','q'),false);
 u.key('keydown','z');u.frame();A.equal(u.steps.at(-1).flipLeft,true);u.blur();u.frame();A.equal(u.steps.at(-1).flipLeft,false);
 u.pointer('left','pointerdown');A.equal(u.controls.get('left').capture,7);u.frame();A.equal(u.steps.at(-1).left,true);
 u.pointer('left','pointercancel');u.frame();A.equal(u.steps.at(-1).left,false);
 u.pointer('flipRight','pointerdown');u.frame();A.equal(u.steps.at(-1).flipRight,true);
 u.pointer('flipRight','lostpointercapture');u.frame();A.equal(u.steps.at(-1).flipRight,false);A.ok(u.writes.length>=1);
});
test('continues exact persisted progress, draws delivery HUD and resets progress once',()=>{
 const builder=boot(),s=builder.real.create();s.quest='carrying';s.checkpoint=1600;s.lit=[0,2];s.collected=[0];s.fruit=1;
 const disk=new Map([[saveKey,JSON.stringify(builder.real.saveProgress(s))]]);
 const u=boot(disk);A.match(u.id('start').firstChild.textContent,/Continue exploring/);u.frame();
 A.equal(u.id('fruit').textContent,'1');A.equal(u.id('lamps').textContent,'2 / 3');A.match(u.id('message').textContent,/Journey restored/);u.id('start').onclick();u.frame(320);A.match(u.id('message').textContent,/return the parcel/);
 A.ok(u.render.some(c=>c[0]==='fillRect'&&c[3]===16&&c[4]===14));
 u.id('reset').onclick();u.frame(3);A.equal(u.id('fruit').textContent,'0');A.equal(u.id('lamps').textContent,'0 / 3');
 const p=JSON.parse(disk.get(saveKey));A.equal(p.quest,'available');A.equal(p.checkpoint,100);const writes=u.writes.length;u.frame(3);A.equal(u.writes.length,writes);
});
test('plays with unavailable storage',()=>{
 const u=boot(new Map(),true);u.id('start').onclick();u.key('keydown','d');u.frame(4);A.equal(u.steps.at(-1).right,true);A.equal(u.writes.length,0);A.equal(u.id('fruit').textContent,'0');
});
test('missing canvas and missing 2D support give distinct startup errors',()=>{
 A.throws(()=>boot(new Map(),false,{missing:'#game'}),/Missing island element: #game/);
 A.throws(()=>boot(new Map(),false,{noCanvas:true}),/2D canvas unavailable/);
});
test('parcel art and the courier completion mark follow restored quest state',()=>{
 const active=new Map([[saveKey,JSON.stringify({version:1,fruit:0,collected:[],lit:[],checkpoint:900,won:false,quest:'active'})]]);
 const u=boot(active);u.frame();
 A.ok(u.render.some(c=>c[0]==='fillRect'&&c.slice(1).join(',')==='1488,388,24,24'));
 u.id('start').onclick();u.frame(320);
 A.match(u.id('message').textContent,/find the parcel/);
 const completed=new Map([[saveKey,JSON.stringify({version:1,fruit:2,collected:[],lit:[0,1,2],checkpoint:1600,won:true,quest:'done'})]]);
 const v=boot(completed);v.frame();
 A.equal(v.id('lamps').textContent,'3 / 3');
 A.equal(v.id('fruit').textContent,'2');
 A.ok(v.render.some(c=>c[0]==='fillText'&&c[1]==='✓'));
 v.id('start').onclick();v.frame(320);
 A.equal(v.id('message').textContent,'');
});
test('walking to a flipper, then pressing it, visibly raises its paddle',()=>{
 const u=boot();u.id('start').onclick();u.key('keydown','d');
 for(let i=0;i<180&&(u.state()?.x??0)<300;i++)u.frame();
 A.ok(u.state().x>=300&&u.state().x<350);
 u.key('keyup','d');u.pointer('flipLeft','pointerdown');u.frame();
 A.ok(u.state().vy<0);
 A.ok(u.render.some(c=>c[0]==='rotate'&&Math.abs(c[1]+.55)<1e-8));
 u.pointer('flipLeft','pointerup');u.frame();
 A.equal(u.steps.at(-1).flipLeft,false);
});
after(()=>{
 const m=C.createCoverageMap(require('./baseline/model-raw.json'));
 for(const b of records){for(const n of ['engine','game'])for(const k of ['branchMap','statementMap','fnMap'])A.deepEqual(JSON.parse(JSON.stringify(b.__coverage__[n+'.ts'][k])),require('./baseline/'+n+'.json')[k]);m.merge(JSON.parse(JSON.stringify(b.__coverage__)))}
 if(process.env.LANTERN_TIDE_COUNTERS)fs.writeFileSync(process.env.LANTERN_TIDE_COUNTERS,JSON.stringify(m));
 const rep={scope:m.files(),total:m.getCoverageSummary().toJSON(),files:Object.fromEntries(m.files().map(n=>[n,m.fileCoverageFor(n).toSummary().toJSON()]))};fs.writeFileSync('baseline/ui-report.json',JSON.stringify(rep,null,2)+'\n');console.log(rep.total.lines,rep.total.branches);
});

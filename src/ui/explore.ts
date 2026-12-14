import {span,bridge,centre,sites,vistas,river,roads,landId,vistaId,mainland} from '../domain/continent';
import {hollows,hollowId} from '../domain/landscape';
import {regions,frontierStart,roads as southRoads} from '../domain/frontier';
import {areas,places,inTown,waypoint,cityBlocks,trails,type Point} from '../domain/atlas';
import {distance,type Field} from '../domain/field';
import {activeWeapon,supplies} from '../domain/forge';
import {addItem} from '../app/state';
import {weaponId,rewardId} from '../data/items';
import {resources} from '../domain/workshop';
import {persist} from '../services/save';
import {el} from './router';

export function radar(f:Field){
  const canvas=el<HTMLCanvasElement>('radar'),c=canvas.getContext?.('2d');
  if(!c)return;
  c.clearRect(0,0,190,190);c.save();c.translate(95,95);
  const dot=(p:Point,r:number,color:string)=>{
    const x=(p.x-f.hero.x)*.22,y=(p.y-f.hero.y)*.22;
    if(x*x+y*y>8600)return;
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  c.strokeStyle='#bacaaa46';c.beginPath();c.arc(0,0,46,0,Math.PI*2);c.stroke();
  if(Math.abs(f.hero.x-450)<1250&&Math.abs(f.hero.y-1450)<900){
    c.fillStyle='#d4c6a03b';
    for(const [x,y,r,b] of cityBlocks)c.fillRect((x-f.hero.x)*.22,(y-f.hero.y)*.22,(r-x)*.22,(b-y)*.22);
  }
  for(const g of f.guards)dot(g,5,'#83c3e8');
  for(const m of f.mobs)if(m.hp>0)dot(m,m.boss?10:m.elite?7:5,m.boss?'#ffb33c':m.aggro?'#ff3838':'#d9826a');
  for(const p of f.caches)if(!f.state.opened?.includes(p.x+','+p.y))dot(p,5,'#ffdc71');
  if(f.goal){
    const n=waypoint(f.hero,f.goal),d=distance(f.hero,n)||1;
    c.strokeStyle='#74e4d8';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(78*(n.x-f.hero.x)/d,78*(n.y-f.hero.y)/d);c.stroke();
  }
  dot(f.hero,7,'white');c.restore();
}

export function chart(f:Field){
  const root=el('town-body');
  root.insertAdjacentHTML('afterbegin',`<section class="chart"><div class="row"><button class="btn small" id="minus">−</button><button class="btn small" id="locate">К герою</button><button class="btn small" id="plus">+</button></div>
    <canvas id="survey" width="720" height="520"></canvas><div id="selected"></div>
    <details><summary>Логова боссов</summary><div id="dens"></div></details>
    <button id="district" class="btn small">Весь мир · 10 × 10 км</button><small> Перетаскивай карту. Бирюзовые камни открыты. Коснись метки, чтобы выбрать путь или переход.</small></section>`);
  const canvas=el<HTMLCanvasElement>('survey'),c=canvas.getContext('2d')!;
  let x=f.hero.x,y=f.hero.y,z=1;
  const scales=[2100,6000,20000,50000,span*720/520];
  const points=[...places.slice(0,8).map((p,id)=>({...p,id,name:areas[id]})),
    ...regions.map((p,i)=>({...p,id:frontierStart+i})),...sites.map((p,i)=>({...p,id:landId+i})),
    ...vistas.map((p,i)=>({...p,id:vistaId+i})),...hollows.map((p,i)=>({...p,name:p.boss+' · '+p.level,id:hollowId+i}))];
  const xy=(p:Point):[number,number]=>[360+(p.x-x)*720/scales[z],260+(p.y-y)*720/scales[z]];
  const route=(id:number,text:string)=>`<button class="btn" data-action="route" data-arg1="${id}">${text}</button>`;
  function draw(){
    const clamp=(n:number,mid:number,view:number)=>mid+Math.max(-1,Math.min(1,(n-mid)/Math.max(1,(span-view)/2)))*Math.max(0,(span-view)/2);
    x=clamp(x,bridge,scales[z]);y=clamp(y,centre,scales[z]*520/720);
    c.fillStyle='#0a1116';c.fillRect(0,0,720,520);
    c.save();c.beginPath();
    c.rect(...xy({x:bridge-span/2,y:centre-span/2}),span*720/scales[z],span*720/scales[z]);c.clip();
    const ground=c.createLinearGradient(30,0,630,520);
    ground.addColorStop(0,'#394b47');ground.addColorStop(.6,'#48513c');ground.addColorStop(1,'#524938');
    c.fillStyle=ground;c.fillRect(0,0,720,520);
    if(z<2)for(const [l,t,r,b] of cityBlocks){
      c.fillStyle='#251f19b0';c.fillRect(...xy({x:l,y:t}),(r-l)*720/scales[z],(b-t)*720/scales[z]);
    }
    function line(list:Point[],color:string,size:number){
      c.beginPath();for(const p of list)c.lineTo(...xy(p));c.strokeStyle=color;c.lineWidth=size;c.stroke();
    }
    line(Array.from({length:201},(_,i)=>{const b=y+(i-100)*scales[z]/200;return {x:river(b),y:b}}),'#477e91',Math.max(3,330*720/scales[z]));
    for(const road of roads)line(road,'#bea674',Math.max(1,60*720/scales[z]));
    for(const road of southRoads)line(road,'#a78b63',3);
    for(const t of trails)line(t.flatMap((x,i)=>i%2?[]:[{x,y:t[i+1]}]),'#b79c69',3);
    line(Array.from({length:60},(_,i)=>{const y=1450-i*41;return {x:450+Math.sin(y/105)*44,y}}),'#bea674',4);line([{x:-721,y:1450},{x:1621,y:1450}],'#bea674',4);
    line([places[0],regions[0]],'#bea674',4);
    const fog=document.createElement('canvas');fog.width=720;fog.height=520;
    const mask=fog.getContext('2d')!;mask.fillStyle='#09141dec';mask.fillRect(0,0,720,520);
    mask.globalCompositeOperation='destination-out';
    const r=1200*720/scales[z];
    const cells=f.state.explored??[];
    for(const key of cells){
      const [a,b]=key.split(',').map(Number),[u,v]=xy({x:a*1000+500,y:b*1000+500});
      if(u< -r||v< -r||u>720+r||v>520+r)continue;
      const blur=mask.createRadialGradient(u,v,.67*r,u,v,r);
      blur.addColorStop(0,'#000');blur.addColorStop(1,'#0000');mask.fillStyle=blur;
      mask.fillRect(u-r,v-r,2*r,2*r);
    }
    c.drawImage(fog,0,0);
    if(z===4){
      c.strokeStyle='#716c55';c.lineWidth=3;c.strokeRect(101,1,518,518);
      for(const road of roads)line(road,'#90836673',1.7);
      line(Array.from({length:101},(_,i)=>{const y=centre-span/2+i*1000;return {x:river(y),y}}),'#498495',4);
    }
    const labels:number[][]=[];
    c.font='bold 23px system-ui';c.lineWidth=5;c.strokeStyle='#111d20';
    for(const p of points){
      const [u,v]=xy(p);
      if(u<0||u>720||v<0||v>520)continue;
      const found=unlocked(p.id);
      const seen=found||distance(p,f.hero)<1100||cells.includes(Math.floor(p.x/1000)+','+Math.floor(p.y/1000));
      c.fillStyle='boss' in p?'#ee835b':found?'#7ce1c7':seen?'#e5b55e':'#738384';
      c.beginPath();c.arc(u,v,found?10:6,0,Math.PI*2);c.fill();
      if(z===4 && 'boss' in p){
        c.fillStyle='#ffae73';c.font='bold 20px system-ui';
        const den=hollows[p.id-hollowId];
        const title=den.boss.split(' ')[0]+' '+den.level;
        const lineY=v+[25,25,-14,-13,-13,-14][p.id-hollowId];
        const tx=Math.max(106,Math.min(613-c.measureText(title).width,u+(p.id===hollowId? -146:10)));
        c.strokeText(title,tx,lineY);c.fillText(title,tx,lineY);c.font='bold 23px system-ui';
        continue;
      }
      if(z===4 || !seen && !('boss' in p)||labels.some(([a,b])=>Math.abs(a-u)<180&&Math.abs(b-v)<34))continue;
      labels.push([u,v]);c.fillStyle='#faebca';
      const inset=5;
      const left=Math.max(inset,Math.min(720-inset-c.measureText(p.name).width,u-45));
      c.strokeText(p.name,left,v-14);c.fillText(p.name,left,v-14);
    }
    c.fillStyle='white';c.beginPath();c.arc(...xy(f.hero),8,0,Math.PI*2);c.fill();
    c.restore();c.fillStyle='#faebca';c.font='bold 20px system-ui';
    c.fillText(z===4?'10 × 10 км':(scales[z]/10000)+' км',18,504);
    if(z<3)for(const chest of f.caches){
      if(distance(chest,f.hero)>800 || f.state.opened?.includes(chest.x+','+chest.y))continue;
      c.fillStyle='#ffcf69';c.fillRect(...xy(chest),11,11);
    }
  }
  function unlocked(id:number){
    return id===0||id===landId||id>=landId&&!!f.state.landmarks?.includes(id-landId)||id>=frontierStart&&id<landId&&!!f.state.stonesFound?.includes(id);
  }
  function select(p:typeof points[number]){
    const town=p.id===0,abroad=mainland(f.hero);
    const action=town?(abroad?'mainland':'cross'):p.id>=landId?'mainland':'cross';
    const can=unlocked(p.id)&&(action==='mainland'?abroad||inTown(f.hero):f.resting);
    const id=town?(abroad?-1:0):p.id>=landId?p.id-landId:p.id;
    el('selected').innerHTML=`<b>${p.name} · ${Math.round(distance(f.hero,p)/10)} м</b>${route(p.id,'Путь')}${can?'<button class="btn gold" data-action="town" data-arg1="'+action+'" data-arg2="'+id+'">Перейти</button>':''}`;
  }
  const dens=el('dens');
  for(const [i,p] of hollows.entries()){
    const btn=document.createElement('button');
    btn.className='btn small';
    btn.textContent=p.boss+' · ур. '+p.level;
    btn.onclick=()=>{
      x=p.x;y=p.y;z=1;draw();
      select(points.find(q=>q.id===hollowId+i)!);
      dens.closest('details')!.open=false;
    };
    dens.append(btn);
  }
  let start:Point|undefined,ox=0,oy=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY};ox=x;oy=y;};
  canvas.onpointermove=e=>{if(start){x=ox-(e.clientX-start.x)*scales[z]/canvas.clientWidth;y=oy-(e.clientY-start.y)*scales[z]/canvas.clientWidth;draw();}};
  canvas.onpointercancel=()=>start=undefined;
  canvas.onpointerup=e=>{
    if(!start)return;
    const click=Math.hypot(e.clientX-start.x,e.clientY-start.y)<7;start=undefined;if(!click)return;
    const rect=canvas.getBoundingClientRect();
    const d=(p:Point)=>{const [u,v]=xy(p);return Math.hypot(u-(e.clientX-rect.left)*720/rect.width,v-(e.clientY-rect.top)*520/rect.height);};
    const p=points.slice().sort((a,b)=>d(a)-d(b))[0];if(d(p)<38)select(p);
  };
  el('district').onclick=()=>{x=bridge;y=centre;z=4;draw();};
  el('plus').onclick=()=>{z=Math.max(0,z-1);draw();};
  el('minus').onclick=()=>{z=Math.min(4,z+1);draw();};
  el('locate').onclick=()=>{x=f.hero.x;y=f.hero.y;z=0;draw();};
  draw();
}

export function lab(f:Field){
  const s=f.state;
  el('town-body').innerHTML=`<p>Только для альфы. Выдача сохраняется в текущем тестовом профиле.</p>
  <label>Уровень героя <input id="testlevel" type="number" min="1" max="50" value="${s.level}"></label>
  <label>Заточка в руках <input id="testplus" type="number" min="0" max="10" value="${activeWeapon(s).level}"></label>
  <button class="btn" id="testapply">Применить уровень и заточку</button>
  <button class="btn" id="testgear">Выдать комплект своего класса в сумку</button>
  <button class="btn" id="testmat">Выдать материалы и руны</button><p id="labresult"></p>`;
  const done=(msg:string)=>{persist(s);f.refresh();el('labresult').textContent=msg;};
  el('testapply').onclick=()=>{
    const l=el<HTMLInputElement>('testlevel').valueAsNumber,k=el<HTMLInputElement>('testplus').valueAsNumber;
    if(!Number.isInteger(l)||l<1||l>50||!Number.isInteger(k)||k<0||k>10){el('labresult').textContent='Уровень 1–50, заточка 0–10';return;}
    if(l<s.level){el('labresult').textContent='Снижение уровня заблокировано для сохранения экипировки.';return;}
    if(l!==s.level)s.xp=0;s.level=l;activeWeapon(s).level=k;done('Герой · '+l+' ур. / +'+k);
  };
  el('testgear').onclick=()=>{for(const id of [weaponId(s.cls,s.level,s.level>=25?4:2),rewardId('twilight_aegis',s.cls),'storm_eye'])addItem(id);done('Три предмета добавлены');};
  el('testmat').onclick=()=>{const bag=s.materials??={};for(const r of resources)bag[r]=(bag[r]??0)+30;supplies(s).runes+=100;done('+30 каждого ресурса, +100 рун');};
}

import { hollows,hollowId } from './landscape';
import { Convoy,convoyId,siegeId } from './convoy';
import { guardians,vistas,vistaId } from './continent';
import { firstWarden,leash,mitigation,ranged,beast,southernSpecies,threat,wildCamps } from './threat';
import { learned,unlocks,type Action } from './mastery';
import { harvest,supplyOrder } from './workshop';
import { weaponId,rewardId } from '../data/items';
import { mainland,landId,sites,patrols,camp,cellSize,wreck,wreckId,coaches } from './continent';
import { frontierStart,regions,southern } from './frontier';
import { beacons, chargeRadius, chargeTime, harborId, landing, arena, leviathan, offers, struck, surge, type Beacon, type Surge } from './harbor';
import { training } from './talents';
import { hunts, ready, trace, unlocked, closeHall } from './seals';
import { recordKill } from './bounties';
import { getGame, statsOf, addXp, addItem, addGold } from '../app/state';
import { bonuses, activeWeapon, forge, keys, stones, supplies } from './forge';
import { findItem } from '../data/items';

import { inHarbor, inCave, inTown, move, places, areas, pass, caveWall, type Point } from './atlas';
export { area, areas, width, height, north, type Point } from './atlas';
export const distance = (a: Point, b: Point) => Math.hypot(a.x-b.x, a.y-b.y);
const clamp = (x: number, limit: number) => Math.max(0, Math.min(limit,x));
const species = [
  {name:'Грабитель', hp:360, atk:56, xp:16, item:'rust_blade', chance:0.07},
  {name:'Разведчик', hp:460, atk:68, xp:21, item:'wooden_charm', chance:0.06},
  {name:'Литейщик', hp:810, atk:98, xp:36, item:'bone_dagger', chance:0.06},
  {name:'Часовой', hp:1140, atk:117, xp:49, item:'shadow_plate', chance:0.045},
  {name:'Пикинёр', hp:1420, atk:146, xp:65, item:'moon_lance', chance:0.04},
  {name:'Пепельный кантор', hp:4800, atk:225, xp:175, item:'ash_blade', chance:0.025},
  {name:'Инейник', hp:1820, atk:164, xp:85, item:'wolf_fang', chance:0.05},
  {name:'Ледяной часовой', hp:2320, atk:196, xp:112, item:'twilight_aegis', chance:0.02},
  {name:'Собиратель зим', hp:7600, atk:265, xp:320, item:'frost_heart', chance:0.04},
  {name:'Ловчий', hp:510, atk:71, xp:24, item:'worn_mail', chance:0.065},
  {name:'Рудокоп', hp:1230, atk:134, xp:56, item:'moon_lance', chance:0.04},
  {name:hunts[0].name,hp:1950,atk:123,xp:104,item:'wolf_fang',chance:0.125},
  {name:hunts[1].name,hp:2800,atk:162,xp:146,item:'shadow_plate',chance:0.125},
  {name:'Хранитель корней',hp:6300,atk:218,xp:290,item:'root_crown',chance:0.08},
  {name:'Бронекраб',hp:720,atk:90,xp:33,item:'shadow_plate',chance:.035},
  {name:'Сирена',hp:865,atk:118,xp:47,item:'wolf_fang',chance:.035},
  {name:'Левиафан',hp:3900,atk:172,xp:215,item:'wave_breaker',chance:.035},
  ...southernSpecies,
];

type Group={key:string;level:number;champion:boolean;title?:string;form?:string};
function spawn(x:number,y:number,kind:number,storm=false,group?:Group,raider=false,guardian=-1,raid=0) {
  let def = storm && kind===leviathan?{...species[kind],hp:7800,atk:258,xp:380,chance:.07}:species[kind];
  if(raid===3)def={...def,name:'Князь дорог',hp:4700,atk:161,xp:240,item:'tribute',chance:.18};
  else if(raid)def={...def,name:raid===2?'Чёрный сборщик':'Грабитель тракта',hp:raid===2?2600:1080,atk:raid===2?126:87,xp:raid===2?170:55,chance:.08};
  const lord=guardians[guardian];
  if(lord){
    const {name,item,level}=lord;
    def={...def,name,item,hp:1200+level*660,atk:76+level*21,xp:level*42,chance:.1};
  }
  if(raider)def={...def,name:'Ворон · главарь налётчиков',hp:1440,atk:89,xp:95,chance:.12};
  if(group){
    const l=group.level;
    const title=kind===4?'Ратник изгнанников':kind===18?'Стрелок изгнанников':kind===19?'Заклинатель изгнанников':'Матёрый · '+def.name;
    def={...def,name:group.title??(group.champion?title:def.name),hp:Math.round((250+l*145+l*l*2)*Math.pow(1.014,l-1)*(group.champion?2.5:1)),
      atk:Math.round((40+l*14)*(group.champion?1.27:1)),xp:(15+l*10)*(group.champion?3:1)};
  }
  if(group?.form)def={...def,hp:def.hp*3,xp:def.xp*2,chance:.23};
  return {x,y,kind,def,group,raider,guardian,raid,level:raid===3?5:raid?raid===2?5:3:lord?lord.level:raider?3:group?.level??threat(kind,storm),hp:def.hp,home:{x,y},respawn:0,
    storm,landed:false,surge:undefined as Surge|undefined,turn:0,cleave:false,ring:false,
    elite:raider || !!group?.champion || kind===11 || kind===12,boss:!!group?.form || raid===3 || !!lord || kind===5 || kind===8 || kind===13 || kind===leviathan || kind>=firstWarden,
    shield:kind===14?130:kind===12?350:kind===3?200:kind===7?420:0,
    wait:1+((x+y)%23)/10,goal:{x,y},attack:0,warning:0,aim:{x,y},aggro:false,root:0,flash:0};
}
export function beastStrike(form:string,source:Point,target:Point,turn:number):Surge{
  const a=Math.atan2(target.y-source.y,target.x-source.x);
  const ray=(r:number,t=a,p=source)=>({x:p.x+r*Math.cos(t),y:p.y+r*Math.sin(t)});
  const ring=(n:number,r:number)=>Array.from({length:n},(_,i)=>ray(r,a+turn*.43+i*2*Math.PI/n,target));
  const line=(n:number,gap:number)=>Array.from({length:n},(_,i)=>ray(i*gap));
  switch(form){
    case 'dragon':return {centers:[...line(6,47),ray(151,a+.44),ray(151,a-.44),ray(211,a+.44),ray(211,a-.44)],radius:52,delay:1.55,hint:'Дыхание дракона · зайди за спину'};
    case 'cyclops':return {centers:[{...target}],radius:109,delay:1.62,hint:'Удар дубиной · выйди из круга'};
    case 'centaur':return {centers:line(8,38),radius:37,delay:.95,hint:'Выпад кентавра · шаг в сторону'};
    case 'scorpion':return {centers:[{...target},ray(77,a+1.57,target),ray(77,a-1.57,target)],radius:48,delay:1.12,hint:'Ядовитое жало · отойди назад'};
    case 'spider':return {centers:turn%2?[{...target},...ring(4,106)]:ring(8,117),radius:47,delay:1.25,hint:turn%2?'Укус · уйди от центра':'Паутина · останься внутри'};
    default:return {centers:[{...target},...ring(6,137)],radius:54,delay:1.65,hint:'Обвал · найди просвет между камнями'};
  }
}
export type Mob = ReturnType<typeof spawn>;
export type Effect = Point & { to: Point; color:string; text:string; life:number; burst:number };

export const rootStrike={back:25,reach:235,halfWidth:36,delay:1.1};

export const ultimatePower:Record<string,number>={warrior:4.2,ranger:3.6,mage:4.8};

function wander(m:Mob,dt:number,random:()=>number) {
  if (m.boss || m.elite || (m.wait-=dt)>0) return;
  const d=distance(m,m.goal);
  if(d<1) {
    const angle=random()*Math.PI*2;
    const radius=18+random()*35;
    m.goal={x:m.home.x+Math.cos(angle)*radius,y:m.home.y+Math.sin(angle)*radius};
    m.wait=1+random()*2;
    return;
  }
  const stride=Math.min(d,dt*29*.85);
  const x=m.x,y=m.y;
  move(m,(m.goal.x-x)*stride/d,(m.goal.y-y)*stride/d,m.kind===13);
  if(m.x===x && m.y===y)m.goal={...m.home};
}

export class Field {
  destination?:number;
  beacon?:Beacon;
  charging?:Beacon;
  charge=0;
  clearedPort=false;
  get goal(){
    if(this.destination!==undefined && this.destination>=vistaId)return vistas[this.destination-vistaId];
    if(this.destination!==undefined && this.destination>=hollowId)return hollows[this.destination-hollowId];
    if(this.destination===siegeId)return this.invader;
    if(this.destination===convoyId)return this.convoy.cart;
    if(this.destination===wreckId)return wreck;
    if(this.destination===harborId && this.beacon)return this.clearedPort?landing:arena;
    if(this.destination!==undefined && this.destination>=landId)return sites[this.destination-landId];
    return this.destination===undefined?undefined:places[this.destination];
  }

  get tracked(){
    const id=this.state.tracked;
    if(inHarbor(this.hero) && (this.clearedPort || id!=='shore' && id!=='tide'))return;
    return id;
  }

  get portHint(){
    if(!inHarbor(this.hero))return '';
    if(this.clearedPort)return 'Карта → Вернуться в город';
    if(this.beacon){
      const boss=this.mobs.find(m=>m.kind===leviathan && m.aggro);
      return boss?'Левиафан · '+boss.hp+' ОЗ':this.beacon.name+' · Левиафан на севере ↑';
    }
    return this.charging?'Зажигание · '+Math.floor(100*this.charge/chargeTime)+'%':'← Штиль · Встань в круг · Шторм →';
  }

  private resetPort(){
    this.beacon=this.charging=undefined;
    this.charge=0;
    this.clearedPort=false;
    this.mobs=this.mobs.filter(m=>m.kind!==leviathan);
    if(this.target?.kind===leviathan)this.target=null;
    if(this.destination===harborId)this.destination=undefined;
  }

  private signal(dt:number){
    if(this.beacon)return;
    const site=beacons.find(p=>distance(this.hero,p)<=chargeRadius);
    if(site!==this.charging)this.charge=0;
    this.charging=site;
    if(!site || (this.charge+=dt)<chargeTime)return;
    this.beacon=site;
    this.charging=undefined;
    this.mobs.push(spawn(arena.x,arena.y,leviathan,site.mode==='storm'));
    this.destination=harborId;
    this.tell(site.name+' · Левиафан · ур. '+threat(leviathan,site.mode==='storm')+' ↑');
  }

  get canSail(){
    return this.hp>0 && (inTown(this.hero) || (inHarbor(this.hero) &&
      (this.clearedPort || distance(this.hero,landing)<65) && !this.mobs.some(m=>m.hp>0 && m.aggro)));
  }

  ferry(){
    if(!this.canSail)return false;
    const town=inTown(this.hero);
    this.resetPort();
    this.hero=town?{...landing}:{x:450,y:1450};
    this.target=null;
    this.evade=0;
    this.effects=[];
    this.destination=town?harborId:undefined;
    this.tell(town?'Иди на север · встань в круг маяка':'Златоград · купец принимает жемчуг');
    return true;
  }

  tradePearls(id:string){
    const voyage=this.state.voyage;
    const offer=offers.find(o=>o.id===id);
    if(!inTown(this.hero) || !this.hp || !offer || !voyage || voyage.pearls<offer.price)return false;
    voyage.pearls-=offer.price;
    addItem(rewardId(id,this.state.cls),1,this.random);
    this.save();
    return true;
  }
  private get freeToTravel(){
    return this.hp>0 && !this.mobs.some(m=>m.hp>0 && m.aggro);
  }
  private restoreAmbush(){
    if(this.state.caravan==='fight' && !this.mobs.some(m=>m.raider))
      this.mobs.push(spawn(wreck.x+55,wreck.y,4,false,undefined,true));
  }
  caravan(action:string){
    const s=this.state;
    if(!this.freeToTravel || (!mainland(this.hero) && !inTown(this.hero)))return false;
    if(action==='start' && !s.caravan && inTown(this.hero)){
      if(!this.voyageTo(0))return false;
      s.caravan='mill';this.destination=landId+2;
      this.tell('Найди мельника · остановись у обелиска');
    }else if(action==='resume' && s.caravan && s.caravan!=='done'){
      if(s.caravan==='claim')return this.voyageTo(-1);
      if(inTown(this.hero) && !this.voyageTo(0))return false;
      this.destination=s.caravan==='mill'?landId+2:s.caravan==='fight'?wreckId:landId+3;
    }else if((action==='iron' || action==='amber') && s.caravan==='claim' && inTown(this.hero)){
      const bag=s.materials??={},key=action==='iron'?'Железо':'Янтарь';
      bag[key]=(bag[key]??0)+(key==='Железо'?8:5);
      s.gold+=180;s.caravan='done';
      this.tell('Обоз спасён · +180 золота · '+key+' · открыты рейсы');
    }else{
      if(action==='supply' && inTown(this.hero) && s.caravan==='done'){
        const order=supplyOrder(s);
        if(!s.materials || !order.ready)return false;
        s.materials[order.item]-=order.quantity;
        s.orders=(s.orders??0)+1;
        s.gold+=order.gold;
        this.save();return true;
      }
      const stop=coaches.find(c=>'ride'+c.index===action);
      if(!stop || !inTown(this.hero) || s.caravan!=='done' || s.gold<stop.fare)return false;
      this.hero={x:stop.x,y:stop.y};s.gold-=stop.fare;
      this.mounted=this.state.level>=10;this.evade=0;this.effects=[];this.target=null;
      this.destination=landId+stop.index;
      this.tell('Почтовый двор · до обелиска 600 м');
    }
    this.save();return true;
  }
  searchTime=0;
  private expeditionStep(dt:number,moving:boolean){
    const stage=this.state.caravan;
    if(stage!=='mill' && stage!=='deliver'){this.searchTime=0;return;}
    const source=stage==='mill'?2:3;
    if(distance(this.hero,sites[source])>105 || moving || !this.freeToTravel){
      this.searchTime=0;return;
    }
    this.searchTime+=dt;
    if(this.searchTime<1.5)return;
    this.searchTime=0;
    this.state.caravan=source===2?'fight':'claim';
    this.destination=source===2?wreckId:undefined;
    this.restoreAmbush();
    this.tell(source===2?'Следы колёс на востоке · победи Ворона':'Груз доставлен · на карте вернись за наградой');
    this.save();
  }
  voyageTo(index:number){
    const away=mainland(this.hero);
    if(this.state.caravan==='deliver' && index===3)return false;
    if(!this.freeToTravel || (!away && !inTown(this.hero)))return false;
    if(index===-1 && !away)return false;
    if(index!==-1 && (!sites[index] || (index!==0 && !this.state.landmarks?.includes(index))))return false;
    this.mounted=false;
    this.searchTime=0;
    const site=index===-1?places[0]:sites[index];
    this.hero={x:site.x,y:site.y+60};
    this.effects=[];this.evade=0;this.target=null;
    this.destination=index===0?landId+1:undefined;
    this.tell(index===-1?'Златоград':sites[index].name);
    return true;
  }
  get resting(){
    return this.hp>0 && !this.mobs.some(m=>m.hp>0 && m.aggro) &&
      (inTown(this.hero) || regions.some(r=>distance(r,this.hero)<95));
  }

  cross(index:number){
    if(!this.resting || (index!==0 && !this.state.stonesFound?.includes(index)))return false;
    const site=places[index];
    if(!site || (index!==0 && index<frontierStart))return false;
    this.hero={x:site.x,y:site.y+(index===0?0:68)};
    this.effects=[];this.evade=0;this.target=null;this.destination=undefined;
    this.tell('Путь камней · '+areas[index]);
    return true;
  }
  hero = {x:450,y:1370};
  mobs = [
    spawn(488,1040,0),spawn(270,905,1),spawn(665,928,0),spawn(430,838,1),
    spawn(108,936,0),spawn(790,900,1),spawn(275,803,2),spawn(570,775,2),
    spawn(205,680,3),spawn(460,605,3),spawn(705,560,2),spawn(313,395,4),
    spawn(621,365,4),spawn(places[3].x,places[3].y,5),
    spawn(352,-90,6),spawn(580,-132,6),spawn(175,-251,6),spawn(450,-278,7),
    spawn(695,-313,6),spawn(321,-405,7),spawn(635,-445,7),spawn(places[4].x,places[4].y,8),
    ...[9,10].flatMap(kind=>[[590,1190],[480,1050],[530,1090],[310,980],[465,800],[260,610],[435,416],[125,380]]
      .map(([x,y])=>spawn(kind===9?-x:900+x,y,kind))),
    spawn(1180,37,14),spawn(1540,37,14),spawn(1225,-246,15),spawn(1495,-246,15),
    ...guardians.map((g,i)=>spawn(g.x,g.y,g.kind,false,undefined,false,i)),
    ...patrols.map(({x,y,kind})=>spawn(x,y,kind)),
    ...wildCamps().map(({x,y,kind})=>spawn(x,y,kind)),
  ];
  state = getGame();
  build=training(this.state);
  stats = statsOf('hero_'+this.state.cls);
  hp = this.stats.hp;
  rage = 0;
  shield = 0;
  target: Mob | null = null;
  attack = 0;
  skill = 0;
  dash = 0;
  evade = 0;
  facing = {x:0,y:-1};
  dodge = {...this.facing};
  safe = 0;
  vow = true;
  hits = 0;
  effects: Effect[] = [];
  message = 'Погасли огни Водовода. За северными воротами оставлен тайник дозора.';
  notice = 7;
  lootTime=0;
  loot='';
  lootRows:{text:string;color?:string}[]=[];
  private totals=new Map<string,{n:number;color?:string}>();
  private recordLoot(key:string,amount=1,color?:string){
    this.totals.set(key,{n:(this.totals.get(key)?.n??0)+amount,color});
  }

  private finishHall(){
    if(!closeHall(this.state)) return;
    this.mobs=this.mobs.filter(m=>m.kind!==13 && (!m.elite || !!m.group || m.raider));
    if(this.target && !this.mobs.includes(this.target))this.target=null;
    if(this.destination!==undefined && this.destination>=7 && this.destination<harborId) this.destination=undefined;
    this.tell('Зал закрыт · собери печати заново');
    this.save();
  }
  constructor(private save:()=>void, private random = Math.random) { this.finishHall(); this.syncHunts(); this.restoreAmbush(); }

  private syncHunts(){
    for(const h of hunts){
      if(!ready(this.state,h.elite)) continue;
      const previous=this.mobs.find(m=>m.kind===h.elite);
      if(!previous) this.mobs.push(spawn(h.x,h.y,h.elite));
      else if(!previous.hp) Object.assign(previous,spawn(h.x,h.y,h.elite));
    }
    if(unlocked(this.state) && !this.mobs.some(m=>m.kind===13)) {
      this.mobs.push(spawn(places[7].x,places[7].y,13));
    }
  }

  canVisit(index:number) {
    if(index>=vistaId)return !!vistas[index-vistaId];
    if(index>=hollowId)return !!hollows[index-hollowId];
    if(index===siegeId)return !!this.invader?.hp;
    if(index===convoyId)return true;
    if(index===wreckId)return this.state.caravan==='fight';
    if(index>=landId)return !!sites[index-landId];
    if(index===3||index===4)return true;
    return !!places[index] && (index>=harborId || index<7 || (index===7 ? unlocked(this.state) : ready(this.state,hunts[index-8].elite)));
  }

  refresh() {
    this.build=training(this.state);
    this.stats = statsOf('hero_'+this.state.cls);
    this.hp = Math.min(this.hp,this.stats.hp);
  }

  tell(message:string) {
    this.message = message;
    this.notice = 3;
  }

  private fx(from:Point,to:Point,color:string,text='',burst=0) {
    this.effects.push({x:from.x,y:from.y,to:{x:to.x,y:to.y},color,text,burst,life:.55});
  }

  nearest(p:Point,range:number) {
    let best:Mob|null = null;
    for (const m of this.mobs) {
      const d = distance(m,p);
      if (m.hp>0 && d<=range) { best=m; range=d; }
    }
    return best;
  }

  private sector='';
  readonly convoy=new Convoy();
  private bandits:Mob[]=[];
  private assisted=false;
  private guardTimer=0;
  invader?:Mob;
  siegeTime=0;
  private siegeStep(dt:number){
    const m=this.invader;
    if(!m)return;
    this.siegeTime-=dt;
    if(!m.hp || this.siegeTime<=0){
      if(this.destination===siegeId)this.destination=undefined;
      if(this.target===m)this.target=null;
      if(m.hp && distance(this.hero,m)<700)this.tell('Князь дорог ушёл с грузом');
      this.mobs=this.mobs.filter(b=>b!==m);
      this.invader=undefined;
      return;
    }
    if(!m.aggro){
      // Approach the southern gate without entering the safe obelisk radius.
      const gate=sites[14],dx=gate.x-m.x,dy=gate.y+270-m.y;
      const step=Math.min(1,dt*40/Math.max(1,Math.hypot(dx,dy)));
      m.x+=dx*step;m.y+=dy*step;
      m.home.x=m.x;m.home.y=m.y;
    }
  }
  private convoyStep(dt:number){
    this.siegeStep(dt);
    const c=this.convoy;
    if(c.advance(dt)){
      this.assisted=false;
      this.guardTimer=1;
      this.bandits=c.guards.map((p,i)=>spawn(p.x+32,p.y+40,4,false,undefined,false,-1,c.rare && i===0?2:1));
      this.mobs.push(...this.bandits);
      if(distance(this.hero,c.cart)<700)this.tell('Засада · защити обоз до конца отсчёта');
    }
    if(!this.bandits.length)return;
    const near=distance(this.hero,c.cart)<700;
    if(c.battle && (this.guardTimer-=dt)<=0){
      this.guardTimer+=2;
      for(const guard of c.guards){
        const m=this.bandits.find(b=>b.hp>0 && distance(b,guard)<185);
        if(!m)continue;
        m.hp=Math.max(0,m.hp-55);
        m.flash=.14;
        if(near)this.fx(guard,m,'#8bd3ff','55');
        if(!m.hp){m.respawn=Infinity;m.aggro=false;m.warning=0;if(this.target===m)this.target=null;}
      }
    }
    const won=this.bandits.every(m=>!m.hp);
    if(c.battle && !won)return;
    c.result=won?'Обоз спасён':'Груз разграблен';
    const restocked=won && this.state.shortage;
    this.state.shortage=!won;
    if(restocked)c.result+=' · поставки восстановлены';
    if(won && this.assisted && near){
      const gold=c.rare?125:45;
      addGold(gold);
      c.result+=' · +'+gold+' зол.';
    }
    if(near)this.tell(c.result);
    if(this.target?.raid)this.target=null;
    this.mobs=this.mobs.filter(m=>!m.raid);
    this.bandits=[];
    if(!won){
      const village=sites[14];
      this.invader=spawn(village.x+980,village.y+620,26,false,undefined,false,-1,3);
      this.mobs.push(this.invader);
      this.siegeTime=75;
      if(near)this.tell('Князь дорог идёт на Белую слободу · открой карту');
    }
    if(!won || restocked || this.assisted && near)this.save();
  }
  private elapsed=0;
  private waiting=new Map<string,number>();
  private populate(){
    const a=Math.floor(this.hero.x/cellSize),b=Math.floor(this.hero.y/cellSize);
    const id=a+','+b;
    if(id===this.sector)return;
    this.sector=id;
    // Choose whole packs by distance. Keep fights and nearby packs across town seams.
    const packs=[];
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const c=camp(i,j);
      if(c)packs.push({i,j,c,d:distance(c,this.hero),count:c.lair?1:c.settlement?5:3});
    }
    const fighting=new Set(this.mobs.filter(m=>m.group && m.hp>0 && (m.aggro || m===this.target))
      .map(m=>m.group!.key.slice(0,-2)));
    for(const p of packs)if(fighting.has(p.i+','+p.j))p.d=-1;
    const selected=new Set<string>();
    let slots=27;
    for(const p of packs.sort((a,b)=>a.d-b.d)){
      if(p.count>slots)continue;
      slots-=p.count;selected.add(p.i+','+p.j);
    }
    const keep=new Set<string>();
    for(const [key,until] of this.waiting)if(this.elapsed>=until)this.waiting.delete(key);
    this.mobs=this.mobs.filter(m=>{
      if(!m.group)return true;
      if(!selected.has(m.group.key.slice(0,-2))){
        if(m===this.target)this.target=null;
        return false;
      }
      keep.add(m.group.key);return true;
    });
    for(const {i,j,c} of packs){
      if(!selected.has(i+','+j))continue;
      for(let n=0;n<(c.settlement?5:3);n++){
        if(c.lair && n!==1)continue;
        const key=i+','+j+','+n;
        if(keep.has(key))continue;
        const offset=n>=3?-118:c.lair?0:n===1?64:n===0?26:-19;
        const mob=spawn(c.x+(n>=3?(n===3?-65:65):(n-1)*108),c.y+offset,n===1?c.kind:17+c.zone,false,
          {key,level:c.level,title:'boss' in c?c.boss:undefined,form:'form' in c?c.form:undefined,champion:n===1 && c.champion});
        const until=this.waiting.get(key);
        if(until){mob.hp=0;mob.respawn=until-this.elapsed;}
        this.mobs.push(mob);
      }
    }
  }

  private lootClass(){
    const roll=this.random();
    return roll<.65?this.state.cls:['warrior','mage','ranger'].filter(c=>c!==this.state.cls)[roll<.825?0:1];
  }
  veinKills=0;
  veinHold=0;
  get veinCooldown(){return Math.max(0,Math.ceil(((this.state.veinReadyAt??0)-Date.now())/1000));}
  private veinStep(dt:number){
    if(!this.veinKills)return;
    const d=distance(this.hero,places[6]);
    if(d>360 || !this.hp){this.veinKills=this.veinHold=0;return;}
    if(this.veinKills<3)return;
    const contested=this.mobs.some(m=>m.kind===10 && m.hp>0 && distance(m,places[6])<105);
    if(d>85 || contested){this.veinHold=0;return;}
    this.veinHold+=dt;
    if(this.veinHold<8)return;
    this.veinKills=this.veinHold=0;
    this.state.veinReadyAt=Date.now()+180000;
    const bag=this.state.materials??={};
    for(const [name,count] of [['Железо',6],['Янтарь',2]] as const){
      bag[name]=(bag[name]??0)+count;
      this.recordLoot(name,count);
    }
    this.tell('Жила под контролем · припасы отправлены в сумку');
    this.showLoot();
  }
  private reward(m:Mob) {
    if(m.kind===10 && !this.veinCooldown && distance(this.hero,places[6])<=360 && distance(m.home,places[6])<=360)
      this.veinKills=Math.min(3,this.veinKills+1);
    m.respawn = m.raid?Infinity:m.group?(m.boss?120:m.elite?70:30):m.elite || m.kind===13 || m.kind===leviathan ? Infinity : m.boss ? 60 : 16;
    if(m===this.invader){
      this.state.shortage=false;
      this.convoy.result='Груз возвращён';
      this.tell('Белая слобода спасена · поставки восстановлены');
    }
    if(m.raider && this.state.caravan==='fight'){
      this.state.caravan='deliver';this.destination=landId+3;
      this.tell('Груз отбит · остановись у обелиска Волчьей заставы');
    }
    if(m.group)this.waiting.set(m.group.key,this.elapsed+m.respawn);
    if(this.target===m)this.target=null;
    const f = forge(this.state);
    const gold = Math.round(m.def.xp*.75);
    addGold(gold);
    const up = addXp(m.def.xp).length;
    const stock=supplies(this.state);
    const count=m.boss?5:1;
    stock.runes+=count;
    stock.kills++;
    this.recordLoot('Опыт',m.def.xp);
    this.recordLoot('Золото',gold);
    this.recordLoot('Руны',count);
    this.recordLoot(harvest(this.state,m.kind,m.elite,m.boss));
    if(stock.kills%12===0 || (mainland(m) && m.elite)){
      const roll=this.random();
      const rank=m.level>=25 && roll<.006?4:m.level>=25 && roll<.035?3:roll<.13?2:roll<.4?1:0;
      const id=weaponId(this.lootClass(),m.level,rank);
      addItem(id,1,this.random);
      const item=findItem(id)!;
      this.recordLoot(item.name,1,item.color);
    }
    if(stock.kills%5===0 || m.boss) {
      const key=keys[Math.floor(this.random()*keys.length)];
      f.gems[key]++;
      this.recordLoot(stones[key][0]);
    }

    if(m.elite){
      f.shards+=5;
      this.recordLoot('Осколки',5);
      if(this.destination!==undefined && hunts[this.destination-8]?.elite===m.kind) this.destination=undefined;
    }
    if (m.kind===9) { f.shards++; this.recordLoot('Осколки'); }
    else if (m.kind>=4) { f.marks++; this.recordLoot('Знаки'); }
    const update=trace(this.state,m.kind,this.random);
    if(update){
      this.syncHunts();
      this.tell(update);
    }
    let guaranteed=false;
    if(m.guardian>=0){
      const wins=this.state.guardians??={};
      wins[m.guardian]=(wins[m.guardian]??0)+1;
      guaranteed=wins[m.guardian]%3===0;
    }
    if(m.kind>=firstWarden){
      const wins=this.state.wardens??={};
      wins[m.kind]=(wins[m.kind]??0)+1;
      guaranteed=wins[m.kind]%4===0;
    }
    if(m.kind===leviathan && this.beacon){
      const log=this.state.voyage??={pearls:0,calm:0,storm:0};
      if(!m.landed && log.ray===undefined){
        log.ray=true;
        this.recordLoot('Спутник · Скатёнок');
      }
      log[this.beacon.mode]++;
      log.pearls+=this.beacon.pearls;
      this.recordLoot('Жемчуг',this.beacon.pearls);
      this.clearedPort=true;
      this.destination=undefined;
      this.tell('Победа · вернуться в город через карту');
    }
    if(m.kind===13){
      const journal=this.state.expedition!;
      journal.victories++;
      journal.cleared=true;
      this.destination=5;
      this.tell('Зал пройден · выход на юге ↓');
      guaranteed=journal.victories%4===0;
    }
    if (guaranteed || this.random()<m.def.chance) {
      const drop=findItem(rewardId(m.def.item,guaranteed?this.state.cls:this.lootClass()))!;
      addItem(drop.id,1,this.random);
      this.recordLoot(drop.name,1,drop.color);
    }
    this.refresh();
    if (up) { this.hp=this.stats.hp; this.recordLoot('Уровень'); }
    const completed=recordKill(this.state,m.kind);
    if(completed && !this.clearedPort) this.tell('Готово · '+completed);
    this.showLoot();
  }
  private showLoot(){
    this.lootTime=7;
    this.lootRows=Array.from(this.totals,([label,{n,color}])=>({text:label+' +'+n,color})).reverse();
    this.loot=this.lootRows.map(r=>r.text).join('\n');
    this.save();
  }

  mounted=false;
  timers={low:0,first:0,second:0};
  readonly guards=[{x:392,y:1210},{x:508,y:1210},{x:395,y:1860},{x:505,y:1860},
    {x:-356,y:1408},{x:-356,y:1492},{x:1256,y:1408},{x:1256,y:1492}];
  readonly watchTrail=[{x:626,y:1125},{x:251,y:862},{x:673,y:587}];
  private readonly fixedCaches=[this.watchTrail[0],{x:3550,y:1400},{x:470,y:2700},
    ...sites.slice(1).map(p=>({x:p.x+72,y:p.y+105})),...vistas.slice(1).map(p=>({x:p.x+30,y:p.y}))];
  get caches(){
    const next=this.watchTrail.find(p=>!this.state.opened?.includes(p.x+','+p.y));
    return next && next!==this.watchTrail[0]?[...this.fixedCaches,next]:this.fixedCaches;
  }
  get chest(){return this.caches.find(p=>!this.state.opened?.includes(p.x+','+p.y) && distance(p,this.hero)<94);}
  lootChest(){
    const p=this.chest;
    if(!p || !this.freeToTravel){this.tell('Сначала выйди из боя');return;}
    (this.state.opened??=[]).push(p.x+','+p.y);
    const material=harvest(this.state,this.state.opened.length-1,false,false);
    addGold(32);supplies(this.state).runes+=2;
    this.recordLoot('Золото',32);this.recordLoot(material);this.recordLoot('Руны',2);
    const n=this.watchTrail.indexOf(p);
    if(n===2){
      forge(this.state).shards+=4;
      this.recordLoot('Осколки',4);
    }
    const clues=['Записка дозора · Ищи под западной аркой','След дозора · К восточной жаровне на севере','Найден запас пропавшей смены'];
    this.tell(clues[n]??'Тайник дозора · '+material+' и 2 руны');
    if(n>=0)this.notice=6;
    this.showLoot();
  }
  private lastSector="";
  private watch=0;
  private patrol(dt:number){
    this.watch-=dt;if(this.watch>0)return;
    this.watch=.75;
    for(const g of this.guards){
      if(distance(g,this.hero)>510)continue;
      const m=this.mobs.find(m=>m.hp>0 && !m.boss && m.aggro && distance(m,g)<115);
      if(!m)continue;
      this.fx(g,m,'#eac485','Дозор',0);
      m.hp=Math.max(0,m.hp-88);
      if(!m.hp){m.aggro=false;m.warning=0;m.respawn=30;if(this.target===m)this.target=null;}
    }
  }
  drinkDelay=0;
  drink(){
    if(!this.hp || this.hp>=this.stats.hp || this.drinkDelay>0 || !(this.state.flasks??3))return false;
    this.state.flasks=(this.state.flasks??3)-1;
    this.drinkDelay=18;
    this.hp=Math.min(this.stats.hp,this.hp+Math.ceil(this.stats.hp*.35));
    this.tell('Лечебный настой · +35%');this.save();return true;
  }
  ride(){
    if(!this.mounted && this.state.level<10){this.tell('Верховая езда · с 10 уровня');return;}
    if(!this.hp || this.evade>0 || !this.mounted && this.mobs.some(m=>m.hp>0 && m.aggro)){
      this.tell('В седло можно сесть вне боя');return;
    }
    this.mounted=!this.mounted;
    this.target=null;
  }
  private get basicRange(){
    return this.state.cls==='warrior'?76:this.build.has('reach')?219:184;
  }
  get autoTarget(){
    const m=this.target;
    return this.hp>0 && m && m.hp>0 ? m : null;
  }
  private repeatAttack(){
    const m=this.autoTarget;
    if(!m || this.attack>0 || this.evade>0 || inTown(this.hero))return;
    if(distance(m,this.hero)<=this.basicRange && distance(m.home,this.hero)<=leash(m.kind))
      this.act('attack');
  }
  act(move:Action) {
    if (this.hp<=0 || this.evade>0) return;
    if(!learned(this.state,move)){
      this.tell('Доступно с ур. '+unlocks[move]+(unlocks[move]>=20?' · нужна профессия':''));
      return;
    }
    if (move==='dash') {
      if (this.dash>0) return;
      this.mounted=false;
      this.dodge={...this.facing};
      if(this.state.equipped?.a?.endsWith('tide_shell') && this.mobs.some(m=>m.aggro && m.hp>0))
        this.shield=Math.max(this.shield,Math.round(this.stats.hp*.06));
      this.evade=.2;
      this.dash=this.build.has('fleet')?2:3;
      return;
    }
    if (inTown(this.hero)) {
      this.tell('За городом можно атаковать · ← ↑ →');
      return;
    }
    const basic=move==='attack', special=move==='skill', ultimate=move==='ultimate';
    if ((basic && this.attack>0) || (special && this.skill>0) || (ultimate && this.rage<100)) return;
    const strike=move==='low'||move==='first'||move==='second'?move:undefined;
    if(strike && this.timers[strike]>0)return;
    const cls=this.state.cls, warrior=cls==='warrior';
    const range=warrior && (ultimate || special)?(ultimate?144:115):this.basicRange;
    const enemy=this.target ?? this.nearest(this.hero,range);
    if (!enemy || distance(enemy,this.hero)>range || distance(enemy.home,this.hero)>leash(enemy.kind)) {
      if (this.notice<=0) this.tell('Подойди ближе к цели');
      return;
    }
    this.target=enemy;
    this.mounted=false;
    const weapon=activeWeapon(this.state);
    const gems=weapon.gems;
    const perks=bonuses(weapon);
    if (basic) {
      this.attack=1/(this.stats.spd*(1+(perks.haste+this.build.haste)/100));
      this.hits++;
      this.rage=clamp(this.rage+this.build.attackRage+(this.hits%4===0 && gems.includes('echo')?10:0),100);
    }
    if(strike){
      this.timers[strike]={low:2.5,first:7,second:12}[strike];
      this.rage=clamp(this.rage+8,100);
    }
    if (special) {
      this.skill=this.build.cooldown;
      if(this.state.equipped?.t==='storm_eye')this.rage=clamp(this.rage+12,100);
      if(this.build.has('wall'))this.shield=Math.max(this.shield,Math.round(this.stats.hp*.08));
    }
    if (ultimate) this.rage=this.build.has('embers')?30:0;
    const center=warrior ? this.hero : enemy;
    const targets=special?this.mobs.filter(m=>{
      if(m===enemy)return true;
      const d=distance(m,this.hero),e=distance(enemy,this.hero);
      if(!m.hp || d>range || distance(m.home,this.hero)>leash(m.kind))return false;
      const aim=e?enemy:this.facing;
      const ax=e?aim.x-this.hero.x:aim.x,ay=e?aim.y-this.hero.y:aim.y;
      return (m.x-this.hero.x)*ax+(m.y-this.hero.y)*ay>=.707107*d*(e||1);
    }):ultimate ? this.mobs.filter(m=>m.hp>0 && distance(m,center)<=this.build.radius && distance(m.home,this.hero)<=leash(m.kind)) : [enemy];
    if (ultimate) this.fx(center,center,'#ffca65','',this.build.radius);
    if (special && cls==='mage') enemy.root=this.build.root;
    let mult=strike?{low:1.28,first:2.7,second:4.1}[strike]:ultimate ? ultimatePower[cls] :
      special ? (warrior?2.2:cls==='mage'?1.6:1.8) : 1;
    if(special && this.build.has('spark'))mult*=1.25;
    if(basic){
      if(this.build.has('blood') && this.hp<=this.stats.hp/2)mult*=1.3;
      if(this.build.has('sight') && distance(this.hero,enemy)>=130)mult*=1.35;
      if(this.build.has('third') && this.hits%3===0)mult*=1.55;
    }
    for (const m of targets) {
      if(ultimate && this.build.has('winter'))m.root=Math.max(m.root,2);
      m.aggro=true;
      const crit=this.random()<(this.build.crit+perks.crit)/100;
      let damage=Math.max(1,Math.round(this.stats.atk*mult*(crit?1.6:1)*mitigation(this.state.level,m.level,m.boss)));
      const bonus=basic && gems.includes('split')?1.25:1;
      const absorbed=Math.min(m.shield,Math.round(damage*bonus));
      m.shield-=absorbed;
      damage-=Math.round(absorbed/bonus);
      const heal=Math.min(Math.floor(this.stats.hp-this.hp), Math.floor(Math.min(m.hp,damage)*perks.leech/100));
      if(heal>0) {
        this.hp+=heal;
        this.fx(this.hero,this.hero,'#78efbc','+'+heal);
      }
      if(m.raid && damage>0)this.assisted=true;
      m.hp=Math.max(0,m.hp-damage);
      m.flash=.14;
      this.fx(this.hero,m,crit?'#ffd060':special?'#87e6ff':'#fff4ce',String(damage+absorbed)+(crit?'!':''));
      if (!m.hp) this.reward(m);
    }
  }

  private hit(m:Mob) {
    const boss=m.boss;
    const d=distance(m.aim,this.hero);
    if(m.surge){
      if(this.evade>0 || !struck(m.surge,this.hero))return;
      m.landed=true;
    }else if(m.cleave){
      const angle=Math.atan2(m.aim.y-m.y,m.aim.x-m.x);
      const x=this.hero.x-m.x,y=this.hero.y-m.y;
      const along=x*Math.cos(angle)+y*Math.sin(angle);
      if(this.evade>0 || along< -rootStrike.back || along>rootStrike.reach || Math.abs(y*Math.cos(angle)-x*Math.sin(angle))>rootStrike.halfWidth) return;
    } else if (this.evade>0 || (m.ring ? d<61 || d>206 : d>(boss?86:46))) return;
    const danger=1+Math.min(1.5,.18*Math.max(0,m.level-this.state.level));
    const raw=Math.round(danger*m.def.atk*(boss?1.6:1)*100/(100+this.stats.def)*(this.state.cls==='warrior'?.9:1)*(this.build.has('guard')?.9:1));
    const blocked=Math.min(this.shield,raw);
    this.shield-=blocked;
    if(raw>blocked)this.mounted=false;
    this.hp=Math.max(0,this.hp-raw+blocked);
    this.rage=clamp(this.rage+this.build.hitRage,100);
    this.fx(m,this.hero,'#ff8065','−'+(raw-blocked));
    if (this.vow && this.hp<=this.stats.hp*.35 && activeWeapon(this.state).gems.includes('vow')) {
      this.shield=Math.round(this.stats.hp*.12);
      this.vow=false;
    }
  }

  step(dt:number,x:number,y:number,held:boolean) {
    if (!this.hp) {this.veinKills=this.veinHold=0;return;}
    this.drinkDelay=Math.max(0,this.drinkDelay-dt);
    if(inTown(this.hero) && (this.state.flasks??3)<3 && this.freeToTravel){this.state.flasks=3;this.save();}
    this.notice-=dt;
    if(this.lootTime>0 && (this.lootTime-=dt)<=0){
      this.totals.clear();
      this.lootRows=[];
      this.loot='';
    }
    for(const k of ['low','first','second'] as const)this.timers[k]=Math.max(0,this.timers[k]-dt);
    this.attack=Math.max(0,this.attack-dt);
    this.skill=Math.max(0,this.skill-dt);
    this.dash=Math.max(0,this.dash-dt);
    this.effects=this.effects.filter(e=>(e.life-=dt)>0);
    const len=Math.hypot(x,y);
    if (len) this.facing={x:x/len,y:y/len};
    const h=this.hero;
    const delta=this.evade>0 ? Math.min(this.evade,dt)*540 : dt*155*.85*(this.mounted?3.5:1)/Math.max(1,len);
    const wasPort=inHarbor(h);
    move(h,(this.evade>0?this.dodge.x:x)*delta,(this.evade>0?this.dodge.y:y)*delta,unlocked(this.state));
    this.elapsed+=dt;
    this.veinStep(dt);
    this.patrol(dt);
    const sector=Math.floor(h.x/1000)+','+Math.floor(h.y/1000);
    if(sector!==this.lastSector){
      this.lastSector=sector;
      if(!this.state.explored?.includes(sector)){(this.state.explored??=[]).push(sector);}
    }
    this.convoyStep(dt);
    this.populate();
    if(mainland(h)){

      const i=sites.findIndex(p=>distance(h,p)<100);
      if(i>=0 && !this.state.landmarks?.includes(i)){
        (this.state.landmarks??=[]).push(i);
        this.save();this.tell('Открыто · '+sites[i].name);
      }
    }else if(southern(h)){
      const zone=regions.findIndex(r=>distance(h,r)<95);
      const index=zone+frontierStart;
      if(zone!==-1 && !this.state.stonesFound?.includes(index)){
        (this.state.stonesFound??=[]).push(index);
        this.save();
        this.tell('Камень открыт · переходы на карте');
        if(this.destination===index)this.destination=undefined;
      }
    }
    if(inHarbor(h))this.signal(dt);
    else if(wasPort)this.resetPort();
    if(!inCave(h) && this.state.expedition?.cleared) this.finishHall();
    if(h.x<=caveWall && h.y===pass && y<0 && !unlocked(this.state) && this.notice<=0)
      this.tell('Нужны две печати · открой карту');
    if(this.destination!==undefined && this.goal && distance(h,this.goal)<68) {
      if(this.destination!==harborId)this.tell(areas[this.destination]+' · цель достигнута');
      else if(!this.beacon)this.notice=0;
      const next=this.destination+1;
      this.destination=this.state.caravan==='mill'?undefined:(next===landId+2 || next===landId+3) && !this.state.landmarks?.includes(next-landId)?next:undefined;
    }
    this.evade=Math.max(0,this.evade-dt);
    if(this.target && (!this.target.hp || distance(h,this.target)>285 || inTown(h)))this.target=null;
    if(held)this.act('attack');
    else this.repeatAttack();
    let fighting=false;
    for (const m of this.mobs) {
      if (m.hp<=0) {
        if ((m.respawn-=dt)<=0) Object.assign(m,spawn(m.home.x,m.home.y,m.kind,m.storm,m.group,m.raider,m.guardian,m.raid));
        continue;
      }
      if(!m.aggro && (Math.abs(m.x-h.x)>850 || Math.abs(m.y-h.y)>1050))continue;
      m.flash-=dt;
      m.root-=dt;
      m.attack-=dt;
      const d=distance(m,h);
      const gap=m.level-this.state.level;
      const aggro=m.boss?205:ranged(m.kind)?179:m.level===1?116:145+Math.min(66,Math.max(0,gap)*14);
      if(d<aggro && !inTown(h)) m.aggro=true;
      if (!m.aggro) {
        wander(m,dt,this.random);
        continue;
      }
      if (distance(h,m.home)>leash(m.kind) || inTown(h)) {
        Object.assign(m,spawn(m.home.x,m.home.y,m.kind,m.storm,m.group,m.raider,m.guardian,m.raid));
        if (this.target===m) this.target=null;
        continue;
      }
      fighting=true;
      if (m.warning>0) {
        m.warning-=dt;
        if (m.warning<=0) {
          this.hit(m);
          if(m.surge){
            for(const center of m.surge.centers)this.fx(center,center,'#89faff','',m.surge.radius);
            m.surge=undefined;
          }
          m.attack=m.kind===leviathan?(m.storm?.85:1.35):
            m.kind===firstWarden+1?.75:m.boss?1.45:.95;
          if (!this.hp) {this.veinKills=this.veinHold=0;return;}
        }
      } else if(m.group?.form && d<=215 && m.attack<=0){
        m.aim={...h};
        m.surge=beastStrike(m.group.form,m,h,m.turn++);
        m.warning=m.surge.delay;
        this.tell(m.surge.hint);this.notice=m.warning;
      } else if(m.kind===leviathan && d<=230 && m.attack<=0){
        m.aim={...h};
        m.surge=surge(m.aim,m.turn++,m.storm);
        m.warning=m.surge.delay;
        this.tell(m.surge.hint);
        this.notice=m.warning;
      } else if((m.kind===5||m.kind===8) && m.hp<=m.def.hp*.5 && m.attack<=0 && d<=210 && m.turn++%2===0){
        m.aim={...h};m.ring=false;m.cleave=false;
        const ash=m.kind===5;
        const centers=ash?[{...h},{x:h.x-87,y:h.y},{x:h.x+87,y:h.y}]:
          Array.from({length:6},(_,i)=>({x:m.x+Math.cos(i*Math.PI/3)*102,y:m.y+Math.sin(i*Math.PI/3)*102}));
        m.surge={centers,radius:ash?46:53,delay:ash?1.32:1.48,
          hint:ash?'Хор углей · шагни на север или юг':'Ледяная корона · к центру или за круг'};
        m.warning=m.surge.delay;this.tell(m.surge.hint);this.notice=m.warning;
      } else if(m.kind===5 && d<=210 && m.attack<=0 && !m.cleave){
        m.cleave=true;m.aim={...h};m.warning=rootStrike.delay;
        this.tell('Пепельный кантор · уйди с линии удара');
        this.notice=m.warning;
      } else if((m.raid===3 || m.guardian>=0 || m.kind>=firstWarden) && m.attack<=0 && d<=235){
        m.aim={...h};m.ring=false;m.cleave=false;
        const sequence=m.raid===3?[0,1,0,3]:guardians[m.guardian]?.pattern??[[0,1,0,2],[0,2,0,0],[1,2,1,3],[2,1,3,0]][m.kind-firstWarden];
        const turn=sequence[m.turn++%sequence.length];
        if(turn===0){
          m.cleave=true;m.warning=rootStrike.delay;this.tell('Разлом · шагни в сторону');
        }else if(turn===1){
          m.ring=true;m.aim={x:m.x,y:m.y};m.warning=1.25;this.tell('Кольцо · подойди вплотную');
        }else{
          m.surge=surge(h,turn,m.level>10);
          m.warning=m.surge.delay;this.tell(m.surge.hint);
        }
        this.notice=m.warning;
      } else if(!m.boss && (ranged(m.kind) || gap>=3) && d<=215){
        if(m.attack<=0){
          const lead=len?155*.85*.52:0;
          m.aim={x:h.x+this.facing.x*lead,y:h.y+this.facing.y*lead};
          m.warning=.62;
        }
      } else if(m.kind===13 && !m.cleave && d<195 && m.attack<=0){
        m.cleave=true;
        m.aim={...h};
        m.warning=rootStrike.delay;
        this.tell('Удар корней · шагни в сторону!');
      } else if (m.kind===8 && !m.ring && m.attack<=0 && d<=195) {
        m.ring=true;
        m.aim={x:m.x,y:m.y};
        m.warning=1.5;
        this.tell('Ледяное кольцо · встань ближе к боссу!');
      } else if (d>39 && m.root<=0) {
        const speed=Math.min(d-39,dt*.85*(m.boss?111:m.kind===17?195:[20,21,23,27].includes(m.kind)?105:beast(m.kind)?167:m.level>=3?143:96));
        move(m,(h.x-m.x)*speed/d,(h.y-m.y)*speed/d,m.kind===13);
      } else if (d<=43 && m.attack<=0) {
        m.cleave=false;
        m.ring=false;
        m.aim={...h};
        m.warning=m.boss?1.2:.62;
      }
    }
    this.expeditionStep(dt,len>0 || this.evade>0);
    this.safe=fighting?0:this.safe+dt;
    if (this.safe>3) {
      this.hp=Math.min(this.stats.hp,this.hp+dt*this.stats.hp*.09);
      this.vow=true;
      this.shield=0;
    }
  }

  revive() {
    this.mounted=false;this.hero={x:450,y:1370};this.destination=undefined;
    this.hp=this.stats.hp;
    this.effects=[];
    this.facing={x:0,y:-1};
    this.target=null;
    this.rage=this.evade=this.shield=0;
    this.tell('Златоград · добыча сохранена');
    this.resetPort();
    this.finishHall();
  }
}

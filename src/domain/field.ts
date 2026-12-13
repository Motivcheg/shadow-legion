import { firstWarden,leash,mitigation,ranged,beast,southernSpecies,threat,wildCamps } from './threat';
import { mainland,landId,sites,patrols } from './continent';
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
  {name:'Страж Пепла', hp:4800, atk:225, xp:175, item:'ash_blade', chance:0.025},
  {name:'Инейник', hp:1820, atk:164, xp:85, item:'wolf_fang', chance:0.05},
  {name:'Ледяной часовой', hp:2320, atk:196, xp:112, item:'twilight_aegis', chance:0.02},
  {name:'Владыка инея', hp:7600, atk:265, xp:320, item:'frost_heart', chance:0.04},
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

function spawn(x:number,y:number,kind:number,storm=false) {
  const def = storm && kind===leviathan?{...species[kind],hp:7800,atk:258,xp:380,chance:.07}:species[kind];
  return {x,y,kind,def,level:threat(kind,storm),hp:def.hp,home:{x,y},respawn:0,
    storm,landed:false,surge:undefined as Surge|undefined,turn:0,cleave:false,ring:false,
    elite:kind===11 || kind===12,boss:kind===5 || kind===8 || kind===13 || kind===leviathan || kind>=firstWarden,
    shield:kind===14?130:kind===12?350:kind===3?200:kind===7?420:0,
    wait:1+((x+y)%23)/10,goal:{x,y},attack:0,warning:0,aim:{x,y},aggro:false,root:0,flash:0};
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
  const stride=Math.min(d,dt*29);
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
    this.tell(town?'Иди на север · встань в круг маяка':'Камнеград · купец принимает жемчуг');
    return true;
  }

  tradePearls(id:string){
    const voyage=this.state.voyage;
    const offer=offers.find(o=>o.id===id);
    if(!inTown(this.hero) || !this.hp || !offer || !voyage || voyage.pearls<offer.price)return false;
    voyage.pearls-=offer.price;
    addItem(id,1,this.random);
    this.save();
    return true;
  }
  voyageTo(index:number){
    const away=mainland(this.hero);
    if(!this.hp || this.mobs.some(m=>m.aggro && m.hp>0) || (!away && !inTown(this.hero)))return false;
    if(index===-1 && !away)return false;
    if(index!==-1 && (!sites[index] || (index!==0 && !this.state.landmarks?.includes(index))))return false;
    const site=index===-1?places[0]:sites[index];
    this.hero={x:site.x,y:site.y+60};
    this.effects=[];this.evade=0;this.target=null;
    this.destination=index===0?landId+1:undefined;
    this.tell(index===-1?'Камнеград':sites[index].name);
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
    spawn(488,1040,0),spawn(280,980,1),spawn(665,993,0),spawn(430,870,1),
    spawn(108,1050,0),spawn(790,1030,1),spawn(275,803,2),spawn(570,775,2),
    spawn(205,680,3),spawn(460,605,3),spawn(705,560,2),spawn(313,395,4),
    spawn(621,365,4),spawn(450,165,5),
    spawn(352,-90,6),spawn(580,-132,6),spawn(175,-251,6),spawn(450,-278,7),
    spawn(721,-313,6),spawn(321,-405,7),spawn(635,-445,7),spawn(450,-658,8),
    ...[9,10].flatMap(kind=>[[375,1490],[510,1290],[530,1090],[310,980],[465,800],[260,610],[435,416],[125,380]]
      .map(([x,y])=>spawn(kind===9?-x:900+x,y,kind))),
    spawn(1180,37,14),spawn(1540,37,14),spawn(1225,-246,15),spawn(1495,-246,15),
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
  message = 'Южные ворота ↓ Волчий луг · ур. 1';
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
    this.mobs=this.mobs.filter(m=>m.kind!==13 && !m.elite);
    if(this.destination!==undefined && this.destination>=7 && this.destination<harborId) this.destination=undefined;
    this.tell('Зал закрыт · собери печати заново');
    this.save();
  }
  constructor(private save:()=>void, private random = Math.random) { this.finishHall(); this.syncHunts(); }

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
    if(mainland(this.hero))return !!sites[index-landId];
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

  private reward(m:Mob) {
    m.respawn = m.elite || m.kind===13 || m.kind===leviathan ? Infinity : m.boss ? 60 : 16;
    this.target = null;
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
      addItem(m.def.item,1,this.random);
      const drop=findItem(m.def.item)!;
      this.recordLoot(drop.name,1,drop.color);
    }
    this.refresh();
    if (up) { this.hp=this.stats.hp; this.recordLoot('Уровень'); }
    const completed=recordKill(this.state,m.kind);
    if(completed && !this.clearedPort) this.tell('Готово · '+completed);
    this.lootTime=7;
    this.lootRows=Array.from(this.totals,([label,{n,color}])=>({text:label+' +'+n,color})).reverse();
    this.loot=this.lootRows.map(r=>r.text).join('\n');
    this.save();
  }

  act(move:'attack'|'skill'|'ultimate'|'dash') {
    if (this.hp<=0 || this.evade>0) return;
    if (move==='dash') {
      if (this.dash>0) return;
      this.dodge={...this.facing};
      if(this.state.equipped?.a==='tide_shell' && this.mobs.some(m=>m.aggro && m.hp>0))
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
    const cls=this.state.cls, warrior=cls==='warrior';
    const range=warrior ? (ultimate?144:76) : this.build.has('reach')?219:184;
    const enemy=this.target ?? this.nearest(this.hero,range);
    if (!enemy || distance(enemy,this.hero)>range || distance(enemy.home,this.hero)>leash(enemy.kind)) {
      if (this.notice<=0) this.tell('Подойди ближе к цели');
      return;
    }
    this.target=enemy;
    if(enemy.boss && this.state.level<enemy.level){
      this.tell('Защита босса · нужен ур. '+enemy.level);
      enemy.aggro=true;
      return;
    }
    const weapon=activeWeapon(this.state);
    const gems=weapon.gems;
    const perks=bonuses(weapon);
    if (basic) {
      this.attack=1/(this.stats.spd*(1+(perks.haste+this.build.haste)/100));
      this.hits++;
      this.rage=clamp(this.rage+this.build.attackRage+(this.hits%4===0 && gems.includes('echo')?10:0),100);
    }
    if (special) {
      this.skill=this.build.cooldown;
      if(this.state.equipped?.t==='storm_eye')this.rage=clamp(this.rage+12,100);
      if(this.build.has('wall'))this.shield=Math.max(this.shield,Math.round(this.stats.hp*.08));
    }
    if (ultimate) this.rage=this.build.has('embers')?30:0;
    const center=warrior ? this.hero : enemy;
    const targets=ultimate ? this.mobs.filter(m=>m.hp>0 && distance(m,center)<=this.build.radius && distance(m.home,this.hero)<=leash(m.kind) && (!m.boss || m.level<=this.state.level)) : [enemy];
    if (ultimate) this.fx(center,center,'#ffca65','',this.build.radius);
    if (special && cls==='mage') enemy.root=this.build.root;
    let mult=ultimate ? ultimatePower[cls] :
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
      let damage=Math.round(this.stats.atk*mult*(crit?1.6:1)*mitigation(this.state.level,m.level,m.boss));
      const bonus=basic && gems.includes('split')?1.25:1;
      const absorbed=Math.min(m.shield,Math.round(damage*bonus));
      m.shield-=absorbed;
      damage-=Math.round(absorbed/bonus);
      const heal=Math.min(Math.floor(this.stats.hp-this.hp), Math.floor(Math.min(m.hp,damage)*perks.leech/100));
      if(heal>0) {
        this.hp+=heal;
        this.fx(this.hero,this.hero,'#78efbc','+'+heal);
      }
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
    this.hp=Math.max(0,this.hp-raw+blocked);
    this.rage=clamp(this.rage+this.build.hitRage,100);
    this.fx(m,this.hero,'#ff8065','−'+(raw-blocked));
    if (this.vow && this.hp<=this.stats.hp*.35 && activeWeapon(this.state).gems.includes('vow')) {
      this.shield=Math.round(this.stats.hp*.12);
      this.vow=false;
    }
  }

  step(dt:number,x:number,y:number,held:boolean) {
    if (!this.hp) return;
    this.notice-=dt;
    if(this.lootTime>0 && (this.lootTime-=dt)<=0){
      this.totals.clear();
      this.lootRows=[];
      this.loot='';
    }
    this.attack=Math.max(0,this.attack-dt);
    this.skill=Math.max(0,this.skill-dt);
    this.dash=Math.max(0,this.dash-dt);
    this.effects=this.effects.filter(e=>(e.life-=dt)>0);
    const len=Math.hypot(x,y);
    if (len) this.facing={x:x/len,y:y/len};
    const h=this.hero;
    const delta=this.evade>0 ? Math.min(this.evade,dt)*540 : dt*155/Math.max(1,len);
    const wasPort=inHarbor(h);
    move(h,(this.evade>0?this.dodge.x:x)*delta,(this.evade>0?this.dodge.y:y)*delta,unlocked(this.state));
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
      this.destination=(next===landId+2 || next===landId+3) && !this.state.landmarks?.includes(next-landId)?next:undefined;
    }
    this.evade=Math.max(0,this.evade-dt);
    if (this.target && distance(h,this.target)>285) this.target=null;
    if (held) this.act('attack');
    let fighting=false;
    for (const m of this.mobs) {
      if (m.hp<=0) {
        if ((m.respawn-=dt)<=0) Object.assign(m,spawn(m.home.x,m.home.y,m.kind,m.storm));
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
        Object.assign(m,spawn(m.home.x,m.home.y,m.kind,m.storm));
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
          if (!this.hp) return;
        }
      } else if(m.kind===leviathan && d<=230 && m.attack<=0){
        m.aim={...h};
        m.surge=surge(m.aim,m.turn++,m.storm);
        m.warning=m.surge.delay;
        this.tell(m.surge.hint);
        this.notice=m.warning;
      } else if(m.kind===5 && d<=210 && m.attack<=0 && !m.cleave){
        m.cleave=true;m.aim={...h};m.warning=rootStrike.delay;
        this.tell('Страж Пепла · уйди с линии удара');
        this.notice=m.warning;
      } else if(m.kind>=firstWarden && m.attack<=0 && d<=235){
        m.aim={...h};m.ring=false;m.cleave=false;
        const sequence=[[0,1,0,2],[0,2,0,0],[1,2,1,3],[2,1,3,0]][m.kind-firstWarden];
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
          const lead=len?155*.52:0;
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
        const speed=Math.min(d-39,dt*(m.boss?123:beast(m.kind)?180:m.level>=3?143:96));
        move(m,(h.x-m.x)*speed/d,(h.y-m.y)*speed/d,m.kind===13);
      } else if (d<=43 && m.attack<=0) {
        m.cleave=false;
        m.ring=false;
        m.aim={...h};
        m.warning=m.boss?1.2:.62;
      }
    }
    this.safe=fighting?0:this.safe+dt;
    if (this.safe>3) {
      this.hp=Math.min(this.stats.hp,this.hp+dt*this.stats.hp*.09);
      this.vow=true;
      this.shield=0;
    }
  }

  revive() {
    this.hero={x:450,y:1370};this.destination=undefined;
    this.hp=this.stats.hp;
    this.effects=[];
    this.facing={x:0,y:-1};
    this.target=null;
    this.rage=this.evade=this.shield=0;
    this.tell('Камнеград · добыча сохранена');
    this.resetPort();
    this.finishHall();
  }
}

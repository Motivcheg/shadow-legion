import { training } from './talents';
import { hunts, ready, trace, unlocked, closeHall } from './seals';
import { recordKill } from './bounties';
import { getGame, statsOf, addXp, addItem, addGold } from '../app/state';
import { bonuses, activeWeapon, forge, keys, stones, supplies } from './forge';
import { findItem } from '../data/items';

import { inCave, inTown, move, places, areas, pass, caveWall, type Point } from './atlas';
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
];

function spawn(x:number,y:number,kind:number) {
  const def = species[kind];
  return {x,y,kind,cleave:false,elite:kind===11 || kind===12,boss:kind===5 || kind===8 || kind===13, ring:false, home:{x,y},def,hp:def.hp,shield:kind===12?350:kind===3?200:kind===7?420:0,respawn:0,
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
  hero = {x:450,y:1370};
  mobs = [
    spawn(488,1240,0),spawn(315,1160,1),spawn(595,1090,0),spawn(455,992,1),
    spawn(170,1045,0),spawn(742,1190,1),spawn(360,840,2),spawn(570,775,2),
    spawn(205,680,3),spawn(460,605,3),spawn(705,560,2),spawn(313,395,4),
    spawn(621,365,4),spawn(450,165,5),
    spawn(352,-90,6),spawn(580,-132,6),spawn(175,-251,6),spawn(450,-278,7),
    spawn(721,-313,6),spawn(321,-405,7),spawn(635,-445,7),spawn(450,-658,8),
    ...[9,10].flatMap(kind=>[[165,1445],[408,1340],[530,1130],[310,980],[465,800],[260,610],[435,416],[125,380]]
      .map(([x,y])=>spawn(kind===9?-x:900+x,y,kind))),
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
  message = 'Нажми на жителя или открой карту сверху';
  notice = 7;
  lootTime=0;
  loot='';
  private totals=new Map<string,number>();
  private recordLoot(key:string,amount=1){
    this.totals.set(key,(this.totals.get(key)??0)+amount);
  }

  private finishHall(){
    if(!closeHall(this.state)) return;
    this.mobs=this.mobs.filter(m=>m.kind!==13 && !m.elite);
    if(this.destination!==undefined && this.destination>=7) this.destination=undefined;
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
    return !!places[index] && (index<7 || (index===7 ? unlocked(this.state) : ready(this.state,hunts[index-8].elite)));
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
    m.respawn = m.elite || m.kind===13 ? Infinity : m.boss ? 60 : 16;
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
      this.recordLoot(findItem(m.def.item)!.name);
    }
    this.refresh();
    if (up) { this.hp=this.stats.hp; this.recordLoot('Уровень'); }
    const completed=recordKill(this.state,m.kind);
    if(completed) this.tell('Готово · '+completed);
    this.lootTime=7;
    this.loot=Array.from(this.totals,([label,n])=>label+' +'+n).reverse().join('\n');
    this.save();
  }

  act(move:'attack'|'skill'|'ultimate'|'dash') {
    if (this.hp<=0 || this.evade>0) return;
    if (move==='dash') {
      if (this.dash>0) return;
      this.dodge={...this.facing};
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
    if (!enemy || distance(enemy,this.hero)>range || distance(enemy.home,this.hero)>275) {
      if (this.notice<=0) this.tell('Подойди ближе к цели');
      return;
    }
    this.target=enemy;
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
      if(this.build.has('wall'))this.shield=Math.max(this.shield,Math.round(this.stats.hp*.08));
    }
    if (ultimate) this.rage=this.build.has('embers')?30:0;
    const center=warrior ? this.hero : enemy;
    const targets=ultimate ? this.mobs.filter(m=>m.hp>0 && distance(m,center)<=this.build.radius && distance(m.home,this.hero)<=275) : [enemy];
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
      let damage=Math.round(this.stats.atk*mult*(crit?1.6:1));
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
    if(m.cleave){
      const angle=Math.atan2(m.aim.y-m.y,m.aim.x-m.x);
      const x=this.hero.x-m.x,y=this.hero.y-m.y;
      const along=x*Math.cos(angle)+y*Math.sin(angle);
      if(this.evade>0 || along< -rootStrike.back || along>rootStrike.reach || Math.abs(y*Math.cos(angle)-x*Math.sin(angle))>rootStrike.halfWidth) return;
    } else if (this.evade>0 || (m.ring ? d<61 || d>206 : d>(boss?86:46))) return;
    const raw=Math.round(m.def.atk*(boss?1.6:1)*100/(100+this.stats.def)*(this.state.cls==='warrior'?.9:1)*(this.build.has('guard')?.9:1));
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
    move(h,(this.evade>0?this.dodge.x:x)*delta,(this.evade>0?this.dodge.y:y)*delta,unlocked(this.state));
    if(!inCave(h) && this.state.expedition?.cleared) this.finishHall();
    if(h.x<=caveWall && h.y===pass && y<0 && !unlocked(this.state) && this.notice<=0)
      this.tell('Нужны две печати · открой карту');
    if(this.destination!==undefined && distance(h,places[this.destination])<68) {
      this.tell(areas[this.destination]+' · цель достигнута');
      this.destination=undefined;
    }
    this.evade=Math.max(0,this.evade-dt);
    if (this.target && distance(h,this.target)>285) this.target=null;
    if (held) this.act('attack');
    let fighting=false;
    for (const m of this.mobs) {
      if (m.hp<=0) {
        if ((m.respawn-=dt)<=0) Object.assign(m,spawn(m.home.x,m.home.y,m.kind));
        continue;
      }
      m.flash-=dt;
      m.root-=dt;
      m.attack-=dt;
      const d=distance(m,h);
      if (d<115 && !inTown(h)) m.aggro=true;
      if (!m.aggro) {
        wander(m,dt,this.random);
        continue;
      }
      if (distance(h,m.home)>275 || inTown(h)) {
        Object.assign(m,spawn(m.home.x,m.home.y,m.kind));
        if (this.target===m) this.target=null;
        continue;
      }
      fighting=true;
      if (m.warning>0) {
        m.warning-=dt;
        if (m.warning<=0) {
          this.hit(m);
          m.attack=m.boss?1.45:.95;
          if (!this.hp) return;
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
        const speed=Math.min(d-39,dt*(m.boss?88:69));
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
    this.hero={x:450,y:1370};
    this.hp=this.stats.hp;
    this.effects=[];
    this.facing={x:0,y:-1};
    this.target=null;
    this.rage=this.evade=this.shield=0;
    this.tell('Камнеград · добыча сохранена');
    this.finishHall();
  }
}

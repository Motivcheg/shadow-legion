import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const data=await build({stdin:{contents:`
import {sites,vistas,roads,river} from './src/domain/continent';
import {regions,roads as south} from './src/domain/frontier';
import {places,areas} from './src/domain/atlas';
import {hollows} from './src/domain/landscape';
export default {
 places:[...places.slice(0,8).map((p,i)=>({...p,name:areas[i]})),...sites,...vistas,...hollows.map(p=>({...p,name:p.boss+" · "+p.level})),...regions],
 roads:[...roads,...south,places.slice(0,3),[places[0],regions[0]],[{x:-721,y:1450},{x:1621,y:1450}]].map(r=>r.map(p=>[Math.round(p.x),Math.round(p.y)])),
 river:Array.from({length:251},(_,i)=>[Math.round(river(i*400-48550)),i*400-48550])};`,resolveDir:resolve('.')},bundle:true,format:'iife',globalName:'source',write:false,minify:true});
writeFileSync(process.argv[2]||'editor.html',readFileSync('tools/editor.html','utf8').replace('/*world*/',()=>data.outputFiles[0].text));

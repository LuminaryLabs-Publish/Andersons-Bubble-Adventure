import {factories,runFactory,validateFactoryOutput} from "./catalog.js";
import {worlds} from "./worlds.js";
const hash=(n)=>{let x=n|0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0;};
const profiles=["23455543433","22343234543","23456543234","24543456543","24323456564","23454323456","24565456432","23432345432","23456545656","24543456565"];
const spacings=[6.4,6.2,6.5,6.25,6.55,6.4,6.35,6.5,6.6,6.45];
export function composeLevel(number){if(!Number.isInteger(number)||number<1||number>100)throw Error("Level must be 1..100");const worldIndex=Math.floor((number-1)/10),within=(number-1)%10,world=worlds[worldIndex],seed=hash(number*7919+worldIndex*104729),difficulty=1+worldIndex*.12+within*.035,spacing=spacings[worldIndex]+((hash(seed)%5)-2)*.035;
const profile=profiles[(worldIndex*3+within*7)%profiles.length];const shelves=[...profile].map((v,k)=>{const jitter=((hash(seed+k*97)%5)-2)*.025;const height=Math.max(1,Math.min(3.3,+v/2+jitter));return [Number((k*spacing).toFixed(3)),height,k===10?14:k===3?5:5.4];});
const actorIds=Array.from({length:5},(_,j)=>worldIndex*5+j+1);const actors=[1,3,6,8,10].map((deck,j)=>({id:actorIds[j],deck,x:spacing*deck+(deck===10?5:4.02),top:shelves[deck][1]}));
const pearls=[2,5,9].map((k,i)=>[Number((spacing*k+2.7+((hash(seed+i)%5)-2)*.08).toFixed(3)),Number((shelves[k][1]+.75).toFixed(3))]);
const boss=number%20===0;const outputs=[];const chosen=factories.map(f=>f.id);
for(let i=0;i<chosen.length;i++)outputs.push(runFactory(chosen[i],hash(seed+i*131),{world:worldIndex,level:number,difficulty,theme:world.name,style:world.style}));
const factoryPass=outputs.length===50&&outputs.every(validateFactoryOutput);
return {number,name:world.levelNames[within],world:world.name,worldIndex,withinWorld:within+1,tip:world.tips[within],cap:world.cap,rock:world.rock,accent:world.accent,shelves,pearls,boss,actors,checkpoint:Number((spacing*4+2).toFixed(3)),finish:Number((spacing*10+12).toFixed(3)),difficulty:Number(difficulty.toFixed(3)),seed,content:outputs,factoryPass,mechanics:world.mechanics[(within+worldIndex)%world.mechanics.length],routeVariant:hash(seed+777)%5,qa:{factoryOutputs:outputs.length,valid:factoryPass,requiredGates:["functional","gameplay","visual","progression","performance"]}};}
export function composeCampaign(){return Array.from({length:100},(_,i)=>composeLevel(i+1));}

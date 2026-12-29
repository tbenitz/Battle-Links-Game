import * as T from 'three'
import {Part,grp,V,black,rubber,steel,white,gold,cyan,red,pi,half,satin,enamel} from './modelMesh.js'
const yellow=0xe3fa45
const kitCache=new Map()
const shafts=[1.035,.995,.98,.965,.95,.942,.93,.921,.914,.903,.895,.89,.884,.842]
export const lengthOf=k=>shafts[k]??1
function club(k){
 const b=new Part(),m=lengthOf(k),y=-m,light=0xd5e3e9,mark=k===13?red:k>=10?gold:yellow
 b.pipe(k<4?black:steel,[0,.09,0],[0,y,0],.008,.0049)
 b.pipe(rubber,[0,.133,0],[0,-.184,0],k===13?.023:.016,.012)
 for(let i=0;i<5;i++)b.pipe(i%2?black:mark,[0,.129-.004*i,0],[0,.126-.004*i,0],.017)
 for(let h of [-.19,-.21,-.239,y+.094])b.pipe(h===-.21?mark:black,[0,h,0],[0,h-.017,0],.009)
 b.pipe(steel,[0,y+.071,0],[0,y,0],.008,.011)
 if(k<4){
  const t=1-.092*k
  b.profile(0x202c36,[[-.034,.041,.028,.022],[-.027,.065,.049,.012],[.003,.067,.062,.011],[.02,.057,.059,.004],[.031,.037,.038,-.006],[.034,.025,.023,-.009]].map(r=>r.map(n=>n*t)),18,[.046*t,y,.036],[0,0,-.35])
  b.oval(steel,[.047*t,y+.001,-.009],[.064*t,.034*t,.01],[.23,0,-.35],16)
  b.oval(0x546064,[.047*t,y+.002,-.017],[.049*t,.025*t,.003],[.23,0,-.35],16)
  for(const x of [.019,.076])b.box(mark,[x*t,y+.035-x*.34,.024],[.004,.001,.045],[0,0,-.35])
 }else if(k===13){
  b.box(black,[.038,y+.006,.007],[.116,.045,.051],[0,0,-.41])
  b.box(steel,[.038,y+.007,-.019],[.121,.04,.006],[0,0,-.41])
  b.box(white,[.05,y+.027,.015],[.003,.003,.079],[0,0,-.41])
  for(let s of [-1,1])b.oval(red,[.047+s*.038,y+.021-s*.016,.023],[.011,.006,.029],[0,0,-.41])
 }else{
  let loft=.27+(k-4)*.067
  b.box(steel,[.039,y+.004,.002],[.097,.051,.019],[loft,0,-.22,'ZXY'])
  b.box(light,[.039,y+.006,.011],[.093,.019,.018],[loft,0,-.22,'ZXY'])
  b.box(black,[.039,y+.007,.019],[.053,.012,.005],[loft,0,-.22,'ZXY'])
  b.oval(k>9?gold:steel,[.082,y-.005,.004],[.014,.033,.01],[loft,0,-.22,'ZXY'])
  for(let i=-3;i<4;i++){
   b.box(0x61717a,[.04,y+.004+.005*i*Math.cos(loft),-.008+.005*i*Math.sin(loft)],[.076,.001,.002],[loft,0,-.22,'ZXY'])
  }
 }
 return b.bake(null,satin)
}
const accents=[0x5cf6d8,0xfbbc42,0xfd6782,0x7ff0fc,0xb1ff35,0xf9914b,0xbcdcff,0x52f1a6,0xb47bfc,0x48a6ff,0xf958fa,0xffed67]
function blaster(k){
 const b=new Part(),a=accents[k],wide=k===3||k===5||k===9||k===10
 const m=[.424,.267,.654,.391,.4,.367,.388,.475,.369,.294,.444,.314][k],r=wide?.103:.055
 const shell=k===3||k===6||k===9?0xc7dfef:k===4?0x943470:0x283850
 const ring=(z,radius,thick,col)=>b.loop(col,[0,.102,-z],radius,thick)
 b.pipe(rubber,[0,-.094,.025],[0,.086,-.026],.029,.035)
 b.pipe(black,[0,.091,.102],[0,.091,-m],.054,.043,14)
 b.box(shell,[0,.088,-.053],[.112,.124,.251])
 b.box(black,[0,.086,.073],[.09,.093,.014])
 for(let j=0;j<4;j++)b.box(a,[0,.053+j*.016,.082],[.05,.009,.004])
 b.box(a,[0,.15,-.018],[.077,.014,.086])
 b.box(black,[0,.17,-.025],[.035,.013,.054])
 b.pipe(shell,[0,.102,-.115],[0,.102,-m+.035],.071,r,14)
 b.pipe(black,[0,.102,-m+.051],[0,.102,-m],r+.009,r+.014,16)
 ring(m,r,.009,a)
 for(let s of [-1,1]){
  b.oval(steel,[s*.055,.091,-.03],[.009,.032,.032])
  b.oval(a,[s*.065,.091,-.03],[.004,.023,.023])
  b.box(a,[s*.056,.129,-.092],[.009,.012,.111])
 }
 switch(k){
 case 0: for(let i=0;i<3;i++)ring(.178+i*.06,.066,.007,a);break
 case 1: b.box(a,[0,.119,-.198],[.123,.066,.113]);break
 case 2: b.pipe(black,[0,.206,.059],[0,.206,-.22],.032,.044);b.oval(a,[0,.206,.06],[.026,.026,.009]);break
 case 3: for(let i=0;i<8;i++)b.oval(white,[.091*Math.cos(i*pi/4),.102+.091*Math.sin(i*pi/4),-.255],[.032,.032,.067]);break
 case 4: b.oval(a,[0,.195,-.222],[.081,.071,.11]);b.oval(black,[0,.252,-.19],[.047,.023,.034]);break
 case 5: for(let i=0;i<3;i++)ring(.16+i*.063,.1+.014*i,.013,i===1?white:a);break
 case 6: for(let i=0;i<5;i++)b.pipe(a,[.055*Math.cos(i*1.257),.103+.055*Math.sin(i*1.257),-.158],[.112*Math.cos(i*1.257),.103+.112*Math.sin(i*1.257),-.371],.029,.004,5);break
 case 7: for(let i=0;i<4;i++)ring(.206+i*.053,.067,.025,i%2?black:a);break
 case 8: for(const s of [-1,1])b.pipe(a,[s*.046,.089,-.151],[s*.1,.089,-.413],.023,.011);break
 case 9: ring(.23,.164,.019,a);ring(.245,.139,.008,white);break
 case 10: for(let i=0;i<3;i++)ring(.22+i*.059,.119,.015,i===1?white:a);break
 case 11: b.loop(a,[0,.205,-.211],.073,.012,[0,half,0]);b.oval(a,[0,.205,-.211],[.035,.035,.035]);break
 }
 return b.bake(null,enamel)
}
export function hold(mount,gun,k){
 const key=gun>=0?'g'+gun:'c'+k
 if(mount.name===key)return
 if(!kitCache.has(key))kitCache.set(key,gun>=0?blaster(gun):club(k))
 mount.clear();mount.add(kitCache.get(key).clone());mount.name=key
}
// Four curled fingers, wrapped thumb, padded palm, piping and cuff.
export function glove(parent,s,c,detail=false){
 const b=new Part(),n=detail?12:7
 b.oval(white,[s*.037,0,.005],[.033,.052,.05],undefined,n)
 b.oval(0x97a7ad,[s*.064,.003,.009],[.009,.031,.032],undefined,n)
 b.oval(black,[s*.069,.006,.01],[.007,.027,.026],undefined,n)
 b.box(c,[s*.076,.01,.007],[.003,.008,.029],[.47,0,0])
 for(let i=0;i<4;i++){
  const y=-.033+.022*i
  b.oval(0xe1e4df,[s*.014,y,-.025],[.038-.002*Math.abs(2-i),.011,.014],[0,-s*.16,0],n)
  b.oval(white,[-s*.011,y,-.005],[.013,.011,.022],undefined,n)
 }
 b.oval(white,[-s*.002,.021,.022],[.017,.034,.015],[.25,0,.51*s],n)
 b.pipe(black,[.035*s,0,.026],[.05*s,0,.077],.036,.031)
 b.pipe(c,[.044*s,0,.057],[.046*s,0,.064],.036)
 return b.bake(parent)
}
export function phase(swing,charge,putt){
 if(swing<0)return -(charge||0)*(putt?.34:2.31)
 const d=swing-.32
 if(d<0)return -(putt?.34:2.31)*Math.sin(-d/.32*half)
 return (putt?.42:2.49)*Math.sin(Math.min(1,d/.4)*half)
}

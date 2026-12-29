import * as T from 'three'
import panel from '../assets/model-shell.js'
import {Part,grp,geo,enamel,satin,glass,black,rubber,steel,white,ivory,gold,red,cyan,pi,half} from './modelMesh.js'
const shells={}
// Creased BOB panels. Average normals on rounded corners but keep sharp panel edges.
for(const [name,[v,t]] of Object.entries(panel)){
 const g=geo(v.map(x=>x*.0001),t).toNonIndexed()
 g.computeVertexNormals()
 const norm=g.getAttribute('normal'), ns=t.map((_,i)=>new T.Vector3().fromBufferAttribute(norm,i)),neighbors=[]
 for(let i=0;i<t.length;i++) (neighbors[t[i]]??=[]).push(ns[i])
 for(let i=0;i<t.length;i++){
  const n=new T.Vector3()
  for(const u of neighbors[t[i]])if(ns[i].dot(u)>.68)n.add(u)
  n.normalize()
  norm.setXYZ(i,n.x,n.y,n.z)
 }
 shells[name]=g
}
export function bag(b,c,at,S=1){
 const [X,Y,Z]=at, pt=(x,y,z)=>[X+x*S,Y+y*S,Z+z*S]
 b.pipe(black,pt(0,0,0),pt(0,.88,0),.105*S,.114*S,14)
 b.pipe(c,pt(0,.12,0),pt(0,.71,0),.113*S,.12*S,14)
 b.oval(black,pt(0,.39,.079),[.108*S,.308*S,.078*S])
 for(const y of [.05,.13,.65,.70,.84])b.pipe(y===.65?white:black,pt(0,y,0),pt(0,y+.025,0),.125*S,.125*S,12)
 for(let i=0;i<6;i++){
  const x=Math.sin(i*1.05),z=Math.cos(i*1.05),h=1.035+i*.033,p=pt(.109*x,h,.109*z)
  b.pipe(steel,pt(.078*x,.84,.078*z),p,.007*S)
  b.oval(i>3?black:steel,p,[.028*S,.024*S,.056*S],[0,i*1.05,0],8)
 }
}
function tyre(parent,heavy,trim){
 const b=new Part()
 b.profile(0x15191d,[[-.101,.132],[-.097,.222],[-.074,.25],[.073,.25],[.097,.224],[.101,.132]],24,undefined,[0,0,half])
 b.pipe(black,[.097,0,0],[.105,0,0],.145,.145,20)
 b.loop(steel,[.105,0,0],.133,.008,[0,half,0],24)
 b.loop(rubber,[.1,0,0],.182,.005,[0,half,0],24)
 b.pipe(trim,[.102,0,0],[.124,0,0],.042,.04)
 for(let i=0;i<24;i++){
  let a=pi*i/12,y=Math.cos(a),z=Math.sin(a)
  b.box(rubber,[0,.247*y,.247*z],[.159,heavy?.023:.009,.038],[a,.15*(i%2?1:-1),0])
  if(i%4===0){
   b.box(steel,[.113,.078*y,.078*z],[.017,.115,.021],[a+.13,0,0])
   b.oval(white,[.125,.052*y,.052*z],[.007,.008,.008],undefined,6)
  }
 }
 return b.bake(parent,satin)
}
export function makeCart(type=0,c=0x26bca9){
 const root=grp(), near=grp(root),shell=grp(near),b=new Part()
 const long=type===1,utility=type===4,battle=type===5,heavy=type===2||battle,sport=type===3,ev=type===6,luxe=type===7
 const seat=luxe?0x9d5837:ev||heavy||sport?0x26333e:ivory
 const trim=luxe?gold:ev?cyan:sport?red:heavy?0xffb037:steel
 const paint=luxe?0x141822:c
 const roof=ev||luxe||heavy||sport?black:white
 const rise=heavy?.067:0
 b.add(paint,shells.nose).add(paint,shells.stern)
 b.add(roof,shells.roof,long?[0,0,.20]:undefined,long?[1,1,1.22]:undefined)
 b.add(seat,shells.seat).add(seat,shells.back)
 b.add(black,shells.chin).add(black,shells.bumper)
 b.box(rubber,[0,.253,0],[1.144,.083,.929])
 b.box(black,[0,.211,0],[.58,.082,2.032])
 b.box(black,[0,.713,-.523],[1.105,.201,.134],[-.22,0,0])
 // Instrument panel, footwell ribs, parking brake, steering column.
 b.box(rubber,[0,.765,-.429],[.214,.128,.026])
 b.box(cyan,[0,.771,-.408],[.172,.076,.01])
 for(let i=-7;i<=7;i++)b.box(0x454b4d,[i*.071,.296,-.218],[.022,.009,.44])
 for(let i=0;i<2;i++)b.box(steel,[-.212-.144*i,.342,-.391],[.084,.127,.03],[-.38,0,0])
 b.pipe(black,[-.285,.717,-.519],[-.285,.973,-.299],.038,.023)
 const steering=grp(shell,-.285,.974,-.299), wheel=new Part()
 steering.rotation.x=-.79
 wheel.loop(rubber,[0,0,0],.16,.015)
 wheel.pipe(trim,[0,0,-.022],[0,0,.022],.044)
 for(let j=0;j<3;j++)wheel.pipe(black,[0,0,0],[.16*Math.cos(j*2.094+.52),.16*Math.sin(j*2.094+.52),0],.016,.011)
 const tiller=wheel.bake(steering,satin)
 b.box(black,[0,.537,-1.143],[.487,.118,.021],[-.17,0,0])
 for(let i=0;i<4;i++)b.box(trim,[0,.493+i*.027,-1.16+ i*.004],[.461,.006,.006])
 b.oval(trim,[0,.651,-1.098],[.064,.031,.016])
 for(let s of [-1,1]){
  const xf=s*.546
  b.pipe(black,[xf,.695,-.658],[xf,1.753,-.45],.025)
  b.pipe(black,[xf,.672,.552],[xf,1.762,.552],.029)
  b.pipe(trim,[s*.559,.287,.082],[s*.559,.287,-.443],.018)
  b.pipe(black,[xf,.678,.272],[xf,.885,.263],.02)
  b.pipe(black,[xf,.885,.263],[xf,.877,-.046],.02)
  b.pipe(black,[xf,.877,-.046],[xf,.668,-.021],.02)
  b.box(rubber,[xf,.895,.111],[.072,.04,.346])
  b.box(black,[s*.62,1.289,-.545],[.18,.103,.06],[0,-s*.36,0])
  b.box(steel,[s*.62,1.289,-.545],[.158,.08,.073],[0,-s*.36,0])
  b.oval(black,[s*.411,.581,-1.105],[.148,.067,.029],[0,-s*.13,-s*.09])
  b.oval(ev?cyan:0xfff9db,[s*.409,.59,-1.124],[.121,.038,.024],[0,-s*.13,-s*.09])
  b.oval(red,[s*.439,.558,1.089],[.094,.061,.03])
  for(let i=0;i<4;i++)b.box(black,[s*.596,.547,.119+i*.042],[.018,.096,.017],[.21,0,0])
  for(let j=1;j<6;j++){
   b.pipe(luxe?gold:seat,[s*j*.086,.78,-.20],[s*j*.086,.78,.022],.004)
   b.pipe(luxe?gold:seat,[s*j*.086,.846,.3],[s*j*.086,1.139,.347],.004)
  }
  if(heavy){
   b.pipe(black,[s*.29,.329,-1.22],[s*.29,.607,-1.216],.028)
   b.pipe(black,[s*.46,.292,-.49],[s*.46,.27,.49],.048)
   b.box(trim,[s*.575,.283,-.037],[.107,.047,.862])
  }
  if(sport||ev)for(let i=0;i<3;i++)b.box(trim,[s*.598,.58,.394+.062*i],[.01,.134,.03],[.31,0,0])
 }
 if(long){
  b.add(seat,shells.seat,[0,0,.996]).add(seat,shells.back,[0,0,.913])
  b.box(black,[0,.247,1.274],[1.136,.094,.506])
  for(const x of [-.534,.534])b.pipe(black,[x,.685,.975],[x,1.743,1.07],.024)
 }else if(utility||battle){
  b.box(black,[0,.742,.882],[1.197,.086,.767])
  for(let i=0;i<3;i++)b.box(i===2?trim:rubber,[0,.811+i*.079,1.234],[1.193,.073,.047])
  for(let s of [-1,1])b.box(black,[s*.565,.898,.853],[.078,.273,.759])
 }else{
  b.box(black,[0,.53,1.234],[.92,.068,.312])
  bag(b,c,[-.255,.56,1.244],.91)
  bag(b,white,[.225,.56,1.244],.91)
  b.pipe(steel,[-.45,.89,1.136],[.45,.89,1.136],.021)
  for(const x of [-.45,.45])b.pipe(steel,[x,.486,.959],[x,.89,1.136],.025)
 }
 if(heavy){
  b.pipe(black,[-.55,.568,-1.204],[.55,.568,-1.204],.023)
  b.box(black,[0,1.837,-.721],[.865,.079,.123])
  for(let i=-4;i<=4;i++)b.box(battle&&i%2?red:0xfff8d1,[i*.09,1.837,-.788],[.071,.052,.021])
 }
 if(battle)for(const s of [-1,1]){
  b.pipe(black,[s*.406,1.152,.927],[s*.406,1.152,.301],.103,.072)
  b.pipe(trim,[s*.406,1.152,.417],[s*.406,1.152,.283],.089,.092)
  b.pipe(cyan,[s*.406,1.152,.304],[s*.406,1.152,.263],.054)
 }
 b.bake(shell,enamel)
 const windshield=new T.Mesh(new T.PlaneGeometry(1.057,.883),glass)
 shell.add(windshield);windshield.rotation.x=.194;windshield.position.set(0,1.227,-.554)
 const wheels=[]
 for(let x of [-1,1])for(let z of [-.74,.77]){
  const hub=grp(near,x*.505,.255,z)
  const mesh=wheels.length?wheels[0].mesh.clone():tyre(hub,heavy,trim)
  hub.add(mesh)
  wheels.push({hub,mesh,x,z})
 }
 shell.position.y=rise
 // At distance keep the original BOB silhouette and combine trim, panels
 // and tyres into one draw, omitting hidden cabin detail and moving parts.
 const farBody=new Part()
 farBody.add(paint,shells.nose).add(paint,shells.stern)
 farBody.add(roof,shells.roof,long?[0,0,.20]:undefined,long?[1,1,1.22]:undefined)
 farBody.box(seat,[0,.9,.336],[1.134,.46,.156]).box(black,[0,.252,0],[1.15,.104,1.097])
 for(let s of [-1,1]){
  farBody.pipe(black,[s*.546,.71,-.68],[s*.546,1.743,-.45],.033,.033,5)
  farBody.pipe(black,[s*.546,.68,.556],[s*.546,1.743,.556],.035,.035,5)
  for(let z of [-.74,.77]){
   farBody.pipe(black,[s*.392,.255,z],[s*.611,.255,z],.255,.255,8)
   farBody.pipe(steel,[s*.61,.255,z],[s*.625,.255,z],.139,.139,8)
  }
  if(!long)farBody.pipe(black,[s*.271,.461,1.183],[s*.271,1.414,1.183],.127,.131,6)
  farBody.box(white,[s*.4,.592,-1.117],[.217,.072,.045])
 }
 const far=farBody.bake(root,enamel)
 far.castShadow=far.visible=false
 let angle=0
 root.userData.pose=({dt=0,time=0,speed=0,steer=0,distance=0})=>{
  far.visible=distance>(far.visible?37:42)
  near.visible=!far.visible
  if(far.visible)return
  angle=(angle-speed*dt/.255)%(2*pi)
  for(const {mesh,hub,x,z} of wheels){
   hub.rotation.y=(x===-1?pi:0)+(z<0?-steer*.39:0)
   mesh.rotation.x=angle*x
  }
  tiller.rotation.z=-steer*1.62
  const moving=Math.min(Math.abs(speed)/14,1)
  shell.position.y=rise+Math.sin(time*17)*.009*moving
  shell.rotation.z=steer*.056*moving
  shell.rotation.x=Math.cos(time*14)*.006*moving
 }
 return root
}

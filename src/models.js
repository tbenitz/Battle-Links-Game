// Articulated athletes and first-person tools. +Y up, -Z down the fairway.
import * as T from 'three'
import {Part,grp,V,black,steel,white,gold,pi,half,cloth,rubber} from './modelMesh.js'
import {phase,glove,lengthOf,hold} from './modelKit.js'
import {bag} from './modelCart.js'
export {makeCart} from './modelCart.js'
const skin=[0xcb8c66,0x915b41,0xefbd94,0x6a4135,0xdc9d70,0xb27152,0xe2b193]
const hair=[0x513128,0x231e26,0x7d4930,0x211e22,0xcc9055,0x372624]
const cotton=0xe8e9dc
const ink=0x222934
const mix=T.MathUtils.lerp, sat=x=>Math.min(1,Math.max(0,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
const signs=[-1,1]
const up=V(0,1,0), down=V(0,-1,0)
const shade=(c,v)=>new T.Color(c).multiplyScalar(v).getHex()

function torso(parent,c,tone,pants){
 const b=new Part()
 b.profile(pants,[[-.088,.117,.092,.012],[-.034,.157,.12,.009],[.052,.166,.12,.007],[.087,.153,.107]],14)
 b.profile(c,[[.072,.15,.112],[.093,.167,.127],[.116,.173,.128],[.128,.164,.121],[.145,.166,.124],[.19,.153,.114],[.209,.158,.119],[.219,.153,.112],[.29,.169,.123,-.007],[.376,.194,.134,-.013],[.424,.206,.119,-.006],[.464,.198,.103],[.485,.148,.091],[.506,.068,.066]],16)
 b.profile(ink,[[.055,.162,.121],[.093,.16,.122]],16)
 b.box(steel,[0,.073,-.122],[.065,.037,.011])
 b.box(black,[0,.074,-.132],[.046,.022,.01])
 b.pipe(tone,[0,.494,0],[0,.594,.006],.072,.055)
 b.profile(shade(c,.52),[[.478,.096,.096],[.504,.093,.093],[.532,.076,.076]],14)
 b.box(shade(c,.66),[0,.421,-.131],[.025,.11,.008],[-.32,0,0])
 for(let j=0;j<3;j++)b.oval(white,[0,.384+.031*j,-.148+.009*j],[.005,.005,.004],undefined,6)
 for(const s of signs){
  b.box(c,[s*.049,.482,-.089],[.062,.058,.02],[-.39,s*.37,s*.54])
  b.box(pants,[s*.114,.071,-.089],[.019,.052,.012],[0,-s*.66,0])
  b.pipe(cotton,[s*.035,.478,.066],[s*.168,.446,.071],.004)
 }
 for(let j=0;j<3;j++)b.box(white,[-.087+j*.011,.397-j*.006,-.137-j*.002],[.005,.021,.004],[0,.4,-.43])
 for(let j=0;j<3;j++)b.box(white,[j*.022-.022,.392,.124],[.012,.051,.007],[0,0,-.43])
 return b.bake(parent)
}
function portrait(parent,i,c,tone){
 const b=new Part(),h=hair[i%hair.length],hat=i%3===0?white:i%3===1?black:c
 b.profile(tone,[[0,.032,.049,-.037],[.019,.052,.067,-.03],[.044,.069,.078,-.019],[.082,.076,.089,-.012],[.115,.081,.092,-.009],[.149,.083,.096,-.004],[.182,.084,.096,.001],[.219,.064,.078,.003],[.237,.022,.036]],16)
 b.oval(h,[0,.128,.045],[.082,.094,.063])
 if(i%3===2)b.oval(h,[0,.058,.114],[.045,.078,.044],[-.56,0,0])
 for(let s of signs){
  b.oval(tone,[s*.079,.095,0],[.015,.028,.019])
  b.oval(shade(tone,.6),[s*.087,.095,-.003],[.008,.018,.012])
  b.oval(h,[s*.077,.134,-.022],[.008,.026,.012])
  // Sunglasses with lenses, temple arms and a flush mirrored highlight.
  b.oval(black,[s*.04,.109,-.099],[.042,.027,.009],[0,-s*.36,0])
  b.oval(i%2?0x255e6c:0x263348,[s*.04,.109,-.102],[.037,.023,.009],[0,-s*.36,0])
  b.pipe(black,[s*.072,.116,-.089],[s*.084,.12,.013],.005)
  b.pipe(0x7ea7bd,[s*.018,.119,-.119],[s*.052,.12,-.107],.002)
 }
 b.pipe(black,[-.014,.117,-.11],[.014,.117,-.11],.004)
 b.oval(tone,[0,.085,-.1],[.015,.029,.019],[.31,0,0])
 b.oval(shade(tone,.45),[0,.047,-.098],[.022,.003,.003])
 if(i%4===1)b.oval(h,[0,.016,-.074],[.038,.019,.025])
 b.profile(hat,[[.149,.093,.114],[.164,.096,.118],[.189,.093,.115],[.211,.084,.099],[.229,.067,.076],[.239,.039,.045],[.243,.014,.018]],16)
 b.oval(hat,[0,.153,-.112],[.099,.009,.082],[.081,0,0],16)
 b.oval(i%3===0?c:black,[0,.145,-.113],[.098,.004,.083],[.081,0,0],16)
 b.oval(c,[0,.245,0],[.011,.007,.011])
 for(let j=-1;j<2;j++)b.box(i%3===0?c:white,[j*.014,.185,-.117],[.008,.033,.004],[-.15,0,-.43])
 const head=b.bake(parent)
 head.position.set(0,.527,-.026)
 return head
}
function arm(parent,s,c,tone){
 const b=new Part()
 b.profile(tone,[[0,.043],[.068,.047],[.125,.055],[.197,.051],[.263,.042],[.295,.04]],9)
 b.profile(c,[[-.043,.044],[-.016,.068],[.025,.077],[.087,.071],[.141,.068],[.154,.066],[.169,.069],[.179,.065]],12)
 b.pipe(white,[0,.159,0],[0,.167,0],.07)
 b.pipe(shade(c,.58),[0,.168,0],[0,.178,0],.068)
 const f=new Part()
 f.profile(tone,[[-.032,.022],[-.012,.038],[.028,.046],[.079,.044],[.163,.034],[.232,.029],[.274,.028]],10)
 f.pipe(s===1?black:white,[0,.211,0],[0,.254,0],.036)
 f.pipe(s===1?c:ink,[0,.246,0],[0,.251,0],.037)
 return {a:b.bake(parent),b:f.bake(parent),hand:glove(parent,s,c)}
}
function leg(parent,s,c,tone,pants){
 const b=new Part()
 b.profile(pants,[[-.064,.061,.071],[-.026,.086,.094],[.025,.087,.098],[.137,.081,.091],[.239,.073,.079],[.32,.066,.072],[.341,.069,.074],[.355,.067,.072]],11)
 b.pipe(tone,[0,.33,0],[0,.425,0],.056,.052)
 b.oval(tone,[0,.416,0],[.051,.052,.055])
 const calf=new Part()
 calf.profile(tone,[[0,.052,.05],[.07,.049,.052],[.14,.059,.065,.008],[.178,.057,.061,.01],[.265,.043,.048,.004],[.37,.031,.033],[.414,.029,.031]],11)
 calf.pipe(white,[0,.317,0],[0,.43,0],.042,.038)
 calf.pipe(c,[0,.335,0],[0,.345,0],.043)
 const shoe=new Part()
 shoe.profile(white,[[-.076,.058,.144,-.053],[-.054,.059,.141,-.054],[-.025,.054,.117,-.037],[.01,.049,.075,.005],[.018,.045,.061,.009]],12)
 shoe.profile(black,[[-.087,.058,.143,-.053],[-.074,.061,.146,-.053]],12)
 shoe.oval(c,[0,-.022,.052],[.051,.044,.034])
 for(let j=0;j<3;j++)shoe.box(ink,[.056*s,-.039,-.062+.018*j],[.008,.033,.01],[.45,0,0])
 return {a:b.bake(parent),b:calf.bake(parent),foot:shoe.bake(parent)}
}
function segment(part,a,b,len){
 const axis=b.clone().sub(a)
 part.position.copy(a);part.scale.y=axis.length()/len
 part.quaternion.setFromUnitVectors(up,axis.normalize())
}
// Elbows and knees bend along a pole vector in the plane perpendicular
// to each target. A small amount of reach allows full-extension animation.
function solve(parts,start,end,pole,l1,l2){
 const dir=end.clone().sub(start),d=Math.max(.006,dir.length())
 dir.normalize()
 const bend=pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 const k=(l1*l1-l2*l2+d*d)/(2*d)
 const joint=start.clone().addScaledVector(dir,k).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-k*k)))
 segment(parts.a,start,joint,l1);segment(parts.b,joint,end,l2)
}
function swingWeight(swing,last){
 if(swing<0)return 1
 return (last+(1-last)*.35*smooth((swing-.29)/.27))*(1-smooth((swing-.74)/.26))
}
function clubPose(grip,k,a,swing){
 // Grip moves on a short arc around the shoulders. The wrists unhinge into impact.
 const shaft=lengthOf(k),u=Math.abs(a)/2.4
 const reach=k===13?.30:.38
 const y=Math.sqrt(shaft*shaft-reach*reach)+.036
 const armAngle=a*.61
 const waggle=(swing<0?1:1-smooth(swing/.32))*(k===13?.051:.088)
 grip.position.set(.76-reach-.047-.237*u*u,1.413+(y-1.413)*Math.cos(armAngle),(y-1.413)*Math.sin(armAngle)+waggle)
 grip.rotation.set(a,0,Math.asin(reach/shaft)+u*.27,'XYZ')
}
// Rivals under about 30 pixels tall use a three-draw running silhouette.
// This level shares the gait phase so a camera move never restarts a stride.
function distantAthlete(root,c,tone,pants,index){
 const far=grp(root),t=new Part(),l=new Part()
 t.profile(c,[[.017,.145,.119],[.368,.188,.125],[.45,.21,.101],[.508,.077,.08]],8)
 t.pipe(tone,[0,.48,0],[0,.697,-.026],.064,.094,7)
 t.oval(index%3===0?white:index%3===1?black:c,[0,.705,-.047],[.106,.064,.15],undefined,7)
 t.pipe(pants,[0,-.069,0],[0,.067,0],.154,.16,8)
 for(const s of signs){
  t.pipe(c,[s*.177,.409,0],[s*.236,.227,-.04],.084,.063,6)
  t.pipe(tone,[s*.236,.227,-.04],[s*.206,.037,-.168],.053,.036,6)
 }
 const upper=t.bake(far)
 l.pipe(pants,[0,0,0],[0,-.36,0],.096,.073,6)
 l.pipe(tone,[0,-.342,0],[0,-.805,0],.06,.042,6)
 l.oval(white,[0,-.84,-.048],[.077,.068,.142],undefined,6)
 const left=l.bake(far),right=left.clone();far.add(right)
 far.visible=false;upper.castShadow=left.castShadow=right.castShadow=false
 return {far,upper,left,right}
}
export function makeGolfer(c=0x04a87a,index=0){
 const root=grp(),actor=grp(root),tone=skin[index%skin.length]
 const pants=[0x243346,0xc5af94,0x203440,0x354349][index%4]
 const {far,upper,left,right}=distantAthlete(root,c,tone,pants,index)
 const body=torso(actor,c,tone,pants),head=portrait(body,index,c,tone)
 const legs=signs.map(s=>leg(actor,s,c,tone,pants)),arms=signs.map(s=>arm(actor,s,c,tone))
 const grip=grp(actor),kit=grp(grip),carried=grp(body)
 const sack=new Part()
 bag(sack,c,[0,-.23,0],.61)
 sack.pipe(black,[0,.34,.02],[.095,.457,-.201],.021)
 sack.bake(carried)
 carried.position.set(.012,.145,.202);carried.rotation.z=.36
 let step=0,align=null,seat=null,reach=0,old='',change=0,last=1,ground=0
 root.userData.pose=state=>{
  const {dt=.016,time=0,speed=0,air=false,crouch=false,slide=false,drive=false,swing=-1,charge=0,club=0,gun=-1,fire=0,steer=0,celebrate=false,stun=false,collect=false,pitch=0}=state
  const putt=club===13, shooting=gun>=0&&!drive
  let want=+(!!(state.address||charge||swing>=0)&&!drive&&!shooting&&!celebrate)*(1-smooth((swing-.71)/.29))
  if(charge>0)last=charge
  const blend=1-Math.exp(-dt*14)
  align=mix(align??want,want,blend)
  seat=mix(seat??+drive,+drive,blend)
  reach=mix(reach,+!!collect,blend)
  ground=mix(ground,+(!!crouch||!!slide||!!stun),blend)
  if(old!==club+'/'+gun){old=club+'/'+gun;change=.16}
  change=Math.max(0,change-dt)
  const a=phase(swing,charge,putt)*swingWeight(swing,last)
  const run=sat(Math.abs(speed)/6),stride=sat(Math.abs(speed)/2.1)*(1-seat)*(1-align)
  const phaseRate=Math.min(Math.abs(speed),7)*2.46
  step+=phaseRate*dt
  const bob=.031*stride*Math.abs(Math.sin(step))+.004*Math.sin(time*3.2)
  const spin=half*align-a*.41,hips=half*align-a*.225
  actor.position.set(-.76*align-.285*seat,0,.11*seat-.058*Math.sin(a))
  const y=.916+bob-.081*align-.057*seat-.286*ground-.128*reach-.033*run*(1-seat)+.068*celebrate*Math.abs(Math.sin(time*6))
  far.visible=(state.distance||0)>(far.visible?38:43)
  actor.visible=!far.visible
  if(far.visible){
   far.position.copy(actor.position);far.position.y+=y
   upper.rotation.set(-.28*align-.13*stride,-spin,.05*Math.cos(step)*stride,'YXZ')
   for(let i=0;i<2;i++){
    const leg=i?right:left,s=signs[i]
    leg.visible=!drive
    leg.position.set(.091*s*(1-align),0,.124*s*align)
    leg.rotation.set(-.51*stride*s*Math.cos(step),-hips,s*.062,'YXZ')
    leg.scale.y=Math.min(y/.898,1)
   }
   return
  }
  body.position.set(0,y,0)
  body.rotation.set(-.337*align-.173*run*(1-seat)-.325*reach-.37*ground+.09*seat,-spin+.089*stride*Math.sin(step),-.068*Math.sin(a)+.051*stride*Math.cos(step),'YXZ')
  head.rotation.set(-.304*align+(shooting?pitch*.66:0)+.34*Math.max(0,a),.136*Math.sin(time*.83)-.27*Math.min(0,a)+.18*Math.max(0,a),0)
  carried.visible=!drive&&align<.35&&!slide&&!shooting&&stride>.17
  kit.visible=!drive&&!celebrate&&!stun
  hold(kit,gun,club)
  clubPose(grip,club,a,swing)
  if(shooting){
   grip.position.set(.141,y+.325,-.384+.066*fire)
   grip.rotation.set(pitch+.148*fire-change*3.1,0,0)
  }else if(align<1){
   grip.position.lerp(V(.278,y-.021,-.142),1-align)
   grip.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(1.19-change*2,0,.117)),1-align)
  }
  for(let i=0;i<2;i++){
   const s=signs[i],L=legs[i],A=arms[i],swingLeg=Math.cos(step)*s*stride
   const hip=V(.087*s,0,0).applyAxisAngle(up,-hips).add(body.position)
   const foot=V(s*(.118+.037*ground),.088+Math.max(0,Math.sin(step)*s)*.189*stride,.409*swingLeg)
   foot.lerp(V(.018,.088+.109*Math.max(0,a-.4)*(s>0?1:0),s*.224),align)
   if(air)foot.add(V(0,.18+.092*s,.109*s))
   if(slide)foot.z-=.535
   foot.lerp(V(.121*s,.396,-.437),seat)
   L.foot.position.copy(foot)
   L.foot.rotation.set(-.39*Math.max(0,swingLeg),-half*align-.08*s,0,'YXZ')
   solve(L,hip,foot,V(.11*s,0,-1).applyAxisAngle(up,-half*align),.419,.428)
   const shoulder=V(s*.191,.422,.001).applyQuaternion(body.quaternion).add(body.position)
   let target=V(0,-s*.052,0),rot=grip.quaternion.clone()
   if(shooting)target=s===1?V():V(0,.014,-.184)
   target.applyQuaternion(rot).add(grip.position)
   if(!shooting)rot.multiply(new T.Quaternion().setFromAxisAngle(up,-half*align))
   if(s===-1&&!shooting){
    target.lerp(V(-.265,y+.034+.111*stride,-.118-.389*swingLeg),1-align)
    rot.slerp(new T.Quaternion().setFromEuler(new T.Euler(.74,0,0)),1-align)
   }
   if(seat>0){
    const steering=s*.15*Math.sin(-steer*1.62)
    target.lerp(V(.151*s*Math.cos(-steer*1.62),.974+.71*steering,-.409-.71*steering),seat)
    rot.slerp(new T.Quaternion(),seat)
   }
   if(celebrate)target.set(.385*s,1.895+.108*Math.sin(time*10),-.159)
   A.hand.position.copy(target);A.hand.quaternion.copy(rot)
   const wrist=V(s*.052,0,.048).applyQuaternion(rot).add(target)
   const pole=V(s*.71,-.69,.61).applyAxisAngle(up,-spin)
   solve(A,shoulder,wrist,pole,.296,.284)
  }
 }
 root.userData.pose({})
 return root
}

// Camera-space viewmodel. Keep the head just behind the ball's projected
// centre at address, then sweep through it at 32% of the swing.
export function makeHands(c=0x00aa86){
 const root=grp(),grip=grp(root),kit=grp(grip)
 const arms=signs.map(s=>{
  const part=new Part()
  part.profile(skin[0],[[0,.062],[.12,.069],[.29,.047],[.366,.036],[.41,.034]],14)
  part.pipe(black,[0,.316,0],[0,.375,0],.047,.042)
  part.pipe(c,[0,.346,0],[0,.353,0],.047)
  part.pipe(white,[0,.365,0],[0,.37,0],.044)
  return {forearm:part.bake(root),hand:glove(root,s,c,true)}
 })
 const rest=V(.255,-.313,-.739)
 let last=1,switching=0,current='',travel=0
 root.userData.pose=state=>{
  let {time=0,dt=.016,speed=0,drive=false,swing=-1,charge=0,club=0,gun=-1,fire=0}=state
  const shooting=gun>=0,k=shooting?'g'+gun:'c'+club
  if(drive||state.stun||state.celebrate){
   grip.visible=false
   for(let a of arms)a.hand.visible=a.forearm.visible=false
   return
  }
  if(k!==current){
   switching=current?.22:0;current=k
   hold(kit,gun,club)
   kit.children[0].castShadow=false
  }
  grip.visible=true
  switching=Math.max(0,switching-dt)
  travel=mix(travel,+(state.address===false&&swing<0&&!charge),1-Math.exp(-dt*13))
  const jogging=sat(Math.abs(speed)/5),bounce=Math.sin(time*13)*.023*jogging
  const drop=.258*smooth(switching/.22)
  if(charge>0)last=charge
  const a=phase(swing,charge,club===13)*swingWeight(swing,last)
  if(shooting){
   grip.position.set(.214+.011*Math.sin(time*2),-.259+bounce-drop,-.404+fire*.092)
   grip.rotation.set(fire*.198-switching*1.96,.112,.01)
  }else{
   const shaft=lengthOf(club)
   grip.position.copy(rest)
   grip.position.x-=.114*Math.sin(a*.9)
   grip.position.y+=.153*(1-Math.cos(a*.74))+bounce-drop
   grip.position.z+=.111*Math.abs(a)
   // Project the ball into the camera rig, including zoom and vertical look.
   // Leave a small address gap and close it as the downswing reaches contact.
   const d=V(-.202-.058*smooth(swing/.32),-.231,-1)
   if(root.parent?.isCamera&&state.address&&state.b){
    const cam=root.parent
    const target=cam.worldToLocal(V(state.b.x,state.b.y,state.b.z))
    if(target.z<-.35){
     const zoom=sat((56-cam.fov)/14)
     grip.position.y+=zoom*.081
     grip.position.x-=zoom*.03
     target.multiplyScalar(-1.75/target.z)
     d.x=T.MathUtils.clamp(target.x-.201- .051*smooth(swing/.32)+zoom*.03,-.8,.55)
     d.y=T.MathUtils.clamp(target.y+.302-zoom*.081,-.75,.67)
    }
   }
   d.normalize()
   grip.quaternion.setFromUnitVectors(down,d)
   const plane=new T.Quaternion().setFromEuler(new T.Euler(.51*(1-Math.cos(a)),a*.87,-a*.34,'YXZ'))
   grip.quaternion.premultiply(plane)
   grip.position.lerp(V(.291,-.277+bounce-drop,-.546),travel)
   grip.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(2.15,0,.084)),travel)
   grip.scale.set(1,mix(1.068/shaft,1,travel),1)
  }
  if(shooting)grip.scale.setScalar(1)
  for(let i=0;i<2;i++){
   const s=signs[i],{hand,forearm}=arms[i]
   hand.visible=forearm.visible=s>0||shooting||travel<.58
   if(!hand.visible)continue
   const target=shooting?(s===1?V():V(0,.029,-.189)):V(0,-s*.053,0)
   target.applyQuaternion(grip.quaternion).add(grip.position)
   hand.position.copy(target); hand.quaternion.copy(grip.quaternion)
   const wrist=V(s*.052,.016,.048).applyQuaternion(grip.quaternion).add(target)
   segment(forearm,V(s*.375,-.373+bounce,-.139),wrist,.413)
  }
 }
 root.userData.pose({})
 root.traverse(o=>o.castShadow=false)
 return root
}

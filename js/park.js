/* ================= PARK (3v3 blacktop) ================= */
const PARK_TREES=(()=>{const R=mulberry(77),a=[];for(let x=20;x<150;x+=9+R()*6)a.push({x,y:-14-R()*12,h:9+R()*6,r:4+R()*3,k:R()});return a})();
const PARK_CRACKS=(()=>{const R=mulberry(91),a=[];for(let i=0;i<9;i++){let x=50+R()*42,y=2+R()*46;const pts=[[x,y]];for(let j=0;j<5;j++){x+=(R()-.5)*4;y+=(R()-.3)*3;pts.push([x,y])}a.push(pts)}return a})();
const PARK_FANS=(()=>{const R=mulberry(23),sh=['#e11d48','#f8fafc','#1f2937','#2563eb','#16a34a','#f59e0b','#7c3aed','#0f766e','#9ca3af'];return Array.from({length:9},(_,i)=>({x:50+i*4.6+R()*2,y:-4.2-R()*1.6,c1:sh[Math.floor(R()*sh.length)],h:64+Math.floor(R()*12),sit:i===2||i===3||i===6,id:'pf'+i}))})();
function parkBG(P,poly,W3,g){const sun=g.tod==='sunset';
  const sk=cx.createLinearGradient(0,0,0,CH*.6);if(sun){sk.addColorStop(0,'#2a1f45');sk.addColorStop(.55,'#c2536b');sk.addColorStop(1,'#ffb067')}else{sk.addColorStop(0,'#6fa9e6');sk.addColorStop(1,'#d3e8fb')}cx.fillStyle=sk;cx.fillRect(0,0,CW,CH);
  poly(W3([[-60,-60],[180,-60],[180,90],[-60,90]]),sun?'#3f4a2d':'#5b8a40');
  for(const t of PARK_TREES){const b0=P(t.x,t.y,0),b1=P(t.x,t.y,t.h*.55);if(b0.d<2)continue;cx.strokeStyle=sun?'#3b2a22':'#5a4030';cx.lineWidth=Math.max(1.5,.5*b0.s);cx.beginPath();cx.moveTo(b0.x,b0.y);cx.lineTo(b1.x,b1.y);cx.stroke();
    const c=P(t.x,t.y,t.h),rr=t.r*c.s;const base=sun?['#2f4a2a','#3d5a2f','#4a3f2a']:['#2f6b34','#3a7d3c','#4c8f45'];cx.fillStyle=base[Math.floor(t.k*3)];cx.beginPath();cx.arc(c.x,c.y,rr,0,7);cx.arc(c.x-rr*.6,c.y+rr*.25,rr*.75,0,7);cx.arc(c.x+rr*.6,c.y+rr*.2,rr*.7,0,7);cx.fill()}
  // chain-link fences: far sideline and behind the hoop
  const fence=(x0,y0,x1,y1)=>{const H=10,L=Math.hypot(x1-x0,y1-y0),n=Math.ceil(L/6),ux=(x1-x0)/L,uy=(y1-y0)/L;
    cx.strokeStyle=sun?'rgba(70,60,70,.55)':'rgba(120,130,140,.5)';cx.lineWidth=1;const step=LITE?2.4:1.2;
    for(let s2=-H;s2<L;s2+=step){const a0=Math.max(0,s2),a1=Math.min(L,s2+H);if(a1<=a0)continue;const p1=P(x0+ux*a0,y0+uy*a0,a0-s2),p2=P(x0+ux*a1,y0+uy*a1,a1-s2);cx.beginPath();cx.moveTo(p1.x,p1.y);cx.lineTo(p2.x,p2.y);cx.stroke();
      const q1=P(x0+ux*a0,y0+uy*a0,H-(a0-s2)),q2=P(x0+ux*a1,y0+uy*a1,H-(a1-s2));cx.beginPath();cx.moveTo(q1.x,q1.y);cx.lineTo(q2.x,q2.y);cx.stroke()}
    cx.strokeStyle=sun?'#4a4450':'#8a929c';for(let i=0;i<=n;i++){const x=x0+ux*L*i/n,y=y0+uy*L*i/n,a=P(x,y,0),b=P(x,y,H+.3);cx.lineWidth=Math.max(1.5,.22*a.s);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
    const t0=P(x0,y0,H),t1=P(x1,y1,H);cx.lineWidth=Math.max(1.5,.18*t0.s);cx.beginPath();cx.moveTo(t0.x,t0.y);cx.lineTo(t1.x,t1.y);cx.stroke()};
  fence(36,-7,104,-7);fence(104,-7,104,57)}
function parkCourt(P,poly,W3,arc,wline,g){const sun=g.tod==='sunset';
  poly(W3([[41,-2.5],[97,-2.5],[97,52.5],[41,52.5]]),sun?'#2b2a2f':'#34363b');
  poly(W3([[41,-2.5],[97,-2.5],[97,-2.2],[41,-2.2]]),'#55585e');
  const lw=Math.max(1.2,.15*P(70,25).s),LC=sun?'rgba(255,236,214,.82)':'rgba(255,255,255,.85)';
  cx.lineWidth=Math.max(.8,.07*P(70,25).s);cx.strokeStyle='rgba(15,15,18,.35)';for(const c of PARK_CRACKS){const q=c.map(([x,y])=>P(x,y));cx.beginPath();q.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.stroke()}
  poly(W3([[75,17],[94,17],[94,33],[75,33]]),sun?'rgba(150,60,50,.55)':'rgba(170,50,45,.6)');
  poly(W3([[47,0],[94,0],[94,50],[47,50]]),null,LC,lw);poly(W3([[47,0],[47,50]]),null,LC,lw,false);
  poly(arc(47,25,6,-Math.PI/2,Math.PI/2,24),null,LC,lw,false);
  poly(W3([[94,17],[75,17],[75,33],[94,33]]),null,LC,lw,false);poly(arc(75,25,6,0,Math.PI*2,40),null,LC,lw);
  const A=Math.atan2(22,Math.sqrt(23.75**2-22**2));{const pts=[[94,3]];for(let i=0;i<=60;i++){const a=Math.PI+A-2*A*i/60;pts.push([88.75+Math.cos(a)*23.75,25+Math.sin(a)*23.75])}pts.push([94,47]);wline(pts,LC,lw)}
  poly(arc(88.75,25,4,Math.PI/2,Math.PI*1.5,20),null,LC,lw,false)}
function parkDeco(items,P,g){
  for(const[bx0]of[[55],[71]]){const by=-4.6;items.push({d:P(bx0,by,1.5).d+.3,f:()=>{const sl=[P(bx0-2.5,by,1.6),P(bx0+2.5,by,1.6),P(bx0+2.5,by+1,1.6),P(bx0-2.5,by+1,1.6)],bk=[P(bx0-2.5,by-.1,1.7),P(bx0+2.5,by-.1,1.7),P(bx0+2.5,by-.1,3.2),P(bx0-2.5,by-.1,3.2)];
    cx.fillStyle='#2f5d3a';cx.beginPath();bk.forEach((p,j)=>j?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.fill();cx.fillStyle='#3d7449';cx.beginPath();sl.forEach((p,j)=>j?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.fill();
    cx.strokeStyle='#222';cx.lineWidth=Math.max(1,.1*sl[0].s);for(const lx of[bx0-2.2,bx0+2.2]){const a=P(lx,by+.5,1.6),b=P(lx,by+.5,0);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}}})}
  const hype=Math.min(1,g.hype||0);
  for(const f of PARK_FANS){const ch=hype>.4&&!f.sit,e={deco:true,fan:true,seated:f.sit,clap:hype>.4,cheer:ch&&f.h%2?'jump':null,fanC:{c1:f.c1,c2:shade(f.c1,.8)},pl:{h:f.h,id:f.id,name:'Fan',num:''},t:0,x:f.x,y:f.sit?(f.x<63?-4.1:-4.1):f.y,vx:0,vy:0,fx:0,fy:1,ph:0,db:0,jump:0,stun:0,sm:null,slot:0};
    items.push({d:P(e.x,e.y,3).d,f:()=>drawPerson(e,P)})}}
function parkHoop(d,hx,bx,px,P,g){const sun=g.tod==='sunset';
  const pole=[P(px,25,0),P(px,25,12.4),P(bx-d*.25,25,12.4)];cx.lineCap='round';cx.strokeStyle=sun?'#3a3c44':'#5b6068';cx.lineWidth=Math.max(3,.75*pole[0].s);cx.beginPath();cx.moveTo(pole[0].x,pole[0].y);cx.lineTo(pole[1].x,pole[1].y);cx.lineTo(pole[2].x,pole[2].y);cx.stroke();
  const bd=[P(bx,22.5,9),P(bx,27.5,9),P(bx,27.5,12.8),P(bx,22.5,12.8)];cx.beginPath();bd.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.closePath();cx.fillStyle=sun?'#8d8f99':'#b9bec6';cx.fill();cx.strokeStyle=sun?'#e9dccb':'#f4f4f5';cx.lineWidth=Math.max(1.5,.12*bd[0].s);cx.stroke();
  for(let k=1;k<5;k++){const a=P(bx,22.5+k,9),b=P(bx,22.5+k,12.8);cx.strokeStyle='rgba(0,0,0,.12)';cx.lineWidth=1;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
  const sq=[P(bx,24,10),P(bx,26,10),P(bx,26,11.5),P(bx,24,11.5)];cx.beginPath();sq.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.closePath();cx.strokeStyle=sun?'#e9dccb':'#f4f4f5';cx.lineWidth=1.5;cx.stroke();
  const swish=g.net>0&&Math.abs(g.ball.x-hx)<3;const rim=[],low=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*2;rim.push(P(hx+Math.cos(a)*.75,25+Math.sin(a)*.75,10));low.push(P(hx+Math.cos(a)*.5,25+Math.sin(a)*.5,8.6+(swish?Math.sin(g.time*30+i)*.18:0)))}
  cx.strokeStyle='#c7ccd3';cx.lineWidth=Math.max(1,.08*rim[0].s);cx.setLineDash([2,1.5]);for(let i=0;i<24;i+=2){cx.beginPath();cx.moveTo(rim[i].x,rim[i].y);cx.lineTo(low[i].x,low[i].y);cx.stroke()}cx.setLineDash([]);
  cx.strokeStyle='#d1d5db';cx.beginPath();low.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.stroke();
  cx.strokeStyle=sun?'#d0571f':'#f0601f';cx.lineWidth=Math.max(2,.14*rim[0].s);cx.beginPath();rim.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.stroke();cx.lineCap='butt'}
function kitFor(tm,st){if(!tm)return{jer:'#888',trim:'#fff',shorts:'#666',num:'#fff'};
  if(st==='home'){const tr=lum(tm.c1)>.72?tm.c2:tm.c1;return{jer:'#f3f5f7',trim:tr,shorts:'#e6eaee',num:tr}}
  if(st==='alt'){const tr=lum(tm.c1)>=lum(tm.c2)?tm.c1:tm.c2;return{jer:'#1c1e23',trim:lum(tr)<.25?'#e9e6df':tr,shorts:'#16171b',num:lum(tr)<.25?'#e9e6df':tr}}
  let jer=lum(tm.c1)>.72?tm.c2:tm.c1,tr=jer===tm.c1?tm.c2:tm.c1;if(Math.abs(lum(jer)-lum(tr))<.25)tr=lum(jer)>.5?'#111827':'#f8fafc';return{jer,trim:tr,shorts:shade(jer,.8),num:tr}}
function kitOf(ti){return kitFor(G.teams[ti],(G.uni&&G.uni[ti])||(ti?'away':'home'))}
function fallAng(e){if(!(e.fallT>0))return 0;const el=e.fallD-e.fallT,k=el<.28?1-Math.pow(1-el/.28,2):e.fallT<.5?e.fallT/.5:1;return 1.42*k}
function knockDown(e,dx,dy,dur){const L=Math.hypot(dx,dy)||1;e.fallX=dx/L;e.fallY=dy/L;e.fallD=e.fallT=dur;e.stun=Math.max(e.stun||0,dur);e.vx=e.vy=0;e.jump=0;e.sm=null}
function drawPerson(e,P){if(e.fallT>0){const a=fallAng(e),c=Math.cos(a),sn=Math.sin(a),ux=e.fallX,uy=e.fallY,P0=P;P=(x,y,z=0)=>{const ox=x-e.x,oy=y-e.y,f=ox*ux+oy*uy,r=-ox*uy+oy*ux,f2=f*c+z*sn,z2=-f*sn+z*c+.35*sn;return P0(e.x+ux*f2-uy*r,e.y+uy*f2+ux*r,Math.max(.05,z2))}}
  const g=G,b=g.ball,tm=e.ref?{c1:'#e5e7eb',c2:'#111'}:e.coach?{c1:'#2a2f3a',c2:'#9ca3af'}:e.fan?e.fanC:g.teams[e.t],H=e.pl.h/12,fx=e.fx,fy=e.fy,rx=fy,ry=-fx;
  const dk=dkOf(e),CL=!e.ref&&!e.coach&&!e.fan?(celOf(e)||(e.cheer?{k:e.cheer,s:0}:null)):null,ct=nowS()-(CL?CL.s:0)+(e.slot||0)*.37;
  const hop=CL&&dk<0&&!(e.jump>0)?(CL.k==='jump'?Math.abs(Math.sin(ct*6.5))*1.4:CL.k==='three'||CL.k==='flex'?Math.max(0,Math.sin(ct*5))*.5*(ct<1?1:0):0):0;
  const jz=dk>=0?dunkZ(dk):e.jump>0?Math.sin(clamp((.5-e.jump)/.5,0,1)*Math.PI)*2.6:hop;e.jz=jz;
  const spd=Math.hypot(e.vx,e.vy),run=Math.min(1,spd/10),ph=e.ph||0,bob=Math.abs(Math.cos(ph))*.18*run,lean=.09*run;
  const holder=!e.deco&&b.state==='held'&&b.holder===e,ftS=g.state==='ft'&&g.ft&&g.ft.e===e,shooting=e.sm!=null||(b.state==='shot'&&b.shot&&b.shot.e===e&&b.t<.3)||(ftS&&g.ft.ph==='fly'&&g.ft.t>.45),defense=!e.ref&&!e.deco&&g.poss!=null&&g.poss!==e.t&&b.state!=='loose';
  const crouch=e.post?.08*H:defense&&!e.jump&&!e.human?.06*H:defense&&!e.jump?.05*H:0;
  const seatDrop=e.seated?.28*H:0;
  const at=(f,r,z)=>{z-=seatDrop*(z>.3*H?1:z/(.3*H));const up=z>.45*H;const f2=f+(z>.5*H?lean*H*(z-.5*H)/(.5*H):0);return P(e.x+fx*f2+rx*r,e.y+fy*f2+ry*r,z+jz-(z>.1?crouch*(z/H):0)+(up?bob:bob*.6*(z/(.45*H))))};
  const KT=!e.ref&&!e.coach&&!e.fan&&(e.t===0||e.t===1)?kitOf(e.t):null,skin=skinOf(e.pl),jer=KT?KT.jer:tm.c1,trim=KT?KT.trim:tm.c2,shorts=e.ref?'#141414':KT?KT.shorts:shade(tm.c1,.8),gh=e.ref||e.coach||e.fan?1:gearHash(e.pl),sock=gh%3===0?'#f4f4f5':gh%3===1?jer:'#18181b',gearC=gh%2?'#18181b':trim,LK=e.ref||e.coach||e.fan?null:lookOf(e.pl),band=!e.ref&&!e.coach&&(LK&&LK.band?LK.band!=='none':gh%5<2),sleeveSide=!e.ref&&!e.coach?(LK&&LK.slv?(LK.slv==='none'?'':LK.slv):gh%7<2?(gh%2?'L':'R'):''):'',wrist=!e.ref&&!e.coach&&gh%4===0;
  const sw=Math.sin(ph)*run;
  const legJ=(p,side)=>{const sn=Math.sin(p),cs=Math.cos(p),swing=Math.max(0,cs),ff=sn*.3*H*run,fz=swing*.27*H*run*(.5+.5*Math.max(0,-sn+.3)),kf=ff*.5+swing*.14*H*run+.03*H,kz=.27*H+swing*.11*H*run;
    return[P(e.x+fx*kf+rx*side*.09*H,e.y+fy*kf+ry*side*.09*H,kz+jz-crouch*.27),P(e.x+fx*ff+rx*side*.09*H,e.y+fy*ff+ry*side*.09*H,fz+jz)]};
  const[kneeL,footL]=legJ(ph,-1),[kneeR,footR]=legJ(ph+Math.PI,1);
  const hipL=at(0,-.085*H,.5*H),hipR=at(0,.085*H,.5*H),
    shL=at(0,-.14*H,.79*H),shR=at(0,.14*H,.79*H),neck=at(0,0,.84*H),head=at(.01*H,0,.92*H);
  let hL,hR,eL,eR;
  if(dk>=0&&dk<.8){const h=atk(e.t),side=h.x<47?1:-1,rim={x:h.x+side*.55,y:h.y,z:10.1},
    k=dk<.14?0:dk<.46?Math.pow((dk-.14)/.32,.8):dk<.74?1:1-(dk-.74)/.06*.5,W=(f,r,z)=>({x:e.x+fx*f+rx*r,y:e.y+fy*f+ry*r,z:z+jz}),PW=q=>P(q.x,q.y,q.z);
    const arm2=sg=>{const sh=W(0,sg*.14*H,.79*H),pose=dk<.14?W(.22*H,sg*.05*H,.6*H+dk/.14*.15*H):W(.12*H,sg*.09*H,1.22*H),tg={x:rim.x+rx*sg*.42,y:rim.y+ry*sg*.42,z:rim.z};
      let hd={x:pose.x+(tg.x-pose.x)*k,y:pose.y+(tg.y-pose.y)*k,z:pose.z+(tg.z-pose.z)*k};const dx=hd.x-sh.x,dy=hd.y-sh.y,dz=hd.z-sh.z,L=Math.hypot(dx,dy,dz)||1,R=.46*H;
      if(L>R)hd={x:sh.x+dx/L*R,y:sh.y+dy/L*R,z:sh.z+dz/L*R};const LL=Math.min(L,R),bend=Math.sqrt(Math.max(0,R*R/4-LL*LL/4));
      const el={x:(sh.x+hd.x)/2+rx*sg*bend*.7-fx*bend*.3,y:(sh.y+hd.y)/2+ry*sg*bend*.7-fy*bend*.3,z:(sh.z+hd.z)/2-bend*.4};return[PW(hd),PW(el)]};
    [hL,eL]=arm2(-1);[hR,eR]=arm2(1)}
  else if(e.contestT>0&&!holder&&!shooting&&!(e.jump>0)){hL=at(.16*H,-.13*H,1.24*H);hR=at(.16*H,.13*H,1.26*H);eL=at(.1*H,-.18*H,1.0*H);eR=at(.1*H,.18*H,1.01*H)}
  else if(CL&&!holder&&!shooting&&!(e.jump>0)){const w=Math.sin(ct*8);
    if(CL.k==='jump'){hL=at(.03*H,-.3*H,1.28*H);hR=at(.03*H,.3*H,1.28*H);eL=at(.02*H,-.25*H,1.04*H);eR=at(.02*H,.25*H,1.04*H)}
    else if(CL.k==='three'){hR=at(.06*H,.17*H,1.32*H+w*.03*H);eR=at(.05*H,.18*H,1.07*H);hL=at(.02*H,-.16*H,.45*H);eL=at(0,-.18*H,.62*H)}
    else if(CL.k==='shove'){const pz=Math.max(0,w)*.12*H;hL=at(.3*H+pz,-.1*H,.78*H);hR=at(.3*H+pz,.1*H,.78*H);eL=at(.14*H,-.2*H,.72*H);eR=at(.14*H,.2*H,.72*H)}
    else if(CL.k==='wag'){hR=at(.44*H,.12*H+w*.09*H,.98*H);eR=at(.24*H,.17*H,.88*H);hL=at(.02*H,-.16*H,.45*H);eL=at(0,-.18*H,.62*H)}
    else if(CL.k==='pound'){const p2=Math.max(0,w);hR=at(.1*H+p2*.06*H,.03*H,.72*H);eR=at(.12*H,.22*H,.68*H);hL=at(.04*H,-.27*H,1.02*H);eL=at(.02*H,-.33*H,.8*H)}
    else{const f2=.02*H*Math.max(0,w);hL=at(.05*H,-.26*H,1.0*H+f2);hR=at(.05*H,.26*H,1.0*H+f2);eL=at(.03*H,-.34*H,.8*H);eR=at(.03*H,.34*H,.8*H)}}
  else if(shooting){const J=jsOf(e.pl),sz=J.set;hL=at(.12*H,-.05*H,(sz-.02)*H);hR=at(.12*H,.05*H,sz*H);eL=at(.14*H,-.13*H,(sz-.15)*H);eR=at(.14*H,.13*H,(sz-.14)*H)}
  else if(e.jump>0&&!holder){hL=at(.05*H,-.12*H,1.2*H);hR=at(.05*H,.12*H,1.2*H);eL=at(.04*H,-.15*H,1*H);eR=at(.04*H,.15*H,1*H)}
  else if(ftS){hL=at(.2*H,-.07*H,.6*H);hR=at(.2*H,.07*H,.6*H);eL=at(.08*H,-.16*H,.62*H);eR=at(.08*H,.16*H,.62*H)}
  else if(holder&&g.inb&&g.inb.e===e){hL=at(.17*H,-.08*H,.62*H);hR=at(.17*H,.08*H,.62*H);eL=at(.07*H,-.17*H,.62*H);eR=at(.07*H,.17*H,.62*H)}
  else if(holder){const bz=(.4+(H*.4-.4)*Math.abs(Math.cos(e.db||0)));hR=at(.11*H,.13*H,Math.max(bz+.35,.36*H));eR=at(.02*H,.19*H,.58*H);hL=at(.2*H,-.17*H,.56*H);eL=at(.06*H,-.2*H,.64*H)}
  else if(defense){hL=at(.14*H,-.33*H,.66*H);hR=at(.14*H,.33*H,.66*H);eL=at(.05*H,-.24*H,.7*H);eR=at(.05*H,.24*H,.7*H)}
  else if(e.gesture){const w=g.time*2.6+e.slot;hL=at(.26*H,-.06*H,.72*H);eL=at(.1*H,-.16*H,.66*H);hR=at(.3*H+Math.sin(w*1.7)*.06*H,.16*H+Math.cos(w)*.08*H,.82*H+Math.sin(w)*.14*H);eR=at(.12*H,.2*H,.72*H+Math.sin(w)*.05*H)}
  else if(e.clap){const c=Math.abs(Math.sin(g.time*9+e.slot))*.06*H;hL=at(.2*H,-.03*H-c,.82*H);hR=at(.2*H,.03*H+c,.82*H);eL=at(.1*H,-.17*H,.66*H);eR=at(.1*H,.17*H,.66*H)}
  else if(e.whistle){hL=at(-sw*.1*H,-.18*H,.43*H);eL=at(0,-.18*H,.62*H);hR=at(.04*H,.15*H,1.22*H);eR=at(.03*H,.17*H,1*H)}
  else{const aL=-Math.sin(ph),aR=Math.sin(ph),hz=.43*H+(.17*H)*run;
    eL=at(aL*.11*H*run-.03*H*run,-.18*H,.62*H-.02*H*run);eR=at(aR*.11*H*run-.03*H*run,.18*H,.62*H-.02*H*run);
    hL=at(aL*.22*H*run+.09*H*run,-.15*H,hz+Math.max(0,aL)*.1*H*run);hR=at(aR*.22*H*run+.09*H*run,.15*H,hz+Math.max(0,aR)*.1*H*run)}
  const k=head.s,limb=(a,c,w,col)=>{cx.strokeStyle=col;cx.lineWidth=Math.max(1.5,w*k);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(c.x,c.y);cx.stroke()};
  cx.lineCap='round';cx.lineJoin='round';
  const leftFar=shL.d>shR.d;
  const arm=(sh,el,hd,sl)=>{limb(sh,sh,.5,jer);limb(sh,el,.36,sl?gearC:skin);limb(el,hd,.3,sl?gearC:skin);if(wrist)limb(ank(el,hd,.82),ank(el,hd,.92),.36,trim);limb(hd,hd,.36,skin)};
  const ank=(a,c,t)=>({x:a.x+(c.x-a.x)*t,y:a.y+(c.y-a.y)*t});
  const seatedLegs=[];const leg=(hp,kn,ft)=>{if(e.seated&&!leg.now){seatedLegs.push([hp,kn,ft]);return}if(e.seated){const sd=hp===hipL?-1:1,hz=.22*H,K=(f,r,z)=>P(e.x+fx*f+rx*r,e.y+fy*f+ry*r,z),kn2=K(.27*H,sd*.1*H,hz),ft2=K(.3*H,sd*.11*H,.03),th=K(.14*H,sd*.09*H,hz);if(e.coach||e.ref||e.fan){const pc=e.fan?'#1e293b':'#111';limb(hp,kn2,.55,pc);limb(kn2,ft2,.46,pc);limb(ft2,ft2,.5,'#0a0a0a');return}limb(hp,th,.72,shorts);limb(th,kn2,.5,skin);limb(kn2,ft2,.42,skin);limb(ank(kn2,ft2,.62),ft2,.47,sock);limb(ank(kn2,ft2,.66),ank(kn2,ft2,.7),.48,trim);limb(ft2,ft2,.5,'#f4f4f5');limb(ft2,ft2,.32,'#151515');return}if(e.ref||e.coach){limb(hp,kn,.55,'#111');limb(kn,ft,.46,'#111');limb(ft,ft,.5,'#0a0a0a');return}limb(hp,kn,.52,skin);limb(kn,ft,.42,skin);limb(ank(kn,ft,.62),ft,.47,sock);limb(ank(kn,ft,.66),ank(kn,ft,.7),.48,trim);limb(ft,ft,.5,'#f4f4f5');limb(ft,ft,.32,'#151515')};
  if(leftFar){arm(shL,eL,hL,sleeveSide==='L');leg(hipL,kneeL,footL);leg(hipR,kneeR,footR)}else{arm(shR,eR,hR,sleeveSide==='R');leg(hipR,kneeR,footR);leg(hipL,kneeL,footL)}
  // shorts
  const sbz=e.seated?.47*H:.36*H,tL=at(0,-.12*H,sbz),tR=at(0,.12*H,sbz),wL=at(0,-.12*H,.53*H),wR=at(0,.12*H,.53*H);
  if(!e.seated)limb(at(0,0,.5*H),at(0,0,.38*H),1.05,shorts);cx.beginPath();[wL,wR,tR,tL].forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.closePath();cx.fillStyle=shorts;cx.fill();
  // jersey torso
  const jL=at(0,-.12*H,.52*H),jR=at(0,.12*H,.52*H);if(!e.ref)limb(at(0,0,.56*H),at(0,0,.76*H),1.05,jer);
  cx.beginPath();[shL,shR,jR,jL].forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.closePath();cx.fillStyle=jer;cx.fill();
  if(e.ref){const lr=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});const RT=[at(0,-.17*H,.8*H),at(0,.17*H,.8*H),at(0,.145*H,.49*H),at(0,-.145*H,.49*H)];
    cx.beginPath();RT.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.closePath();cx.fillStyle='#f1f5f9';cx.fill();cx.save();cx.clip();
    const W=Math.hypot(RT[1].x-RT[0].x,RT[1].y-RT[0].y),N=7;cx.strokeStyle='#111';cx.lineCap='butt';cx.lineWidth=Math.max(.8,W/N*.5);
    for(let i=0;i<N;i++){const t=(i+.5)/N,a=lr(RT[0],RT[1],t),b=lr(RT[3],RT[2],t);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}cx.restore();
    const c1=lr(RT[0],RT[1],.36),c2=lr(RT[0],RT[1],.64),cn=at(0,0,.73*H);cx.fillStyle='#111';cx.beginPath();cx.moveTo(c1.x,c1.y);cx.lineTo(cn.x,cn.y);cx.lineTo(c2.x,c2.y);cx.closePath();cx.fill()}
  const back=!e.ref&&!e.coach&&!e.deco&&at(-.15*H,0,.66*H).d<at(.15*H,0,.66*H).d;if(back){const nb=at(0,0,.75*H);cx.fillStyle=trim;const bfs=Math.round(Math.max(6,.075*H*k));if(!LITE||bfs>=8){cx.font=FNT(bfs);cx.textAlign='center';cx.textBaseline='middle';cx.fillText(lastName(e.pl).toUpperCase(),nb.x,nb.y)}}
  const ch=at(0,0,back?.64*H:.66*H);cx.fillStyle=trim;const nfs=Math.round(Math.max(8,.17*H*k));if(!e.ref&&!e.coach&&(!LITE||nfs>=9)){cx.font=FNT(nfs);cx.textAlign='center';cx.textBaseline='middle';cx.fillText(e.pl.num,ch.x,ch.y)}
  if(seatedLegs.length){leg.now=true;seatedLegs.sort((a,b)=>b[0].d-a[0].d).forEach(a=>leg(...a));leg.now=false}
  limb(neck,neck,.2,skin);
  const hr=Math.max(3.5,.44*k);if(LK&&LK.hr==='afro')drawHair(head.x,head.y,hr,LK);cx.fillStyle=skin;cx.beginPath();cx.arc(head.x,head.y,hr,0,7);cx.fill();if(LK){if(LK.hr!=='afro')drawHair(head.x,head.y,hr,LK);if(LK.bd){cx.fillStyle=LK.hc;cx.beginPath();cx.arc(head.x,head.y+hr*.1,hr*.95,Math.PI*.15,Math.PI*.85);cx.fill()}}else{cx.fillStyle='#1c1410';cx.beginPath();cx.arc(head.x,head.y-hr*.15,hr*1.02,Math.PI*1.05,Math.PI*1.95);cx.fill()}
  if(band){const bh=Math.max(1.6,hr*.34),by=head.y-hr*.22;cx.save();cx.beginPath();cx.arc(head.x,head.y,hr*1.04,0,7);cx.clip();cx.fillStyle=LK&&LK.band?(LK.band==='team'?trim:LK.band==='white'?'#f4f4f5':'#18181b'):gh%2?trim:'#f4f4f5';cx.fillRect(head.x-hr*1.1,by,hr*2.2,bh);cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(head.x-hr*1.1,by+bh*.7,hr*2.2,bh*.3);cx.restore()}
  if(leftFar)arm(shR,eR,hR,sleeveSide==='R');else arm(shL,eL,hL,sleeveSide==='L');
  if(e.gesture){const cw=Math.max(5,.9*k),chh=Math.max(7,1.2*k);cx.fillStyle='#f8fafc';cx.strokeStyle='#64748b';cx.lineWidth=1;cx.fillRect(hL.x-cw/2,hL.y-chh*.8,cw,chh);cx.strokeRect(hL.x-cw/2,hL.y-chh*.8,cw,chh);cx.strokeStyle='#ef4444';cx.beginPath();cx.moveTo(hL.x-cw*.3,hL.y-chh*.5);cx.lineTo(hL.x+cw*.25,hL.y-chh*.1);cx.moveTo(hL.x+cw*.2,hL.y-chh*.55);cx.lineTo(hL.x-cw*.2,hL.y);cx.stroke()}
  if(!e.ref&&!e.deco&&isCold(e.pl)){{const mx=(footL.x+footR.x)/2,my=(footL.y+footR.y)/2;cx.fillStyle='rgba(56,189,248,.28)';cx.beginPath();cx.ellipse(mx,my,hr*2.6,hr*.9,0,0,7);cx.fill()}cx.strokeStyle='#38bdf8';cx.shadowColor='#e0f2fe';cx.shadowBlur=LITE?0:hr*.6;cx.lineWidth=Math.max(1.4,hr*.18);for(let i=0;i<10;i++){const q=(g.time*.5+i/10)%1,ox=Math.sin(i*2.7+g.time*1.3)*hr*2.2,px=(footL.x+footR.x)/2+ox,py=footL.y-hr*6.5+q*hr*6.5,k=hr*.42*(1-.4*q);cx.globalAlpha=.9*(1-q*.6);for(let j=0;j<3;j++){const b2=j*Math.PI/3;cx.beginPath();cx.moveTo(px-Math.cos(b2)*k,py-Math.sin(b2)*k);cx.lineTo(px+Math.cos(b2)*k,py+Math.sin(b2)*k);cx.stroke()}}cx.globalAlpha=1;cx.shadowBlur=0}
  if(!e.ref&&!e.deco&&(g.streak[e.pl.id]||0)>=3){for(const ft of[footL,footR])for(let i=0;i<9;i++){const q=(g.time*2.2+i/9+(ft===footL?.5:0))%1,ox=Math.sin(i*2.3+g.time*4)*hr*.8,px=ft.x+ox,py=ft.y+hr*.3-q*hr*5.5,rr=hr*(1-.7*q);cx.fillStyle=q<.35?'rgba(255,220,90,.85)':q<.7?'rgba(255,130,40,.75)':'rgba(220,60,20,.5)';cx.beginPath();cx.moveTo(px,py-rr*1.8);cx.quadraticCurveTo(px+rr,py,px,py+rr);cx.quadraticCurveTo(px-rr,py,px,py-rr*1.8);cx.fill()}}
  cx.lineCap='butt'}
function drawBall(x,y,r,rot){
  cx.fillStyle='#e8742a';cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();
  cx.save();cx.beginPath();cx.arc(x,y,r,0,7);cx.clip();
  cx.fillStyle='#c25a18';cx.fillRect(x-r,y-r,2*r,2*r);cx.fillStyle='#e8742a';cx.beginPath();cx.arc(x-r*.14,y-r*.16,r*.95,0,7);cx.fill();
  if(r>=2.5){cx.translate(x,y);cx.rotate(rot);cx.strokeStyle='#2a1307';cx.lineWidth=Math.max(.9,r*.12);cx.lineCap='round';cx.beginPath();cx.moveTo(-r,0);cx.lineTo(r,0);cx.moveTo(0,-r);cx.lineTo(0,r);cx.stroke();
    cx.beginPath();cx.ellipse(-r*1.1,0,r*.62,r*1.05,0,-Math.PI/2,Math.PI/2);cx.stroke();cx.beginPath();cx.ellipse(r*1.1,0,r*.62,r*1.05,0,Math.PI/2,Math.PI*1.5);cx.stroke()}
  cx.restore();
  if(r>=2.5){cx.fillStyle='#f6a066';cx.beginPath();cx.ellipse(x-r*.4,y-r*.42,r*.24,r*.13,-.6,0,7);cx.fill()}
  cx.strokeStyle='#2a1307';cx.lineWidth=Math.max(1,r*.1);cx.beginPath();cx.arc(x,y,r,0,7);cx.stroke()}
function fmtClock(c){c=Math.max(0,c);if(c<60)return c.toFixed(1);const m=Math.floor(c/60),s=Math.floor(c%60);return m+':'+String(s).padStart(2,'0')}
function sbHTML(id){return `<div class="sbt" data-t="0"><i></i><div><div class="ab"></div><div class="nm"></div></div><span class="pts"></span></div><div class="sbm"><div><small>Period</small><span class="q osw"></span></div><div><small>Clock</small><span class="clk osw"></span></div><div class="scd"><small>Shot</small><span class="sc osw"></span></div></div><div class="sbt r" data-t="1"><i></i><div><div class="ab"></div><div class="nm"></div></div><span class="pts"></span></div>`}
$('#sb').innerHTML=sbHTML();$('#simSb').innerHTML=sbHTML();
function updPStat(){const g=G;{const sb=$('#subBar'),c0=$('#pstat0');if(sb&&c0)sb.style.top=c0.hidden?'10px':'84px'}for(const t of [0,1]){const el=$('#pstat'+t);if(!el)continue;const on=g&&!g.demo&&g.ctrl&&g.ctrl[t]!=='cpu'&&g.P[g.cur[t]];if(!on){if(!el.hidden)el.hidden=true;continue}
  const e=g.P[g.cur[t]],p=e.pl,b=g.box[p.id]||{},tm=g.teams[t],key=p.id+'|'+(b.pts||0)+'|'+(b.reb||0)+'|'+(b.ast||0);el.hidden=false;if(el.dataset.k===key)continue;el.dataset.k=key;el.style.borderTopColor=tm.c1;
  el.innerHTML=`<div class="pn">#${esc(String(p.num??''))} ${esc(p.name)} <small>${esc(tm.ab)}</small></div><div class="pv"><span>${b.pts||0}<em>PTS</em></span><span>${b.reb||0}<em>REB</em></span><span>${b.ast||0}<em>AST</em></span></div>`}}
function setSb(root,teams,score,q,clock,sc,poss,tf,to){
  root.querySelectorAll('.sbt').forEach(el=>{const t=+el.dataset.t,tm=teams[t];el.querySelector('i').style.background=tm.c1;const ab=el.querySelector('.ab');if(ab.textContent!==tm.ab)ab.textContent=tm.ab;
    const PKS=G&&G.park&&root.id==='sb',nm=el.querySelector('.nm'),n=PKS?tm.name+' · first to 21':tname(tm)+(tf?` · ${tf[t]} foul${tf[t]===1?'':'s'}${tf[t]>=5?' · bonus':''}`:'')+(to?` · ${to[t]} TO`:'');if(nm.textContent!==n)nm.textContent=n;const p=el.querySelector('.pts'),s=String(score[t]);if(p.textContent!==s){const pop=p.textContent!=='';p.textContent=s;if(pop){p.classList.remove('pop');void p.offsetWidth;p.classList.add('pop')}}el.classList.toggle('has',poss===t)});
  const qq=G&&G.park&&root.id==='sb'?'3v3':q>4?'OT'+(q>5?q-4:''):'Q'+q;root.querySelector('.q').textContent=qq;root.querySelector('.clk').textContent=fmtClock(clock);
  const scd=root.querySelector('.scd');if(G&&G.park&&root.id==='sb')sc=null;scd.hidden=sc==null;if(sc!=null){const el=root.querySelector('.sc');if(sc==='off'){el.textContent='–';el.style.color='#555b68'}else{el.textContent=Math.ceil(Math.max(0,sc));el.style.color=sc<=5?'#ff4d4d':''}}}
let last=performance.now();
function loop(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(G&&G.slow>0){G.slow-=dt;dt*=.35}SND.amb(!!(G&&!G.demo&&view==='game'&&G.state!=='pause'&&G.state!=='final'));
  if(G&&(view==='game'||((view==='home'||view==='menu')&&G.demo))){try{if(G.remote)netApply(dt);else update(dt);lqTick(dt);LF=!LF;if(G&&(!LITE||!LSKIP||LF)){if(view==='menu')draw3D();else draw();if(G&&G.online&&G.host)netSnap();if(!G.demo&&!G.remote){updPStat()}if(!G.demo)setSb($('#sb'),G.teams,G.score,G.q,G.clock,G.sc>=G.clock?'off':G.sc,G.ball.state==='loose'?null:G.poss,G.tf,G.to);if(G&&G.target){const c=$('#sb .clk');if(c)c.textContent='To '+G.target}}}catch(err){console.error(err)}}
  try{feelFrame()}catch(err){console.error(err)}
  requestAnimationFrame(loop)}
function startDemo(){const ids=L.teams.map(t=>t.id).sort(()=>Math.random()-.5);G=newGame({home:team(ids[0]),away:team(ids[1]),ctrl:['cpu','cpu'],qlen:150,demo:true});setupPossession(G.tip);const box=view==='menu'?$('#menuCourt'):$('#homeCourt');if(cv.parentElement!==box)box.appendChild(cv);resize();G.demoT=view==='menu'?22+Math.random()*6:10+Math.random()*5;if(view==='menu'){const c=$('#mCut');c.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.remove('on')))}}
function startGame(o){G=newGame(o);G.intro=3.4;setTimeout(()=>{if(G&&!G.demo&&G.park){say(`Welcome to the blacktop! ${G.teams[0].name} and ${G.teams[1].name}, first to 21, win by two. Ones and twos.`,true);return}if(G&&!G.demo)say(`Welcome to ${G.teams[0].city}! The ${G.teams[1].name} visit the ${G.teams[0].name} tonight. I'm ${ANN[0].name}, alongside ${ANN[1].name}.`,true)},400);setTimeout(()=>{if(G&&!G.demo)color(pick([`Keep an eye on ${lastName(starOf(0).pl)}. When he gets going, he's tough to stop.`,`It all starts on defense for the ${G.teams[1].name} tonight.`]))},6500);SND.init();show('game',true);$('#gameCourt').insertBefore(cv,$('#ov'));resize();hideOv();tipOff();
  const hs=o.ctrl.filter(c=>c!=='cpu');const k=(a)=>a.map(x=>`<kbd>${x}</kbd>`).join('');
  $('#legend').innerHTML=hs.length>1&&!o.online?`<span><b style="color:var(--p1)">P1</b> ${k(['W','A','S','D'])} move ${k(['Space'])} shoot ${k(['Q'])} pass ${k(['E'])} cross/steal ${k(['F'])} block ${k(['R'])} foul ${k(['T'])} timeout ${k(['L-Shift'])} turbo</span><span><b style="color:var(--p2)">P2</b> ${k(['I','J','K','L'])} move ${k(['O'])} shoot ${k(['U'])} pass ${k(['P'])} cross/steal ${k(['Y'])} block ${k(['B'])} foul ${k(['M'])} timeout ${k([';'])} turbo</span><span>${k(['V'])} 2D/3D · ${k(['C'])} camera · ${k(['Esc'])} pause</span>`
   :hs.length?`<span><b style="color:var(--p1)">P1</b> ${k(['WASD'])}/arrows move · ${k(['Space'])} hold to shoot, release in the green · ${k(['Q'])} pass or switch · ${k(['T'])} timeout · ${k(['Shift'])} turbo · ${k(['V'])} 2D/3D · ${k(['C'])} camera · ${k(['Esc'])} pause</span><span><b>With the ball</b> ${k(['E'])} crossover · ${k(['Z'])} behind the back · ${k(['X'])} spin · ${k(['G'])} step-back · ${k(['F'])} post up (then ${k(['Space'])} hook/fadeaway, ${k(['X'])} drop step, ${k(['F'])} leave) · ${k(['1'])}–${k(['4'])} call a play</span><span><b>On defense</b> ${k(['E'])} steal · ${k(['G'])} hands up (contest) · ${k(['F'])} jump to block · ${k(['R'])} foul on purpose</span><span>Gamepads work too (Y blocks).</span>`:`<span>Watching CPU vs CPU. ${k(['Esc'])} to pause or quit.</span>`}


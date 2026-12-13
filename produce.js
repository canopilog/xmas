/* Canopi Xmas card: fresh produce on the table, either side of the card.
   Called by app.js once the scene and table exist: window.__CP(ctx). */
(function(){
"use strict";
window.__CP=function(K){
try{build(K)}catch(e){console.warn("produce",e)}
};
function build(K){
const {scene,Mesh,Group,Sphere,Lathe,Cyl,Std,Phys,Canvas,V2,V3,Color,SRGB,phone,reduced}=K;
const TAU=Math.PI*2;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const R=(a,b)=>a+(b-a)*rnd();
const SEG=phone?36:56;

/* ---------- canvas texture helpers ---------- */
function cv(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");draw(g,w,h);return c}
function tex(c,srgb=true){const t=new Canvas(c);if(srgb)t.colorSpace=SRGB;t.anisotropy=4;t.needsUpdate=true;return t}
function speck(g,w,h,n,col,r0,r1){for(let i=0;i<n;i++){g.fillStyle=typeof col=="function"?col():col;g.beginPath();g.arc(rnd()*w,rnd()*h,R(r0,r1),0,TAU);g.fill()}}
function grad(g,w,h,stops){const l=g.createLinearGradient(0,0,0,h);stops.forEach(([p,c])=>l.addColorStop(p,c));g.fillStyle=l;g.fillRect(0,0,w,h)}

function mat(o){const M=o.phys?Phys:Std;const m=new M(Object.assign({roughness:.5,metalness:0},o.p));return m}
function mesh(geo,m){const x=new Mesh(geo,m);x.castShadow=true;x.receiveShadow=true;return x}

/* ---------- shapes ---------- */
function lathe(fn,n=40,seg=SEG){const pts=[];for(let i=0;i<=n;i++){const t=i/n;const p=fn(t);pts.push(new V2(Math.max(p[0],0.0005),p[1]))}return new Lathe(pts,seg)}
function appleGeo(r){return lathe(t=>{const th=t*Math.PI;let x=r*Math.sin(th)*(1+.1*(-Math.cos(th)))*(1+.05*Math.sin(3*th));let y=-r*Math.cos(th)*.9;y-=.28*r*Math.exp(-Math.pow((Math.PI-th)/.32,2));y+=.16*r*Math.exp(-Math.pow(th/.3,2));return[x,y]})}
function roundGeo(r,squash){return lathe(t=>{const th=t*Math.PI;let y=-r*Math.cos(th)*squash;y-=.05*r*Math.exp(-Math.pow((Math.PI-th)/.25,2));return[r*Math.sin(th),y]})}
function strawGeo(L,Rr){return lathe(t=>{const s=Math.pow(t,2.1);const r=Rr*Math.pow(Math.max(Math.sin(Math.PI*Math.min(s,.999)),0),.62);return[r,t*L]},36,40)}
function deform(geo,f){const p=geo.attributes.position,v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}

/* ---------- textures ---------- */
const T={};
T.appleRed=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#f2d36b"],[.18,"#c8322a"],[.55,"#b51f22"],[.9,"#8e1519"],[1,"#d9b45a"]]);
 for(let i=0;i<260;i++){const x=rnd()*w;g.strokeStyle=`rgba(${rnd()<.5?"110,10,16":"238,120,60"},${R(.08,.28)})`;g.lineWidth=R(1,5);g.beginPath();g.moveTo(x,R(0,h*.3));g.bezierCurveTo(x+R(-8,8),h*.4,x+R(-10,10),h*.6,x+R(-6,6),R(h*.7,h));g.stroke()}
 g.globalAlpha=.25;g.fillStyle="#f0c050";g.beginPath();g.ellipse(w*.72,h*.55,w*.12,h*.3,0,0,TAU);g.fill();g.globalAlpha=1;
 speck(g,w,h,500,"rgba(255,225,170,.55)",.6,1.4)}));
T.appleGreen=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#c9d45a"],[.2,"#8fc23c"],[.6,"#7ab32f"],[.9,"#5f9524"],[1,"#c9c060"]]);
 g.globalAlpha=.35;g.fillStyle="#e8c050";g.beginPath();g.ellipse(w*.3,h*.45,w*.1,h*.28,0,0,TAU);g.fill();g.globalAlpha=1;
 speck(g,w,h,600,"rgba(240,250,200,.6)",.6,1.3)}));
T.orange=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#f39a1c"],[.5,"#f5861a"],[1,"#ea7614"]]);speck(g,w,h,5000,()=>`rgba(${rnd()<.5?"200,90,10":"255,190,80"},.35)`,.5,1.6)}));
T.orangeB=tex(cv(512,256,(g,w,h)=>{g.fillStyle="#808080";g.fillRect(0,0,w,h);speck(g,w,h,7000,()=>rnd()<.5?"#5a5a5a":"#9a9a9a",.6,1.8)}),false);
T.peach=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#e8a640"],[.5,"#f3b24a"],[1,"#e9a23c"]]);
 for(let k=0;k<3;k++){const cx=R(.15,.6)*w,rg=g.createRadialGradient(cx,h*.45,5,cx,h*.45,w*.28);rg.addColorStop(0,"rgba(205,45,40,.85)");rg.addColorStop(1,"rgba(205,45,40,0)");g.fillStyle=rg;g.fillRect(0,0,w,h)}
 speck(g,w,h,900,"rgba(255,220,140,.3)",.5,1.2)}));
T.plum=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#3b1530"],[.5,"#4a1a3d"],[1,"#2c0f25"]]);speck(g,w,h,1500,"rgba(170,140,190,.18)",1,4)}));
T.cherry=tex(cv(256,128,(g,w,h)=>{grad(g,w,h,[[0,"#3a0509"],[.4,"#7d0d18"],[1,"#4a060c"]])}));
T.straw=tex(cv(512,512,(g,w,h)=>{grad(g,w,h,[[0,"#c41820"],[.7,"#d8232a"],[.93,"#e8604a"],[1,"#f0e0a0"]]);
 for(let r=0;r<26;r++)for(let c=0;c<22;c++){const x=(c+(r%2)*.5)/22*w,y=(r+.5)/26*h*.92;g.fillStyle="rgba(120,0,10,.55)";g.beginPath();g.ellipse(x,y,5,6,0,0,TAU);g.fill();g.fillStyle="#f2d25a";g.beginPath();g.ellipse(x,y,2,3,0,0,TAU);g.fill()}}));
T.strawB=tex(cv(512,512,(g,w,h)=>{g.fillStyle="#9a9a9a";g.fillRect(0,0,w,h);for(let r=0;r<26;r++)for(let c=0;c<22;c++){const x=(c+(r%2)*.5)/22*w,y=(r+.5)/26*h*.92;g.fillStyle="#555";g.beginPath();g.ellipse(x,y,5,6,0,0,TAU);g.fill();g.fillStyle="#c0c0c0";g.beginPath();g.ellipse(x,y,2,3,0,0,TAU);g.fill()}}),false);
T.sweet=tex(cv(512,256,(g,w,h)=>{grad(g,w,h,[[0,"#7a3324"],[.5,"#94442c"],[1,"#6c2c20"]]);
 for(let i=0;i<120;i++){g.strokeStyle=`rgba(${rnd()<.5?"60,20,15":"190,110,80"},${R(.15,.4)})`;g.lineWidth=R(.6,2);const y=rnd()*h;g.beginPath();g.moveTo(rnd()*w,y);g.lineTo(rnd()*w,y+R(-6,6));g.stroke()}
 speck(g,w,h,300,"rgba(40,14,10,.5)",.8,2.4)}));
function voronoiNet(w,h,n){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");const img=g.createImageData(w,h);const P=[];for(let i=0;i<n;i++)P.push([rnd()*w,rnd()*h]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d1=1e9,d2=1e9;for(const p of P){let dx=Math.abs(x-p[0]);dx=Math.min(dx,w-dx);const dy=y-p[1];const d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}const e=Math.sqrt(d2)-Math.sqrt(d1);const v=Math.max(0,1-e/1.1)*.85;const i=(y*w+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=v*255;img.data[i+3]=255}
 g.putImageData(img,0,0);return c}
const net=voronoiNet(phone?320:512,phone?160:256,phone?420:700);
T.melon=tex(cv(net.width,net.height,(g,w,h)=>{grad(g,w,h,[[0,"#d2c25a"],[.5,"#b9bd5a"],[1,"#9fae4a"]]);speck(g,w,h,260,"rgba(110,140,50,.35)",4,14);g.globalCompositeOperation="screen";g.globalAlpha=.6;g.drawImage(net,0,0);g.globalCompositeOperation="source-over";g.globalAlpha=1}));
T.melonB=tex(net,false);
T.wm=tex(cv(512,256,(g,w,h)=>{g.fillStyle="#8fbf5a";g.fillRect(0,0,w,h);speck(g,w,h,400,"rgba(200,230,140,.25)",2,6);
 const N=11;for(let k=0;k<N;k++){const cx=(k+.5)/N*w;g.fillStyle="#1f4d1c";g.beginPath();g.moveTo(cx,0);for(let y=0;y<=h;y+=4){const amp=Math.sin(y/h*Math.PI);g.lineTo(cx-w/N*.28*amp-Math.sin(y*.35+k)*4*amp-R(0,3)*amp,y)}for(let y=h;y>=0;y-=4){const amp=Math.sin(y/h*Math.PI);g.lineTo(cx+w/N*.28*amp+Math.sin(y*.31+k*2)*4*amp+R(0,3)*amp,y)}g.fill()}
 g.globalAlpha=.55;g.fillStyle="#e7d27a";g.beginPath();g.ellipse(w*.75,h*.5,w*.07,h*.16,0,0,TAU);g.fill();g.globalAlpha=1}));
T.flesh=tex(cv(256,256,(g,w,h)=>{const rg=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);rg.addColorStop(0,"#ff4458");rg.addColorStop(.72,"#f0384b");rg.addColorStop(.8,"#ff8a8a");rg.addColorStop(.86,"#f2f0cc");rg.addColorStop(.93,"#9cc860");rg.addColorStop(.97,"#2d6a26");rg.addColorStop(1,"#1d4a1a");g.fillStyle=rg;g.fillRect(0,0,w,h);
 speck(g,w,h,600,"rgba(255,190,200,.25)",.6,1.6);
 for(let i=0;i<34;i++){const a=rnd()*TAU,rr=R(.25,.6)*w/2;const x=w/2+Math.cos(a)*rr,y=h/2+Math.sin(a)*rr;g.save();g.translate(x,y);g.rotate(a);g.fillStyle="#1a1410";g.beginPath();g.ellipse(0,0,4.2,2.4,0,0,TAU);g.fill();g.fillStyle="rgba(255,255,255,.35)";g.beginPath();g.ellipse(-1,-.8,1.4,.7,0,0,TAU);g.fill();g.restore()}}));
T.fleshFlat=tex(cv(256,64,(g,w,h)=>{g.fillStyle="#f0384b";g.fillRect(0,0,w,h);speck(g,w,h,300,"rgba(255,190,200,.3)",.6,1.6);for(let i=0;i<10;i++){g.fillStyle="#1a1410";g.beginPath();g.ellipse(rnd()*w,R(.2,.8)*h,3,2,0,0,TAU);g.fill()}}));

/* ---------- materials ---------- */
const M={
 appleR:mat({phys:1,p:{map:T.appleRed,roughness:.38,clearcoat:.55,clearcoatRoughness:.25}}),
 appleG:mat({phys:1,p:{map:T.appleGreen,roughness:.4,clearcoat:.45,clearcoatRoughness:.3}}),
 orange:mat({p:{map:T.orange,bumpMap:T.orangeB,bumpScale:2.2,roughness:.55}}),
 peach:mat({phys:1,p:{map:T.peach,roughness:.75,sheen:1,sheenRoughness:.5,sheenColor:new Color(0xffd8b0)}}),
 plum:mat({phys:1,p:{map:T.plum,roughness:.45,sheen:.8,sheenRoughness:.6,sheenColor:new Color(0x9a8ab8),clearcoat:.2}}),
 cherry:mat({phys:1,p:{map:T.cherry,roughness:.18,clearcoat:1,clearcoatRoughness:.08}}),
 straw:mat({phys:1,p:{map:T.straw,bumpMap:T.strawB,bumpScale:2.5,roughness:.35,clearcoat:.6,clearcoatRoughness:.2}}),
 leaf:mat({p:{color:0x3f7d2a,roughness:.6,side:2}}),
 stem:mat({p:{color:0x5a3d1e,roughness:.9}}),
 stemG:mat({p:{color:0x6e8a3a,roughness:.8}}),
 grapeG:mat({phys:1,p:{color:0xb9d26a,roughness:.25,transmission:0,clearcoat:.8,clearcoatRoughness:.15,sheen:.4,sheenColor:new Color(0xe8f0d0)}}),
 grapeR:mat({phys:1,p:{color:0x6a1838,roughness:.35,clearcoat:.6,clearcoatRoughness:.2,sheen:.7,sheenRoughness:.5,sheenColor:new Color(0x9c88b0)}}),
 sweet:mat({p:{map:T.sweet,roughness:.9}}),
 melon:mat({p:{map:T.melon,bumpMap:T.melonB,bumpScale:2.5,roughness:.8}}),
 wm:mat({phys:1,p:{map:T.wm,roughness:.32,clearcoat:.5,clearcoatRoughness:.3}}),
 flesh:mat({phys:1,p:{map:T.flesh,roughness:.45,clearcoat:.6,clearcoatRoughness:.15}}),
 fleshFlat:mat({p:{map:T.fleshFlat,roughness:.5}}),
};

const root=new Group();scene.add(root);
const items=[];
/* place(obj, x, z, rotY, restY): drop-in + gentle idle rock */
function place(o,x,z,ry,ry0){o.position.set(x,ry0,z);o.rotation.y=ry;const it={o,x,z,y0:ry0,delay:items.length*.12+R(0,.15),ph:rnd()*TAU,amp:R(.012,.03),rx:o.rotation.x,rz:o.rotation.z};items.push(it);root.add(o);return o}

function stemOn(par,y,len,bend,matS){const g=new Cyl(.03,.045,len,6,4);g.translate(0,len/2,0);deform(g,v=>{v.x+=bend*Math.pow(v.y/len,2)});const s=mesh(g,matS||M.stem);s.position.y=y;par.add(s);return s}
function leafMesh(L,Wd){const g=new Sphere(1,16,8);g.scale(L,.04,Wd);g.translate(L,0,0);deform(g,v=>{v.y+=.15*Math.pow(v.x/(2*L),2)*L;});return mesh(g,M.leaf)}

function apple(green,leaf){const r=.78,G=new Group();const a=mesh(appleGeo(r),green?M.appleG:M.appleR);G.add(a);stemOn(G,.9*r-.3*r,.42,.08);if(leaf){const l=leafMesh(.35,.14);l.position.y=.62*r;l.rotation.set(.3,R(0,TAU),-.4);G.add(l)}G.rotation.x=R(-.12,.12);G.rotation.z=R(-.12,.12);return[G,.9*r]}
function orange(){const r=.82,G=new Group();G.add(mesh(roundGeo(r,.94),M.orange));const b=mesh(new Sphere(.07,10,6),M.stemG);b.position.y=r*.92;G.add(b);G.rotation.x=R(-.5,.5);G.rotation.z=R(-.5,.5);return[G,r*.94]}
function peach(){const r=.74,G=new Group();const geo=deform(new Sphere(r,SEG,SEG/2),v=>{const a=Math.atan2(v.z,v.x);const k=Math.exp(-Math.pow(Math.sin((a-.3)/2)*7,2));v.multiplyScalar(1-.07*k*(.5+.5*v.y/r));v.y*=.95});G.add(mesh(geo,M.peach));stemOn(G,r*.9,.12,.02);G.rotation.z=R(-.25,.25);return[G,r*.95]}
function plum(){const r=.58,G=new Group();const geo=new Sphere(r,40,24);geo.scale(1,1.12,.95);G.add(mesh(geo,M.plum));stemOn(G,r*1.08,.14,.03);G.rotation.z=1.25;G.rotation.y=R(0,TAU);return[G,r*.95]}
function cherries(){const G=new Group();const r=.3;const top=new V3(0,1.25,0);for(const s of[-1,1]){const c=new Group();const b=mesh(new Sphere(r,28,16),M.cherry);b.scale.set(1,.92,1);c.add(b);c.position.set(s*.34,r*.92,s*.05);G.add(c);
 const len=1.4;const g=new Cyl(.018,.026,len,5,8);g.translate(0,len/2,0);deform(g,v=>{const t=v.y/len;v.x+=-s*.34*t+ .18*Math.sin(t*Math.PI)*-s;v.z+=.08*Math.sin(t*Math.PI)});const st=mesh(g,M.stemG);st.position.set(s*.34,r*1.7,s*.05);st.rotation.x=-1.15;G.add(st)}
 return[G,0]}
function strawberry(){const L=.72,Rr=.36,G=new Group();const b=mesh(strawGeo(L,Rr),M.straw);G.add(b);
 for(let k=0;k<7;k++){const l=leafMesh(.2,.07);l.position.y=L*.98;l.rotation.set(0,k/7*TAU+R(-.2,.2),-.35);G.add(l)}
 stemOn(G,L*.98,.14,.03,M.stemG);
 const W=new Group();G.rotation.z=Math.PI/2+R(-.15,.1);G.position.x=-L*.5;W.add(G);W.rotation.y=R(0,TAU);return[W,Rr*.92]}
function grapes(red,n){const G=new Group();const m=red?M.grapeR:M.grapeG;const r=.22;const pts=[];
 for(let i=0;i<n;i++){const t=i/n;const along=t*2.1;const rad=(1-t)*.5+.12;let p;for(let tries=0;tries<30;tries++){const a=rnd()*TAU;p=new V3(along,Math.abs(Math.sin(a))*rad*.9,Math.cos(a)*rad);if(pts.every(q=>q.distanceTo(p)>r*1.75))break}pts.push(p)}
 for(const p of pts){const b=mesh(new Sphere(r,22,14),m);b.scale.set(1,1,1.15);b.position.copy(p);b.position.y+=r*.95;b.rotation.y=R(0,TAU);G.add(b)}
 const len=.9;const g=new Cyl(.03,.05,len,6,6);g.translate(0,len/2,0);deform(g,v=>{v.x+=.15*Math.pow(v.y/len,2)});const s=mesh(g,M.stem);s.rotation.z=Math.PI/2+.25;s.position.set(-.05,.62,0);G.add(s);
 return[G,0]}
function sweetPotato(L){const G=new Group();const geo=lathe(t=>{const r=.46*Math.pow(Math.sin(Math.PI*t),.75)*(1+.12*Math.sin(t*9));return[r,t*L-L/2]},48,36);
 deform(geo,v=>{const n=Math.sin(v.y*3.1+v.x*2)*.04+Math.sin(v.z*5+v.y*1.7)*.03;v.x*=1+n;v.z*=1+n;v.x+=.12*Math.pow(v.y/(L/2),2)});
 const m=mesh(geo,M.sweet);m.rotation.z=Math.PI/2;G.add(m);return[G,.42]}
function melon(){const r=1.45,G=new Group();const geo=new Sphere(r,SEG+8,SEG/2+4);geo.scale(1.04,.96,1);G.add(mesh(geo,M.melon));const s=stemOn(G,r*.93,.18,.04);G.rotation.x=.12;return[G,r*.95]}
function watermelon(){const r=1.5,G=new Group();const geo=new Sphere(r,SEG+8,SEG/2+4);geo.scale(.92,1.32,.92);const m=mesh(geo,M.wm);m.rotation.z=Math.PI/2;m.rotation.x=.35;G.add(m);return[G,r*.9]}
function wmSlice(){const G=new Group();const Rr=1.55,th=.42;const geo=new Cyl(Rr,Rr,th,SEG,1,false,0,Math.PI);
 const m=mesh(geo,[M.wm,M.flesh,M.flesh]);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;G.add(m);
 /* cylinder axis now along z: half disc standing on its flat edge */
 return[G,0]}

/* ---------- layout: left and right of the card ---------- */
function add(f,x,z,ry){const[o,h]=f;return place(o,x,z,ry,h)}
// left: melons, watermelon, grapes, sweet potatoes
add(watermelon(),-9.0,-2.6,.5);
add(wmSlice(),-7.0,2.4,.35);
add(melon(),-6.9,-4.6,0);
add(grapes(false,24),-7.2,-.1,.9);
add(grapes(true,20),-9.6,1.2,-.4);
add(sweetPotato(2.3),-9.6,3.0,.3);
add(sweetPotato(1.9),-8.3,4.4,-.5);
// right: apples, oranges, stone fruits, strawberries
add(orange(),6.8,-2.9,0);add(orange(),8.3,-3.4,1);add(orange(),7.6,-1.6,2);
add(apple(false,true),9.4,-1.1,.4);add(apple(true,false),10.2,-2.8,1.2);add(apple(false,false),8.6,.4,2.2);
add(peach(),9.7,1.0,.3);add(peach(),9.2,2.6,1.9);
add(plum(),7.4,1.3,.2);add(plum(),8.2,2.2,1.4);
add(cherries(),6.5,.2,.6);
for(let k=0;k<5;k++)add(strawberry(),6.6+R(-.4,1.6),3.2+R(-.6,.9),0);

/* ---------- animation: drop in, settle, then a gentle rock ---------- */
const t0=performance.now();
const anim=mesh(new Sphere(.001,3,2),M.stem);anim.castShadow=false;anim.frustumCulled=false;root.add(anim);
anim.onBeforeRender=()=>{const t=(performance.now()-t0)/1000;
 for(const it of items){const o=it.o;let lt=t-1.2-it.delay;
  if(reduced){o.position.y=it.y0;continue}
  if(lt<0){o.position.y=it.y0+14;o.visible=false;continue}
  o.visible=true;
  const D=.55;let y;
  if(lt<D){const k=lt/D;y=it.y0+14*(1-k*k)}
  else{const b=lt-D;y=it.y0+Math.abs(Math.sin(b*9))*Math.exp(-b*6)*.9}
  o.position.y=y;
  const s=Math.sin(t*.9+it.ph)*it.amp*Math.min(1,Math.max(0,lt-1));
  o.rotation.x=it.rx+s;o.rotation.z=it.rz+s*.6;
 }};
}
})();

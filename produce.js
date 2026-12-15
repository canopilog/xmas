/* Canopi Xmas card: fresh produce on the table, either side of the card.
   Real photo scanned models (Poly Haven, CC0) for the apples, sweet potatoes,
   wicker basket and chopping board; hand built models for the rest.
   app.js calls window.__CP(ctx) once the scene and table exist. */
(function(){
"use strict";
window.__CP=function(K){window.__CPK=K;
 // Build the fruit only once the card itself is ready, so it never slows the first view.
 let n=0;const go=()=>{const b=document.getElementById("b-open");if((b&&b.offsetParent&&!b.disabled)||++n>60){const t=performance.now();try{build(K)}catch(e){console.warn("produce",e)}window.__CPms=Math.round(performance.now()-t)}else setTimeout(go,100)};
 setTimeout(go,300)};
const PHR="https://dl.polyhaven.org/file/ph-assets/Models/";const PH=PHR+"gltf/1k/";
const SC=16; // scene units per metre

function build(K){
const {scene,Mesh,Group,Sphere,Lathe,Cyl,Std,Phys,Canvas,V2,V3,Color,SRGB,phone,reduced,Geo,Attr}=K;
const TAU=Math.PI*2;
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const R=(a,b)=>a+(b-a)*rnd();
const SEG=phone?40:64;
const TR=phone?512:1024;

/* ---------- helpers ---------- */
function cv(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");draw(g,w,h);return c}
function tex(c,srgb=true){const t=new Canvas(c);if(srgb)t.colorSpace=SRGB;t.anisotropy=8;t.needsUpdate=true;return t}
function dots(g,w,h,n,col,r0,r1){for(let i=0;i<n;i++){g.fillStyle=typeof col=="function"?col():col;g.beginPath();g.arc(rnd()*w,rnd()*h,R(r0,r1),0,TAU);g.fill()}}
function vgrad(g,w,h,stops){const l=g.createLinearGradient(0,0,0,h);stops.forEach(([p,c])=>l.addColorStop(p,c));g.fillStyle=l;g.fillRect(0,0,w,h)}
function blot(g,x,y,r,col){const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,col);rg.addColorStop(1,col.replace(/[\d.]+\)$/,"0)"));g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r)}
function mottle(g,w,h,n,cols,r0,r1){for(let i=0;i<n;i++)blot(g,rnd()*w,rnd()*h,R(r0,r1),cols[(rnd()*cols.length)|0])}
function mat(phys,p){return new (phys?Phys:Std)(Object.assign({roughness:.5,metalness:0},p))}
function mesh(geo,m){const x=new Mesh(geo,m);x.castShadow=true;x.receiveShadow=true;return x}
function lathe(fn,n=48,seg=SEG){const pts=[];for(let i=0;i<=n;i++){const p=fn(i/n);pts.push(new V2(Math.max(p[0],0.0005),p[1]))}return new Lathe(pts,seg)}
function deform(geo,f){const p=geo.attributes.position,v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v,i);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}
const noise3=(x,y,z,s)=>Math.sin(x*s+1.3)*Math.sin(y*s*1.31+2.1)*Math.sin(z*s*.87+.7);
function lumpy(geo,amt,sc){return deform(geo,v=>{const k=1+amt*(noise3(v.x,v.y,v.z,sc)+.5*noise3(v.x,v.y,v.z,sc*2.3));v.multiplyScalar(k)})}

/* ---------- tiny glTF loader for the Poly Haven scans ---------- */
const imgCache={};
function loadImg(url){return imgCache[url]||(imgCache[url]=new Promise((ok,no)=>{const im=new Image();im.crossOrigin="anonymous";im.onload=()=>ok(im);im.onerror=no;im.src=url}))}
async function gltf(id,opts={}){
 const base=PH+id+"/";const G=await (await fetch(base+id+"_1k.gltf")).json();
 const bins=await Promise.all(G.buffers.map(b=>fetch(base+b.uri).then(r=>r.arrayBuffer())));
 const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
 const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function acc(i){const a=G.accessors[i],bv=G.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type];const off=(bv.byteOffset||0)+(a.byteOffset||0);const stride=bv.byteStride||0;const es=T.BYTES_PER_ELEMENT;
  if(stride&&stride!==n*es){const out=new T(a.count*n),dv=new DataView(bins[bv.buffer]);for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const o=off+k*stride+c*es;out[k*n+c]=T===Float32Array?dv.getFloat32(o,true):es===4?dv.getUint32(o,true):es===2?dv.getUint16(o,true):dv.getUint8(o)}return new Attr(out,n)}
  return new Attr(new T(bins[bv.buffer].slice(off,off+a.count*n*es)),n)}
 async function tx(ti,srgb){if(ti==null)return null;const im=await loadImg(PHR+"jpg/1k/"+id+"/"+G.images[G.textures[ti.index].source].uri.split("/").pop());const t=new Canvas(im);t.flipY=false;if(srgb)t.colorSpace=SRGB;t.anisotropy=8;t.needsUpdate=true;return t}
 const mats=await Promise.all(G.materials.map(async m=>{const pb=m.pbrMetallicRoughness||{};
  const [map,mr,nor,ao]=await Promise.all([tx(pb.baseColorTexture,1),tx(pb.metallicRoughnessTexture,0),tx(m.normalTexture,0),tx(m.occlusionTexture,0)]);
  const p={map,roughnessMap:mr,normalMap:nor,roughness:pb.roughnessFactor??1,metalness:0};if(ao)p.aoMap=ao;if(opts.mat)Object.assign(p,opts.mat);
  return new (opts.phys?Phys:Std)(p)}));
 const geos=G.meshes.map(me=>me.primitives.map(pr=>{const g=new Geo();g.setAttribute("position",acc(pr.attributes.POSITION));if(pr.attributes.NORMAL!=null)g.setAttribute("normal",acc(pr.attributes.NORMAL));if(pr.attributes.TEXCOORD_0!=null)g.setAttribute("uv",acc(pr.attributes.TEXCOORD_0));if(pr.indices!=null)g.setIndex(acc(pr.indices));if(pr.attributes.NORMAL==null)g.computeVertexNormals();return[g,mats[pr.material||0]]}));
 const root=new Group();
 function node(i,par){const nd=G.nodes[i],o=new Group();if(nd.translation)o.position.set(...nd.translation);if(nd.rotation)o.quaternion.set(...nd.rotation);if(nd.scale)o.scale.set(...nd.scale);
  if(nd.mesh!=null)for(const[g,m]of geos[nd.mesh])o.add(mesh(g,m));(nd.children||[]).forEach(c=>node(c,o));par.add(o)}
 (G.scenes[G.scene||0].nodes).forEach(i=>node(i,root));
 return root}
function clone(o){const c=o.clone(true);c.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});return c}

/* ---------- textures for the hand built fruit ---------- */
const T={};
T.orange=tex(cv(TR,TR/2,(g,w,h)=>{vgrad(g,w,h,[[0,"#f0a12a"],[.08,"#f39223"],[.5,"#f7891c"],[.92,"#ee7f17"],[1,"#d9a43a"]]);
 mottle(g,w,h,60,["rgba(255,170,60,.35)","rgba(225,105,10,.3)","rgba(250,140,30,.3)"],w*.03,w*.09);
 dots(g,w,h,w*14,()=>`rgba(${rnd()<.5?"190,85,8":"255,200,110"},${R(.15,.4)})`,.4,1.3);
 blot(g,w*.4,h*.02,w*.05,"rgba(120,130,40,.55)")}));
T.orangeB=tex(cv(TR,TR/2,(g,w,h)=>{g.fillStyle="#9a9a9a";g.fillRect(0,0,w,h);dots(g,w,h,w*16,()=>rnd()<.6?"rgba(40,40,40,.55)":"rgba(210,210,210,.5)",.6,1.7)}),false);
T.peach=tex(cv(TR,TR/2,(g,w,h)=>{vgrad(g,w,h,[[0,"#c9862e"],[.1,"#eaa543"],[.5,"#f2b04c"],[1,"#e19a3a"]]);
 for(let k=0;k<5;k++)blot(g,R(.1,.7)*w,R(.25,.75)*h,w*R(.12,.22),"rgba(196,40,42,.75)");
 for(let k=0;k<3;k++)blot(g,R(.1,.7)*w,R(.3,.7)*h,w*R(.08,.14),"rgba(150,20,35,.45)");
 dots(g,w,h,w*3,"rgba(255,226,150,.22)",.5,1.2)}));
T.plum=tex(cv(TR/2,TR/4,(g,w,h)=>{vgrad(g,w,h,[[0,"#2e0f26"],[.5,"#431735"],[1,"#2a0d22"]]);mottle(g,w,h,40,["rgba(110,40,90,.35)","rgba(25,5,20,.4)"],w*.04,w*.12);dots(g,w,h,w*6,"rgba(185,165,205,.12)",.8,3)}));
T.cherry=tex(cv(256,128,(g,w,h)=>{vgrad(g,w,h,[[0,"#2c0306"],[.35,"#6d0a14"],[.6,"#7f0f1a"],[1,"#3a0408"]]);mottle(g,w,h,30,["rgba(150,20,30,.35)","rgba(20,0,2,.3)"],8,24)}));
function strawTex(bump){return tex(cv(TR,TR,(g,w,h)=>{if(bump){g.fillStyle="#a8a8a8";g.fillRect(0,0,w,h)}else{vgrad(g,w,h,[[0,"#b0101a"],[.55,"#d01c24"],[.82,"#df3a30"],[.93,"#f08a5a"],[1,"#f4e2a8"]]);mottle(g,w,h,40,["rgba(120,0,10,.35)","rgba(240,70,60,.3)"],w*.04,w*.1)}
 const rows=30,cols=24,sc=w/512;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=(c+(r%2)*.5+R(-.12,.12))/cols*w,y=(r+.5)/rows*h*.93;
  if(bump){g.fillStyle="#3a3a3a";g.beginPath();g.ellipse(x,y,5*sc,6.5*sc,0,0,TAU);g.fill();g.fillStyle="#e0e0e0";g.beginPath();g.ellipse(x,y,1.8*sc,2.6*sc,0,0,TAU);g.fill()}
  else{g.fillStyle="rgba(95,0,8,.5)";g.beginPath();g.ellipse(x,y,4.5*sc,6*sc,0,0,TAU);g.fill();g.fillStyle=rnd()<.7?"#e8c650":"#c9a23c";g.beginPath();g.ellipse(x,y,1.6*sc,2.6*sc,0,0,TAU);g.fill()}}}),!bump)}
T.straw=strawTex(0);T.strawB=strawTex(1);
function voronoi(w,h,n,thick){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");const img=g.createImageData(w,h);const P=[];for(let i=0;i<n;i++)P.push([rnd()*w,rnd()*h]);
 const cell=Math.ceil(Math.sqrt(w*h/n))*2,grid={};P.forEach(p=>{const k=((p[0]/cell)|0)+","+((p[1]/cell)|0);(grid[k]=grid[k]||[]).push(p)});
 const gx=Math.ceil(w/cell);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d1=1e9,d2=1e9;const cx=(x/cell)|0,cy=(y/cell)|0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const kx=((cx+a)%gx+gx)%gx,L=grid[kx+","+(cy+b)];if(!L)continue;for(const p of L){let dx=Math.abs(x-p[0]);dx=Math.min(dx,w-dx);const dy=y-p[1],d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}}
  const e=Math.sqrt(d2)-Math.sqrt(d1);const v=Math.max(0,1-e/thick);const i=(y*w+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=Math.min(255,v*255*(.7+.3*Math.random()));img.data[i+3]=255}
 g.putImageData(img,0,0);return c}
const net=voronoi(phone?512:1024,phone?256:512,phone?1400:3200,1.15);
T.melon=tex(cv(net.width,net.height,(g,w,h)=>{vgrad(g,w,h,[[0,"#8f9a48"],[.5,"#b2ae58"],[1,"#c2b25c"]]);mottle(g,w,h,70,["rgba(90,120,40,.35)","rgba(220,190,90,.35)"],w*.03,w*.1);
 for(let k=0;k<12;k++){g.strokeStyle="rgba(70,95,35,.35)";g.lineWidth=w*.012;g.beginPath();const x=(k+.5)/12*w;g.moveTo(x,0);g.lineTo(x+R(-4,4),h);g.stroke()}
 g.globalCompositeOperation="lighter";g.globalAlpha=.5;g.drawImage(net,0,0);g.globalCompositeOperation="source-over";g.globalAlpha=1}));
T.melonB=tex(net,false);
T.melonCut=tex(cv(TR/2,TR/2,(g,w,h)=>{const c=w/2,rg=g.createRadialGradient(c,c,0,c,c,c);
 [[0,"#d9802e"],[.33,"#e48a33"],[.38,"#f59a45"],[.74,"#f8a24c"],[.86,"#f2c070"],[.92,"#c9d08a"],[.96,"#8aa055"],[1,"#5e6e35"]].forEach(([p,col])=>rg.addColorStop(p,col));g.fillStyle=rg;g.fillRect(0,0,w,h);
 for(let i=0;i<500;i++){const a=rnd()*TAU,r0=R(.38,.8)*c,l=R(6,20);g.strokeStyle=`rgba(255,${(160+rnd()*60)|0},90,.18)`;g.lineWidth=1;g.beginPath();g.moveTo(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.lineTo(c+Math.cos(a)*(r0+l),c+Math.sin(a)*(r0+l));g.stroke()}
 g.fillStyle="rgba(150,70,20,.45)";g.beginPath();g.arc(c,c,c*.36,0,TAU);g.fill();
 for(let i=0;i<70;i++){const a=rnd()*TAU,r0=R(.08,.33)*c;g.save();g.translate(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.rotate(a+R(-.3,.3));g.fillStyle="#f3e2b0";g.beginPath();g.ellipse(0,0,c*.05,c*.022,0,0,TAU);g.fill();g.fillStyle="rgba(170,120,60,.5)";g.beginPath();g.ellipse(c*.01,0,c*.035,c*.01,0,0,TAU);g.fill();g.restore()}
 mottle(g,w,h,30,["rgba(255,200,120,.2)","rgba(200,110,40,.15)"],w*.03,w*.08)}));
T.wm=tex(cv(TR,TR/2,(g,w,h)=>{g.fillStyle="#9ec66a";g.fillRect(0,0,w,h);mottle(g,w,h,80,["rgba(190,220,140,.35)","rgba(120,170,80,.35)"],w*.02,w*.07);
 const N=12;for(let k=0;k<N;k++){const cx=(k+.5)/N*w;g.fillStyle="#1c4a1d";g.beginPath();g.moveTo(cx,0);for(let y=0;y<=h;y+=3){const amp=Math.pow(Math.sin(y/h*Math.PI),.6);g.lineTo(cx-w/N*.3*amp-Math.sin(y*.21+k)*w*.006*amp-R(0,w*.004)*amp,y)}for(let y=h;y>=0;y-=3){const amp=Math.pow(Math.sin(y/h*Math.PI),.6);g.lineTo(cx+w/N*.3*amp+Math.sin(y*.19+k*2)*w*.006*amp+R(0,w*.004)*amp,y)}g.fill()}
 mottle(g,w,h,120,["rgba(20,60,20,.25)","rgba(160,200,110,.15)"],w*.005,w*.02);
 blot(g,w*.75,h*.5,w*.09,"rgba(226,206,120,.75)");blot(g,w*.75,h*.5,w*.05,"rgba(236,214,130,.6)")}));
T.wmCut=tex(cv(TR/2,TR/2,(g,w,h)=>{const c=w/2,rg=g.createRadialGradient(c,c,0,c,c,c);
 [[0,"#f5465a"],[.5,"#ef3b4f"],[.76,"#f0475a"],[.82,"#fb8f8f"],[.86,"#f3efcf"],[.92,"#d6e6a6"],[.95,"#6fa646"],[.975,"#2b6227"],[1,"#163e16"]].forEach(([p,col])=>rg.addColorStop(p,col));g.fillStyle=rg;g.fillRect(0,0,w,h);
 for(let i=0;i<900;i++){const a=rnd()*TAU,r0=R(0,.78)*c,l=R(5,18);g.strokeStyle=`rgba(${rnd()<.5?"255,150,160":"200,20,40"},.16)`;g.lineWidth=R(.6,1.6);g.beginPath();g.moveTo(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.lineTo(c+Math.cos(a)*(r0+l),c+Math.sin(a)*(r0+l));g.stroke()}
 dots(g,w,h,900,"rgba(255,215,220,.25)",.4,1.2);
 for(let i=0;i<46;i++){const a=rnd()*TAU,r0=R(.32,.62)*c;g.save();g.translate(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.rotate(a+Math.PI/2+R(-.4,.4));g.fillStyle="#170f0b";g.beginPath();g.moveTo(0,-c*.035);g.quadraticCurveTo(c*.022,0,0,c*.035);g.quadraticCurveTo(-c*.022,0,0,-c*.035);g.fill();g.fillStyle="rgba(255,255,255,.3)";g.beginPath();g.ellipse(-c*.004,-c*.01,c*.005,c*.012,0,0,TAU);g.fill();g.restore()}}));

/* ---------- materials ---------- */
const M={
 orange:mat(0,{map:T.orange,bumpMap:T.orangeB,bumpScale:3,roughness:.5}),
 peach:mat(1,{map:T.peach,roughness:.8,sheen:1,sheenRoughness:.4,sheenColor:new Color(0xffe2c0)}),
 plum:mat(1,{map:T.plum,roughness:.55,sheen:1,sheenRoughness:.45,sheenColor:new Color(0x8c86b8),clearcoat:.25,clearcoatRoughness:.4}),
 cherry:mat(1,{map:T.cherry,roughness:.2,clearcoat:1,clearcoatRoughness:.05}),
 straw:mat(1,{map:T.straw,bumpMap:T.strawB,bumpScale:3,roughness:.38,clearcoat:.7,clearcoatRoughness:.18}),
 leaf:mat(0,{color:0x40782c,roughness:.65,side:2}),
 stem:mat(0,{color:0x5e4426,roughness:.9}),
 stemG:mat(0,{color:0x6f8a3c,roughness:.8}),
 melon:mat(0,{map:T.melon,bumpMap:T.melonB,bumpScale:2,roughness:.85}),
 melonCut:mat(1,{map:T.melonCut,roughness:.35,clearcoat:.8,clearcoatRoughness:.15}),
 wm:mat(1,{map:T.wm,roughness:.3,clearcoat:.6,clearcoatRoughness:.25}),
 wmCut:mat(1,{map:T.wmCut,roughness:.35,clearcoat:.9,clearcoatRoughness:.1}),
};
const grapeG=[0xc0d46e,0xb2cc62,0xcfd981,0xa9c45a].map(c=>mat(1,{color:c,roughness:.3,clearcoat:.8,clearcoatRoughness:.12,sheen:.5,sheenRoughness:.6,sheenColor:new Color(0xeef4dc)}));
const grapeR=[0x5e1534,0x6e1a3c,0x4c0f2a,0x7a2245].map(c=>mat(1,{color:c,roughness:.4,clearcoat:.5,clearcoatRoughness:.2,sheen:.9,sheenRoughness:.45,sheenColor:new Color(0x9b8cb6)}));

/* ---------- hand built fruit ---------- */
function stemOn(par,y,len,bend,r0=.035,m=M.stem){const g=new Cyl(r0*.7,r0,len,7,6);g.translate(0,len/2,0);deform(g,v=>{v.x+=bend*Math.pow(v.y/len,2)});const s=mesh(g,m);s.position.y=y;par.add(s);return s}
function leafMesh(L,Wd){const g=new Sphere(1,18,8);g.scale(L,.035,Wd);g.translate(L,0,0);deform(g,v=>{v.y+=.18*Math.pow(v.x/(2*L),2)*L;v.y+=.05*Math.sin(v.z/Wd*3)*Wd});return mesh(g,M.leaf)}
function orange(){const r=R(.78,.86),G=new Group();const geo=lumpy(lathe(t=>{const th=t*Math.PI;return[r*Math.sin(th),-r*Math.cos(th)*.93]}),.018,6);G.add(mesh(geo,M.orange));
 const cal=new Sphere(.09,12,6);cal.scale(1,.35,1);const c=mesh(cal,M.stemG);c.position.y=r*.93;G.add(c);G.rotation.set(R(-.6,.6),0,R(-.6,.6));return[G,r*.93]}
function peach(){const r=R(.7,.78),G=new Group();const geo=deform(new Sphere(r,SEG,SEG/2),v=>{const a=Math.atan2(v.z,v.x);const k=Math.exp(-Math.pow(Math.sin((a-.3)/2)*8,2));v.multiplyScalar(1-.08*k*(.4+.6*Math.max(0,v.y/r)));v.y*=.94;v.multiplyScalar(1+.015*noise3(v.x,v.y,v.z,5))});
 G.add(mesh(geo,M.peach));stemOn(G,r*.86,.1,.02,.03);G.rotation.z=R(-.25,.25);return[G,r*.94]}
function plum(){const r=R(.55,.6),G=new Group();const geo=deform(new Sphere(r,44,26),v=>{const a=Math.atan2(v.z,v.x);v.multiplyScalar(1-.04*Math.exp(-Math.pow(Math.sin(a/2)*9,2)));v.y*=1.12;v.z*=.94});G.add(mesh(geo,M.plum));stemOn(G,r*1.08,.16,.03,.025);G.rotation.set(0,R(0,TAU),1.3);return[G,r*.95]}
function cherries(){const G=new Group();const r=.3;for(const s of[-1,1]){const b=mesh(deform(new Sphere(r,32,18),v=>{v.y*=.9;if(v.y>0)v.y-=.08*r*Math.exp(-(v.x*v.x+v.z*v.z)/(r*r*.08))}),M.cherry);b.position.set(s*.36,r*.9,s*.06);G.add(b);
  const len=1.45;const g=new Cyl(.017,.024,len,6,10);g.translate(0,len/2,0);deform(g,v=>{const t=v.y/len;v.x+=-s*.36*t-.15*s*Math.sin(t*Math.PI);v.z+=.1*Math.sin(t*Math.PI)});const st=mesh(g,M.stemG);st.position.set(s*.36,r*1.7,s*.06);st.rotation.x=-1.2;G.add(st)}return[G,0]}
function strawberry(){const L=R(.66,.8),Rr=L*.5,G=new Group();const geo=lumpy(lathe(t=>{const s=Math.pow(t,2.1);const r=Rr*Math.pow(Math.max(Math.sin(Math.PI*Math.min(s,.999)),0),.6);return[r,t*L]},44,44),.03,9);G.add(mesh(geo,M.straw));
 for(let k=0;k<9;k++){const l=leafMesh(R(.17,.24),.07);l.position.y=L*.97;l.rotation.set(0,k/9*TAU+R(-.2,.2),-.25+R(-.2,.2));G.add(l)}
 stemOn(G,L*.97,.16,.04,.025,M.stemG);
 const W=new Group();G.rotation.z=Math.PI/2+R(-.12,.08);G.position.x=-L*.5;W.add(G);W.rotation.y=R(0,TAU);return[W,Rr*.9]}
function grapes(red,n){const G=new Group();const ms=red?grapeR:grapeG;const r=red?.24:.22;
 const len=2.4,rach=[];for(let i=0;i<=12;i++){const t=i/12;rach.push(new V3(t*len,.55+(1-t)*.25-.4*t*t,Math.sin(t*3)*.12))}
 const rg=new Cyl(.025,.045,len,6,24);rg.translate(0,len/2,0);deform(rg,v=>{const t=Math.min(.9999,Math.max(0,v.y/len));const i=(t*12)|0,f=t*12-i,p=rach[i].clone().lerp(rach[i+1],f);v.set(p.x+v.x,p.y,p.z+v.z)});
 G.add(mesh(rg,M.stem));
 const tip=new Cyl(.04,.05,.5,6,1);tip.translate(0,.25,0);const tp=mesh(tip,M.stem);tp.position.copy(rach[0]);tp.rotation.z=Math.PI/2+.4;G.add(tp);
 const pts=[];for(let i=0;i<n;i++){const t=.05+.95*(i/n);const along=t*len;const rad=(1-t)*.62+.16;let p;for(let k=0;k<40;k++){const a=R(-.2,Math.PI+.2);p=new V3(along+R(-.12,.12),r+Math.max(0,Math.sin(a))*rad*.85,Math.cos(a)*rad);if(pts.every(q=>q.distanceTo(p)>r*1.85))break}pts.push(p)}
 for(const p of pts){const b=mesh(new Sphere(r,24,16),ms[(rnd()*ms.length)|0]);b.scale.set(1,1,R(1.08,1.2));b.position.copy(p);G.add(b)}
 return[G,0]}
function melonWhole(){const r=1.4,G=new Group();const geo=lumpy(new Sphere(r,SEG+8,SEG/2+4),.012,3);geo.scale(1.04,.95,1);G.add(mesh(geo,M.melon));stemOn(G,r*.92,.22,.05,.06);G.rotation.x=.15;return[G,r*.95]}
function melonHalf(){const r=1.25,G=new Group();const shell=mesh(new Sphere(r,SEG,SEG/4,0,TAU,0,Math.PI/2),M.melon);shell.rotation.x=Math.PI;G.add(shell);
 const c=mesh(new Cyl(r,r,.01,SEG,1),[M.melon,M.melonCut,M.melonCut]);G.add(c);
 const o=new Group();o.add(G);G.position.y=r;return[o,0]}
function watermelon(){const r=1.5,G=new Group();const geo=lumpy(new Sphere(r,SEG+8,SEG/2+4),.01,2.5);geo.scale(.92,1.34,.92);const m=mesh(geo,M.wm);m.rotation.z=Math.PI/2;m.rotation.x=.35;G.add(m);return[G,r*.88]}
function wmSlice(){const G=new Group();const geo=new Cyl(1.6,1.6,.45,SEG,1,false,0,Math.PI);
 const m=mesh(geo,[M.wm,M.wmCut,M.wmCut]);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;G.add(m);return[G,0]}

/* ---------- placement and animation ----------
   Two layouts: A while the card is closed (close in), B once it is open
   (pulled out to the sides so the signing sheet stays clear). */
const root=new Group();root.name="produce";scene.add(root);const items=[];const clockStart=performance.now()/1000+1.2;
function put(o,x,y,z,ry,delay=0,still=false,B){o.position.set(x,y,z);o.rotation.y+=ry;const now=performance.now()/1000;
 const A=[x,z,o.rotation.y];const BB=B?[B[0],B[1],B[2]!=null?B[2]:A[2]]:A;
 items.push({o,y0:y,A,B:BB,t0:Math.max(now,clockStart)+delay+items.length*.05,ph:rnd()*TAU,amp:R(.01,.025),rx:o.rotation.x,rz:o.rotation.z,rock:!still});root.add(o);o.visible=!!reduced;return o}
function add(f,x,z,ry,delay,B){const[o,h]=f;return put(o,x,h,z,ry,delay,false,B)}
function rotXZ(x,z,a){return[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)]}

// left side
add(watermelon(),-9.5,-2.6,.5,0,[-13.0,.6,1.45+.5]);
add(melonWhole(),-6.9,-4.4,0,.1,[-12.2,3.9]);
add(grapes(false,26),-7.6,-.9,.25,.2,[-6.3,-1.9,Math.PI+.15]);
add(grapes(true,22),-10.4,.4,-.5,.3,[-13.4,-2.4,.3]);
// right side loose fruit
add(peach(),10.3,2.3,.3,.6,[11.7,.4]);add(peach(),9.3,3.4,1.9,.7,[12.5,1.9]);
add(plum(),7.2,1.9,.2,.6,[11.3,3.0]);add(plum(),8.0,2.8,1.4,.7,[12.4,3.6]);
add(cherries(),6.4,.6,.7,.8,[6.2,-1.8]);
for(let k=0;k<5;k++)add(strawberry(),6.4+R(-.2,1.8),4.3+R(-.5,.9),0,.9+k*.05,[11.0+k%3*.8,4.8+(k>2?1:0)+k*.1]);

// basket of apples and oranges (right), chopping board with cut melons (left)
const basketAt=[8.9,-1.3],basketB=[8.7,-4.1],basketRot=.18;
const boardAt=[-9.0,3.3],boardB=[-9.3,-4.2],boardRot=.18;
const off=(P,Q,dx,dz)=>[P[0]+dx,P[1]+dz,Q[0]+dx,Q[1]+dz];
function basketFill(appleProto){const slots=[[-1.65,-.85],[0,-1.0],[1.65,-.8],[-1.6,.85],[.05,.9],[1.6,.8],[-.75,0],[.85,.05]];const lift=[0,0,0,0,0,0,1.05,1.05];
 slots.forEach((s,i)=>{const isA=appleProto&&(i%2===0||i===7);let o,h;if(isA){o=clone(appleProto);o.scale.setScalar(SC*R(.98,1.08));o.rotation.x=R(-.15,.15);h=0}else{[o,h]=orange()}
  const[dx,dz]=rotXZ(s[0],s[1],basketRot);const p=off(basketAt,basketB,dx,dz);put(o,p[0],(appleProto?.28:0)+lift[i]+h,p[1],R(0,TAU),.15+i*.08,false,[p[2],p[3]])})}
function boardFill(top){let[dx,dz]=rotXZ(-1.4,.1,boardRot);let p=off(boardAt,boardB,dx,dz);const[sl]=wmSlice();put(sl,p[0],top,p[1],boardRot+.08,.25,false,[p[2],p[3]]);
 [dx,dz]=rotXZ(1.75,-.05,boardRot);p=off(boardAt,boardB,dx,dz);const[mh]=melonHalf();put(mh,p[0],top,p[1],0,.35,false,[p[2],p[3]])}

(async()=>{try{
 const [apple,sweet,basket,board]=await Promise.all(["food_apple_01","sweet_potato","wicker_basket_01","wooden_cutting_board"].map(id=>gltf(id,id==="food_apple_01"?{phys:1,mat:{clearcoat:.35,clearcoatRoughness:.3}}:{})));
 basket.scale.setScalar(SC);put(basket,basketAt[0],0,basketAt[1],basketRot,0,true,basketB);
 board.scale.setScalar(SC);put(board,boardAt[0],0,boardAt[1],boardRot,0,true,boardB);
 let top=.6;board.traverse(x=>{if(x.isMesh){x.geometry.computeBoundingBox();top=x.geometry.boundingBox.max.y*SC}});
 basketFill(apple);boardFill(top);
 for(const[x,z,ry,s,xb,zb]of[[-6.6,5.6,.5,1.35,-11.4,5.9],[-5.9,4.4,-.6,1.2,-13.0,5.2]]){const o=clone(sweet);o.scale.setScalar(SC*s);o.rotation.set(0,0,Math.PI/2);const w=new Group();w.add(o);put(w,x,.03*SC*s,z,ry,.5,false,[xb,zb])}
 for(const[x,z,ry,xb,zb]of[[11.2,.9,.4,12.6,-1.4],[6.9,-4.4,1.1,5.9,-6.6]]){const o=clone(apple);o.scale.setScalar(SC);o.rotation.x=R(-.1,.1);put(o,x,0,z,ry,.6,false,[xb,zb])}
}catch(e){console.warn("produce scans",e);basketFill(null);boardFill(0)}})();

/* is the card open? (the Open button is hidden once it opens) */
let openK=0,openT=0,lastChk=0,lastT=performance.now()/1000;
let seenClosed=false;
function isOpen(){const b=document.getElementById("b-open");if(!b)return false;const hid=b.offsetParent===null;if(!hid)seenClosed=true;return seenClosed&&hid}
const anim=mesh(new Sphere(.001,3,2),M.stem);anim.castShadow=false;anim.frustumCulled=false;root.add(anim);
anim.onBeforeRender=()=>{const t=performance.now()/1000;const dt=Math.min(.1,t-lastT);lastT=t;
 if(t-lastChk>.25){lastChk=t;openT=isOpen()?1:0}
 openK+=(openT-openK)*(1-Math.exp(-dt*1.6));if(Math.abs(openT-openK)<.001)openK=openT;
 const e=openK*openK*(3-2*openK);
 for(const it of items){{const o=it.o;o.position.x=it.A[0]+(it.B[0]-it.A[0])*e;o.position.z=it.A[1]+(it.B[1]-it.A[1])*e;o.rotation.y=it.A[2]+(it.B[2]-it.A[2])*e}const o=it.o;if(reduced){o.visible=true;o.position.y=it.y0;continue}
  const lt=t-it.t0;if(lt<0){o.visible=false;continue}o.visible=true;
  const D=.5;if(lt<D){const k=lt/D;o.position.y=it.y0+10*(1-k*k)}
  else{const b=lt-D;o.position.y=it.y0+Math.abs(Math.sin(b*10))*Math.exp(-b*7)*.6}
  if(it.rock){const s=Math.sin(t*.8+it.ph)*it.amp*Math.min(1,Math.max(0,lt-1));o.rotation.x=it.rx+s;o.rotation.z=it.rz+s*.6}}};
}
})();

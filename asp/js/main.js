(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var hasG=!!(window.gsap&&window.ScrollTrigger);
if(hasG)gsap.registerPlugin(ScrollTrigger);
else $$(".rv").forEach(function(e){e.style.opacity=1;e.style.transform="none"});

/* ---------- smooth scroll ---------- */
var lenis=null;
if(window.Lenis&&hasG&&!reduce){
  lenis=new Lenis({lerp:.09,wheelMultiplier:.95,smoothWheel:true});
  lenis.on("scroll",ScrollTrigger.update);
  gsap.ticker.add(function(t){lenis.raf(t*1000)});
  gsap.ticker.lagSmoothing(0);
}
function goTo(target,off){
  var el=typeof target==="string"?$(target):target; if(!el)return;
  var y=el.getBoundingClientRect().top+window.scrollY-(off||0);
  if(lenis)lenis.scrollTo(y,{duration:1.4,easing:function(t){return 1-Math.pow(1-t,4)}}); else window.scrollTo({top:y,behavior:"smooth"});
}
document.addEventListener("click",function(e){
  var a=e.target.closest('a[href^="#"]'); if(!a)return;
  var h=a.getAttribute("href"); if(h==="#"){e.preventDefault();return}
  var t=$(h); if(!t)return; e.preventDefault();
  closeDrawer(); closeMega();
  var off=h.indexOf("#inst-")===0?72+parseInt(t.style.getPropertyValue("--n")||1,10)*14:70;
  if(h==="#top")off=0;
  goTo(t,off);
});

/* ---------- nav ---------- */
var nav=$("#nav"),prog=$("#prog"),lastY=0;
function onScroll(){
  var y=window.scrollY,max=document.documentElement.scrollHeight-innerHeight;
  nav.classList.toggle("solid",y>30);
  nav.classList.toggle("hide",y>innerHeight*.9&&y>lastY+4&&!drawerOpen);
  if(y<lastY-4)nav.classList.remove("hide");
  lastY=y; prog.style.transform="scaleX("+(max>0?y/max:0)+")";
}
addEventListener("scroll",onScroll,{passive:true}); onScroll();

var links=$("#links"),ink=$("#ink"),inkItems=$$("#links>a, #megaBtn");
function moveInk(el){
  if(!el){ink.style.opacity=0;return}
  var lr=links.getBoundingClientRect(),r=el.getBoundingClientRect();
  ink.style.width=(r.width-28)+"px";
  ink.style.transform="translateX("+(-(lr.right-r.right)-14)+"px)";
  ink.style.opacity=1;
}
var activeLink=inkItems[0];
function setActive(el){activeLink=el;inkItems.forEach(function(a){a.classList.toggle("on",a===el)});moveInk(el)}
inkItems.forEach(function(a){a.addEventListener("mouseenter",function(){moveInk(a)});a.addEventListener("focus",function(){moveInk(a)})});
links.addEventListener("mouseleave",function(){moveInk(activeLink)});
setTimeout(function(){moveInk(activeLink)},300); addEventListener("resize",function(){moveInk(activeLink)});
// active section tracking
var secMap=[["#top",inkItems[0]],["#institutes",inkItems[1]],["#services",inkItems[2]],["#board",inkItems[3]],["#contact",inkItems[4]]];
var secEls=secMap.map(function(m){return $(m[0]==="#top"?"#hero":m[0])});
function trackSec(){
  var mid=innerHeight*.45,cur=0;
  secEls.forEach(function(el,i){if(el&&el.getBoundingClientRect().top<mid)cur=i});
  var el=secMap[cur][1]; if(el!==activeLink)setActive(el);
}
addEventListener("scroll",trackSec,{passive:true});

var megaBtn=$("#megaBtn"),mega=$("#mega");
function closeMega(){mega.classList.remove("open");megaBtn.setAttribute("aria-expanded","false")}
megaBtn.addEventListener("click",function(e){e.stopPropagation();var o=!mega.classList.contains("open");mega.classList.toggle("open",o);megaBtn.setAttribute("aria-expanded",o)});
document.addEventListener("click",function(e){if(!e.target.closest("#megaWrap")&&!e.target.closest("#mega"))closeMega()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){closeMega();closeDrawer()}});

var burger=$("#burger"),drawer=$("#drawer"),drawerOpen=false;
function closeDrawer(){if(!drawerOpen)return;drawerOpen=false;drawer.classList.remove("open");burger.setAttribute("aria-expanded","false");drawer.setAttribute("aria-hidden","true");if(lenis)lenis.start()}
burger.addEventListener("click",function(){
  drawerOpen=!drawerOpen;drawer.classList.toggle("open",drawerOpen);burger.setAttribute("aria-expanded",drawerOpen);drawer.setAttribute("aria-hidden",!drawerOpen);
  if(lenis)drawerOpen?lenis.stop():lenis.start();
});

/* ---------- hero 3D: the armillary ---------- */
var heroP=0,canvas=$("#gl"),orbitLinks=$$("#orbitNav a"),active=0,target=0,heroVisible=true;
var gl3={};
function initGL(){
  if(!window.THREE)return;
  var T=THREE,renderer;
  try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:"high-performance"})}catch(e){canvas.style.display="none";return}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=T.SRGBColorSpace;
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,100);cam.position.set(0,0.4,10.5);
  var rig=new T.Group();scene.add(rig);
  var tilt=new T.Group();rig.add(tilt);tilt.rotation.x=.2;

  scene.add(new T.HemisphereLight(0xfff1d0,0x0a1030,.9));
  var key=new T.PointLight(0xffd9a0,60,30);key.position.set(4,5,7);scene.add(key);
  var rim=new T.PointLight(0x5a7bff,40,30);rim.position.set(-6,-2,-3);scene.add(rim);

  var goldMat=new T.MeshStandardMaterial({color:0xd9b26a,metalness:.95,roughness:.28,emissive:0x3a2a0c,emissiveIntensity:.6});
  var thin=new T.MeshStandardMaterial({color:0xf2d28f,metalness:.9,roughness:.25,emissive:0x5a4010,emissiveIntensity:.7});

  // armillary core
  var core=new T.Group();tilt.add(core);
  var sph=new T.Mesh(new T.SphereGeometry(.62,48,48),new T.MeshStandardMaterial({color:0x1b2a5e,metalness:.6,roughness:.35,emissive:0x0f1a45,emissiveIntensity:.9}));
  core.add(sph);
  var wire=new T.Mesh(new T.IcosahedronGeometry(.8,1),new T.MeshBasicMaterial({color:0xd9b26a,wireframe:true,transparent:true,opacity:.55}));
  core.add(wire);
  var glow=new T.Sprite(new T.SpriteMaterial({map:radial(),color:0xffd391,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));
  glow.scale.set(3.6,3.6,1);core.add(glow);
  function radial(){var c=document.createElement("canvas");c.width=c.height=128;var x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(255,225,160,.95)");g.addColorStop(.25,"rgba(255,190,100,.35)");g.addColorStop(1,"rgba(255,190,100,0)");x.fillStyle=g;x.fillRect(0,0,128,128);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

  // rings
  var rings=[];
  function ring(r,tube,mat,rx,ry,rz,speed){
    var m=new T.Mesh(new T.TorusGeometry(r,tube,16,160),mat);m.rotation.set(rx,ry,rz);core.add(m);rings.push({m:m,s:speed,ax:[rx,ry,rz]});return m;
  }
  ring(1.55,.022,thin,Math.PI/2,0,0,.18);
  ring(1.95,.016,goldMat,Math.PI/2.8,.3,0,-.14);
  ring(2.35,.02,thin,Math.PI/2,.9,.4,.1);
  ring(2.75,.012,goldMat,.4,Math.PI/2,.2,-.08);
  // ticks on the equatorial ring
  var tickG=new T.Group();core.add(tickG);
  var tickGeo=new T.BoxGeometry(.012,.12,.012);
  for(var i=0;i<72;i++){var a=i/72*Math.PI*2,tk=new T.Mesh(tickGeo,goldMat),R=3.15;tk.position.set(Math.cos(a)*R,0,Math.sin(a)*R);tk.rotation.set(0,-a,Math.PI/2);tk.scale.y=i%6===0?1.8:1;tickG.add(tk)}
  var eq=new T.Mesh(new T.TorusGeometry(3.15,.01,8,200),goldMat);eq.rotation.x=Math.PI/2;tickG.add(eq);

  // plates: four curved photo panels around the rings
  var keys=["eng","tourism","computer","art"],plates=[],PR=3.75,L=.92,H=1.75;
  var loader=new T.TextureLoader();
  keys.forEach(function(k,i){
    var tex=loader.load(window.KX_IMG[k]);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.repeat.x=-1;tex.anisotropy=4;
    var th=i*Math.PI/2,g=new T.CylinderGeometry(PR,PR,H,48,1,true,th-L/2,L);
    var mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true,color:0x777777});
    var m=new T.Mesh(g,mat),grp=new T.Group();grp.add(m);
    var pts=[],a0=th-L/2,hh=H/2,SEG=24;
    for(var q=0;q<=SEG;q++){var a=a0+L*q/SEG;pts.push(new T.Vector3(PR*Math.sin(a),hh,PR*Math.cos(a)))}
    for(var q=SEG;q>=0;q--){var a=a0+L*q/SEG;pts.push(new T.Vector3(PR*Math.sin(a),-hh,PR*Math.cos(a)))}
    var edge=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xd9b26a,transparent:true,opacity:.7}));grp.add(edge);
    tilt.add(grp);plates.push({g:grp,m:mat,e:edge,th:th});
  });

  // stars
  var N=1600,pos=new Float32Array(N*3),col=new Float32Array(N*3),c1=new T.Color(0xfff0cf),c2=new T.Color(0x8aa4ff);
  for(var j=0;j<N;j++){var r=9+Math.random()*30,u=Math.random()*Math.PI*2,v=Math.acos(2*Math.random()-1);pos[j*3]=r*Math.sin(v)*Math.cos(u);pos[j*3+1]=r*Math.cos(v)*.7;pos[j*3+2]=r*Math.sin(v)*Math.sin(u)-6;var cc=Math.random()<.7?c1:c2;col[j*3]=cc.r;col[j*3+1]=cc.g;col[j*3+2]=cc.b}
  var sg=new T.BufferGeometry();sg.setAttribute("position",new T.BufferAttribute(pos,3));sg.setAttribute("color",new T.BufferAttribute(col,3));
  var stars=new T.Points(sg,new T.PointsMaterial({size:.05,vertexColors:true,transparent:true,opacity:.85,sizeAttenuation:true,depthWrite:false}));scene.add(stars);

  var mx=0,my=0,smx=0,smy=0,spin=0,clock=new T.Clock(),intro={v:0};
  addEventListener("pointermove",function(e){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1},{passive:true});

  function resize(){
    var w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;
    var mob=w<900;
    cam.fov=mob?50:38;
    rig.position.x=mob?0:-1.9*Math.min(1,w/1440+.25);
    rig.position.y=mob?1.55:0;
    var s=mob?.72:Math.min(.86,w/1700+.1);rig.scale.setScalar(s);gl3.base=s;
    cam.updateProjectionMatrix();
  }
  resize();addEventListener("resize",resize);

  var cur=0;
  function frame(){
    requestAnimationFrame(frame);
    if(!heroVisible)return;
    var dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
    smx+=(mx-smx)*.05;smy+=(my-smy)*.05;
    // ease the ring toward the active plate (shortest way)
    var goal=-target*Math.PI/2-(innerWidth<900?.5:.78),d=goal-cur;d=Math.atan2(Math.sin(d),Math.cos(d));cur+=d*Math.min(1,dt*3.2);
    rig.rotation.y=cur+Math.sin(t*.4)*.07+heroP*1.6+smx*.22+(1-intro.v)*-3.4;
    rig.rotation.x=smy*.1+heroP*.25;
    rig.position.y=(gl3.mobY||0)+heroP*-1.2+(innerWidth<900?1.55:0);
    var sc=gl3.base*(.55+.45*intro.v)*(1-heroP*.25);rig.scale.setScalar(sc);
    rings.forEach(function(o,i){o.m.rotation.z=o.ax[2]+t*o.s;o.m.rotation.y=o.ax[1]+Math.sin(t*.3+i)*.12});
    wire.rotation.y=t*.4;wire.rotation.x=t*.25;
    glow.material.opacity=.75+Math.sin(t*1.6)*.15;
    plates.forEach(function(p,i){
      var on=i===active,k=on?1:.0;
      p.m.color.lerp(on?new T.Color(0xffffff):new T.Color(0x6a6f82),.08);
      p.e.material.opacity+=((on?1:.35)-p.e.material.opacity)*.1;
      var s=on?1.08:.94;p.g.scale.x+=(s-p.g.scale.x)*.08;p.g.scale.y+=(s-p.g.scale.y)*.08;p.g.scale.z+=(s-p.g.scale.z)*.08;
      p.g.position.y=Math.sin(t*.8+i*1.7)*.07;
    });
    stars.rotation.y=t*.01+smx*.05;stars.rotation.x=smy*.03;
    cam.position.x=smx*.35;cam.position.y=.4-smy*.2;cam.lookAt(rig.position.x*.2,0,0);
    renderer.render(scene,cam);
  }
  frame();
  gl3.intro=intro;
}
initGL();

function setActivePlate(i){active=target=i;orbitLinks.forEach(function(a,k){a.classList.toggle("on",k===i)})}
setActivePlate(0);
var auto=setInterval(function(){if(heroVisible&&!hovering)setActivePlate((active+1)%4)},4200),hovering=false;
orbitLinks.forEach(function(a,k){
  a.addEventListener("mouseenter",function(){hovering=true;setActivePlate(k)});
  a.addEventListener("mouseleave",function(){hovering=false});
  a.addEventListener("focus",function(){setActivePlate(k)});
});

/* ---------- hero intro + scroll ---------- */
if(hasG){
  var heroEl=$("#hero");
  ScrollTrigger.create({trigger:heroEl,start:"top top",end:"bottom top",onToggle:function(s){heroVisible=s.isActive},scrub:true,onUpdate:function(s){heroP=s.progress}});
  var tl=gsap.timeline({defaults:{ease:"power4.out"}});
  if(gl3.intro)tl.to(gl3.intro,{v:1,duration:2.4,ease:"power3.out"},0);
  tl.from(".hero h1 .w",{yPercent:120,opacity:0,rotate:4,duration:1.1,stagger:.09},.35)
    .from(".kick",{x:40,opacity:0,duration:.9},.2)
    .from(".lead",{y:30,opacity:0,duration:.9},.95)
    .from(".cta a",{y:26,opacity:0,duration:.8,stagger:.1},1.1)
    .from(".orbit-nav a",{y:30,opacity:0,duration:.8,stagger:.08},1.3)
    .from(".nav-in>*",{y:-30,opacity:0,duration:.8,stagger:.1},.3);
  gsap.to(".hero-txt",{yPercent:-14,opacity:0,ease:"none",scrollTrigger:{trigger:heroEl,start:"top top",end:"70% top",scrub:true}});
}

/* ---------- sections ---------- */
if(hasG){
  // reveal
  ScrollTrigger.batch(".rv",{start:"top 88%",once:true,onEnter:function(b){gsap.to(b,{opacity:1,y:0,duration:1,ease:"power3.out",stagger:.12})}});
  // section headers
  $$(".sec-h").forEach(function(h){gsap.from(h.children,{y:40,opacity:0,duration:1,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:h,start:"top 85%",once:true}})});

  // stacked institute panels
  var panels=$$(".panel");
  panels.forEach(function(p,i){
    var img=$("img",p);
    gsap.fromTo(img,{yPercent:-7,scale:1.14},{yPercent:7,scale:1.14,ease:"none",scrollTrigger:{trigger:p,start:"top bottom",end:"bottom top",scrub:true}});
    gsap.from($$(".panel-c > *",p),{y:40,opacity:0,duration:1,stagger:.1,ease:"power3.out",scrollTrigger:{trigger:p,start:"top 70%",once:true}});
    var next=panels[i+1];
    if(next)gsap.to(p,{scale:.93,filter:"brightness(.45)",ease:"none",scrollTrigger:{trigger:next,start:"top 85%",end:"top 12%",scrub:true}});
  });

  // timeline
  var tlEl=$("#tl"),fill=$("#tlFill"),items=$$("#tl li");
  ScrollTrigger.create({trigger:tlEl,start:"top 65%",end:"bottom 60%",scrub:true,onUpdate:function(s){
    fill.style.height=(s.progress*100)+"%";
    items.forEach(function(li,i){li.classList.toggle("on",s.progress>=i/(items.length-.2)-.02)});
  }});

  // mission words
  var big=$("#bigText"),txt=big.textContent.trim().split(/\s+/);
  big.innerHTML=txt.map(function(w){return '<span class="wd">'+w+"</span>"}).join(" ");
  var wds=$$(".wd",big);
  ScrollTrigger.create({trigger:big,start:"top 80%",end:"bottom 45%",scrub:true,onUpdate:function(s){var n=Math.round(s.progress*wds.length);wds.forEach(function(w,i){w.classList.toggle("on",i<n)})}});
  gsap.from(".vals li",{y:30,opacity:0,scale:.9,duration:.8,stagger:.1,ease:"back.out(1.6)",scrollTrigger:{trigger:".vals",start:"top 90%",once:true}});

  // counters
  $$(".counters b").forEach(function(b){
    var t=+b.dataset.t,o={v:0};
    ScrollTrigger.create({trigger:b,start:"top 92%",once:true,onEnter:function(){gsap.to(o,{v:t,duration:2.2,ease:"power2.out",onUpdate:function(){b.textContent=Math.round(o.v).toLocaleString("en-US")}})}});
  });
  gsap.from(".counters div",{y:40,opacity:0,duration:.9,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:".counters",start:"top 92%",once:true}});

  // tansik
  gsap.from(".tansik-in > *",{y:40,opacity:0,duration:1,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:".tansik",start:"top 75%",once:true}});
  // board photos
  $$(".pp .ph img").forEach(function(im){gsap.fromTo(im,{yPercent:-6,scale:1.12},{yPercent:6,scale:1.12,ease:"none",scrollTrigger:{trigger:im.parentNode,start:"top bottom",end:"bottom top",scrub:true}})});
  // newsletter + footer
  gsap.from(".news-in > *",{y:36,opacity:0,duration:1,stagger:.1,ease:"power3.out",scrollTrigger:{trigger:".news",start:"top 78%",once:true}});
  gsap.from(".foot-word",{yPercent:40,opacity:0,duration:1.6,ease:"power3.out",scrollTrigger:{trigger:".foot",start:"top 70%",once:true}});
  gsap.from(".foot-grid > div",{y:34,opacity:0,duration:.9,stagger:.1,ease:"power3.out",scrollTrigger:{trigger:".foot",start:"top 80%",once:true}});
}

/* ---------- spotlight tiles ---------- */
$$(".tile").forEach(function(t){t.addEventListener("pointermove",function(e){var r=t.getBoundingClientRect();t.style.setProperty("--mx",(e.clientX-r.left)+"px");t.style.setProperty("--my",(e.clientY-r.top)+"px")})});

/* ---------- draggable testimonials ---------- */
(function(){
  var box=$("#drag"),track=$("#dragTrack"),x=0,vx=0,max=0,down=false,sx=0,st=0,last=0,lt=0,moved=false;
  function measure(){max=Math.max(0,track.scrollWidth-box.clientWidth+parseFloat(getComputedStyle(box).paddingLeft)*2);}
  function apply(){track.style.transform="translate3d("+x+"px,0,0)"}
  function clamp(v){return Math.min(max,Math.max(0,v))}
  measure();addEventListener("resize",function(){measure();x=clamp(x);apply()});
  box.addEventListener("pointerdown",function(e){down=true;moved=false;sx=e.clientX;st=x;last=e.clientX;lt=performance.now();vx=0;box.classList.add("grabbing");try{box.setPointerCapture(e.pointerId)}catch(_){}});
  box.addEventListener("pointermove",function(e){
    if(!down)return;var dx=e.clientX-sx;if(Math.abs(dx)>3)moved=true;
    var nx=st+dx;if(nx<0)nx*=.35;if(nx>max)nx=max+(nx-max)*.35;x=nx;
    var now=performance.now();vx=(e.clientX-last)/Math.max(1,now-lt);last=e.clientX;lt=now;apply();
  });
  function up(){if(!down)return;down=false;box.classList.remove("grabbing");vx*=16;requestAnimationFrame(glide)}
  function glide(){
    if(down)return;x+=vx;vx*=.94;
    if(x<0){x*=.8;vx*=.5}else if(x>max){x=max+(x-max)*.8;vx*=.5}
    apply();
    if(Math.abs(vx)>.1||x<-.5||x>max+.5)requestAnimationFrame(glide);else{x=clamp(x);apply()}
  }
  box.addEventListener("pointerup",up);box.addEventListener("pointercancel",up);
  box.addEventListener("dragstart",function(e){e.preventDefault()});
  box.addEventListener("wheel",function(e){if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){x=clamp(x-e.deltaX);apply();e.preventDefault()}},{passive:false});
  // hint nudge when it enters view
  if(hasG)ScrollTrigger.create({trigger:box,start:"top 80%",once:true,onEnter:function(){var o={v:0};gsap.to(o,{v:90,duration:.9,ease:"power2.out",yoyo:true,repeat:1,onUpdate:function(){x=clamp(o.v);apply()}})}});
})();

/* ---------- FAQ ---------- */
(function(){
  var its=$$("#acc .it");
  function open(it,o){
    var a=$(".ans",it);it.classList.toggle("open",o);
    if(hasG)gsap.to(a,{height:o?"auto":0,duration:.55,ease:"power3.inOut"});else a.style.height=o?"auto":"0";
  }
  its.forEach(function(it){$("button",it).addEventListener("click",function(){var o=!it.classList.contains("open");its.forEach(function(x){if(x!==it&&x.classList.contains("open"))open(x,false)});open(it,o);setTimeout(function(){ScrollTrigger&&ScrollTrigger.refresh()},700)})});
  open(its[0],true);
})();

/* ---------- newsletter (preview only) ---------- */
$("#nf").addEventListener("submit",function(e){e.preventDefault();var i=$("input",this);if(!i.value||i.value.indexOf("@")<1){i.focus();return}$("#nfOk").hidden=false;this.style.opacity=.5});

addEventListener("load",function(){hasG&&ScrollTrigger.refresh()});
})();

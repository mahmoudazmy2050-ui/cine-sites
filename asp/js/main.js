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

/* ---------- hero journey: 3D logo, then into each institute ---------- */
var canvas=$("#gl"),wrap=$("#heroWrap"),heroEl=$("#hero"),orbitLinks=$$("#orbitNav a"),heroVisible=true;
var PI=Math.PI,SEG0=.1,SEGL=.225,gl3={};
function sm(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
function journey(P){
  var base=innerWidth<900?-.5:-.78,s={yaw:base,dive:0,ov:0,act:0,u:0};
  if(P>=SEG0){
    var i=Math.min(3,Math.floor((P-SEG0)/SEGL)),u=Math.min(1,(P-SEG0-SEGL*i)/SEGL);
    var prev=i===0?base:-(i-1)*PI/2,cur=-i*PI/2;
    s.yaw=prev+(cur-prev)*sm(u/.3);
    s.dive=sm((u-.15)/.35)*(1-sm((u-.8)/.2));
    s.ov=sm((u-.38)/.12)*(1-sm((u-.88)/.12));
    s.act=i;s.u=u;
  }
  return s;
}

/* overlays: one "inside" scene per institute, built from the institute panels */
var jvs=[],dots;
(function(){
  var panels=$$(".panel");
  dots=document.createElement("div");dots.className="jv-dots";dots.setAttribute("aria-hidden","true");
  panels.forEach(function(p,i){
    var src=$("img",p).src,d=document.createElement("div");d.className="jv";
    var c=$(".panel-c",p).innerHTML.replace(/<span class="num">[^<]*<\/span>/,"");
    d.innerHTML='<img alt="" src="'+src+'"><div class="jv-sh"></div><div class="jv-c"><div class="jv-kick"><i></i><span>المعهد '+(i+1)+' من 4</span></div>'+c+'</div>'+
      '<div class="jv-shots"><div><img alt="" src="'+src+'" style="transform:scale(2.3);transform-origin:12% 22%"></div><div><img alt="" src="'+src+'" style="transform:scale(2.1);transform-origin:90% 55%"></div><div><img alt="" src="'+src+'" style="transform:scale(2.2);transform-origin:45% 95%"></div></div>';
    heroEl.appendChild(d);
    jvs.push({el:d,img:$(":scope > img",d),c:$(".jv-c",d),sh:$(".jv-shots",d)});
    dots.appendChild(document.createElement("i"));
  });
  heroEl.appendChild(dots);
})();

var Ps=0,Pt=0;
function readP(){var r=wrap.getBoundingClientRect(),max=wrap.offsetHeight-innerHeight;Pt=max>0?Math.min(1,Math.max(0,-r.top/max)):0;heroVisible=r.bottom>0&&r.top<innerHeight}
addEventListener("scroll",readP,{passive:true});addEventListener("resize",readP);readP();Ps=Pt;
var heroTxt=$(".hero-txt"),lastAct=-1;
function applyDom(S,P){
  var tf=1-sm(P/.07);
  heroTxt.style.opacity=tf;heroTxt.style.visibility=tf<.01?"hidden":"visible";
  jvs.forEach(function(o,i){
    var a=(S.act===i&&P>=SEG0)?S.ov:0;
    o.el.style.opacity=a;o.el.style.visibility=a>.01?"visible":"hidden";o.el.classList.toggle("live",a>.5);
    if(a>.01){
      o.img.style.transform="scale("+(1+(1-a)*.3+(1-S.u)*.06)+")";
      o.c.style.transform="translateY("+((1-a)*34)+"px)";
      o.sh.style.transform="translateY("+((1-a)*50)+"px)";
    }
  });
  var act=P>=SEG0?S.act:0;
  if(act!==lastAct){lastAct=act;orbitLinks.forEach(function(a,k){a.classList.toggle("on",k===act)});$$("i",dots).forEach(function(d,k){d.classList.toggle("on",k===act)})}
  dots.style.opacity=P>=SEG0?1:0;heroEl.classList.toggle("inside",S.ov>.45&&P>=SEG0);
}
orbitLinks.forEach(function(a,k){
  a.addEventListener("click",function(e){
    e.preventDefault();e.stopPropagation();
    var max=wrap.offsetHeight-innerHeight,top=wrap.getBoundingClientRect().top+scrollY,y=top+(SEG0+SEGL*k+SEGL*.62)*max;
    if(lenis)lenis.scrollTo(y,{duration:2,easing:function(t){return 1-Math.pow(1-t,4)}});else window.scrollTo({top:y,behavior:"smooth"});
  });
});

function initGL(){
  if(!window.THREE)return null;
  var T=THREE,renderer;
  try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:(devicePixelRatio||1)<1.5,alpha:true,powerPreference:"high-performance"})}catch(e){canvas.style.display="none";return null}
  var PRs=Math.min(devicePixelRatio||1,1.5);renderer.setPixelRatio(PRs);
  renderer.outputColorSpace=T.SRGBColorSpace;
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,100);cam.position.set(0,0.4,10.5);
  var world=new T.Group();scene.add(world);
  var rig=new T.Group();world.add(rig);
  var tilt=new T.Group();rig.add(tilt);tilt.rotation.x=.2;

  scene.add(new T.HemisphereLight(0xffffff,0xd9cfcf,1.25));
  var key=new T.PointLight(0xffffff,80,40);key.position.set(4,5,8);scene.add(key);
  var rim=new T.PointLight(0xff8a90,40,30);rim.position.set(-6,-2,5);scene.add(rim);

  var goldMat=new T.MeshStandardMaterial({color:0x1a1515,metalness:.55,roughness:.32});
  var thin=new T.MeshStandardMaterial({color:0xd8232a,metalness:.3,roughness:.35,emissive:0x5a0a10,emissiveIntensity:.7});

  /* the institute logo as a 3D gold medallion */
  var logo=new T.Group();world.add(logo);
  var coin=new T.Mesh(new T.CylinderGeometry(1.3,1.3,.3,48),goldMat);coin.rotation.x=PI/2;logo.add(coin);
  var ltex=new T.TextureLoader().load((window.IMG&&IMG.logo)||"img/logo.webp");ltex.colorSpace=T.SRGBColorSpace;ltex.anisotropy=8;
  var faceMat=new T.MeshBasicMaterial({map:ltex,transparent:true,color:0xffffff});
  var disc=new T.CircleGeometry(1.16,64);
  var bg1=new T.Mesh(disc,new T.MeshBasicMaterial({color:0xffffff}));bg1.position.z=.152;logo.add(bg1);
  var f1=new T.Mesh(disc,faceMat);f1.position.z=.154;logo.add(f1);
  var bg2=new T.Mesh(disc,new T.MeshBasicMaterial({color:0xffffff}));bg2.position.z=-.152;bg2.rotation.y=PI;logo.add(bg2);
  var f2=new T.Mesh(disc,faceMat);f2.position.z=-.154;f2.rotation.y=PI;logo.add(f2);
  [.15,-.15].forEach(function(z){var r=new T.Mesh(new T.TorusGeometry(1.24,.085,12,72),thin);r.position.z=z;logo.add(r)});
  var glow=new T.Sprite(new T.SpriteMaterial({map:radial(),color:0xffd391,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));
  glow.visible=false;
  function radial(){var c=document.createElement("canvas");c.width=c.height=128;var x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(255,225,160,.95)");g.addColorStop(.3,"rgba(255,200,120,.35)");g.addColorStop(1,"rgba(255,190,100,0)");x.fillStyle=g;x.fillRect(0,0,128,128);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

  /* thin gold rings around the logo */
  var rings=[];
  [[1.9,.016,thin,PI/2.2,.2,0,.2],[2.35,.012,thin,PI/2.8,-.5,0,-.16],[2.8,.014,thin,PI/2,.9,.4,.12]].forEach(function(a){
    var m=new T.Mesh(new T.TorusGeometry(a[0],a[1],8,96),a[2]);m.rotation.set(a[3],a[4],a[5]);logo.add(m);rings.push({m:m,s:a[6],ax:[a[3],a[4],a[5]]});
  });

  /* four institute plates on a ring */
  var keys=["eng","tourism","computer","art"],plates=[],PR=3.75,L=.92,H=1.85;
  var loader=new T.TextureLoader();
  keys.forEach(function(k,i){
    var tex=loader.load(window.KX_IMG[k]);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    var th=i*PI/2,g=new T.CylinderGeometry(PR,PR,H,28,1,true,th-L/2,L);
    var mat=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,transparent:true,color:0xb4adad});
    var tex2=tex.clone();tex2.colorSpace=T.SRGBColorSpace;tex2.wrapS=T.RepeatWrapping;tex2.repeat.x=-1;tex2.needsUpdate=true;
    var mat2=new T.MeshBasicMaterial({map:tex2,side:T.BackSide,transparent:true,color:0xb4adad});
    var m=new T.Mesh(g,mat),grp=new T.Group();grp.add(m);grp.add(new T.Mesh(g,mat2));
    var pts=[],a0=th-L/2,hh=H/2,SEG=24;
    for(var q=0;q<=SEG;q++){var a=a0+L*q/SEG;pts.push(new T.Vector3(PR*Math.sin(a),hh,PR*Math.cos(a)))}
    for(var q=SEG;q>=0;q--){var a=a0+L*q/SEG;pts.push(new T.Vector3(PR*Math.sin(a),-hh,PR*Math.cos(a)))}
    var edge=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x1a1515,transparent:true,opacity:.7}));grp.add(edge);
    tilt.add(grp);plates.push({g:grp,m:mat,m2:mat2,e:edge,th:th});
  });

  /* stars / dust */
  var N=0,pos=new Float32Array(N*3),col=new Float32Array(N*3),c1=new T.Color(0xfff0cf),c2=new T.Color(0xbcd0ff);
  for(var j=0;j<N;j++){var r=9+Math.random()*30,u=Math.random()*PI*2,v=Math.acos(2*Math.random()-1);pos[j*3]=r*Math.sin(v)*Math.cos(u);pos[j*3+1]=r*Math.cos(v)*.7;pos[j*3+2]=r*Math.sin(v)*Math.sin(u)-6;var cc=Math.random()<.5?c1:c2;col[j*3]=cc.r;col[j*3+1]=cc.g;col[j*3+2]=cc.b}
  var sg=new T.BufferGeometry();sg.setAttribute("position",new T.BufferAttribute(pos,3));sg.setAttribute("color",new T.BufferAttribute(col,3));
  var stars=new T.Points(sg,new T.PointsMaterial({size:.05,vertexColors:true,transparent:true,opacity:.7,sizeAttenuation:true,depthWrite:false}));

  var mx=0,my=0,smx=0,smy=0,clock=new T.Clock(),intro={v:0},baseS=.8,baseX=-1.9,mobile=false;
  addEventListener("pointermove",function(e){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1},{passive:true});
  function resize(){
    var w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;
    mobile=w<900;cam.fov=mobile?50:38;
    baseX=mobile?0:-1.9*Math.min(1,w/1440+.25);
    baseS=mobile?.72:Math.min(.86,w/1700+.1);
    cam.updateProjectionMatrix();
  }
  resize();addEventListener("resize",resize);

  var fa=0,fn=0;
  function render(S,P){
    var dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
    fa+=dt;fn++;if(fn>=45){var av=fa/fn;fa=0;fn=0;if(av>.026&&PRs>.8){PRs=Math.max(.75,PRs-.25);renderer.setPixelRatio(PRs);renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)}}
    smx+=(mx-smx)*.05;smy+=(my-smy)*.05;
    var e0=sm(P/SEG0),dv=S.dive;
    world.position.x=baseX*(1-e0);world.position.y=mobile?1.55*(1-e0):0;
    world.scale.setScalar((baseS+(1-baseS)*e0)*(.55+.45*intro.v));
    rig.rotation.y=S.yaw+Math.sin(t*.4)*.05*(1-dv)+smx*.2*(1-dv)+(1-intro.v)*-3.4;
    rig.rotation.x=smy*.08*(1-dv);tilt.rotation.x=.2*(1-dv);
    logo.rotation.y=Math.sin(t*.7)*.45+smx*.35+(1-intro.v)*PI*4;logo.rotation.x=smy*.2+Math.sin(t*.5)*.06;
    logo.position.y=Math.sin(t*1.1)*.06;
    rings.forEach(function(o,i){o.m.rotation.z=o.ax[2]+t*o.s;o.m.rotation.y=o.ax[1]+Math.sin(t*.3+i)*.12});
    glow.material.opacity=.7+Math.sin(t*1.6)*.12;
    plates.forEach(function(p,i){
      var on=i===S.act;
      p.m.color.lerp(on?new T.Color(0xffffff):new T.Color(0xb4adad),.1);p.m2.color.copy(p.m.color);
      p.e.material.opacity+=((on?.9:.25)-p.e.material.opacity)*.1;p.e.material.color.set(on?0xd8232a:0x1a1515);
      p.g.position.y=Math.sin(t*.8+i*1.7)*.07*(1-dv);
    });
    stars.rotation.y=t*.01+smx*.05;stars.rotation.x=smy*.03;
    var camZ=10.5-dv*(10.5-5.7);
    cam.position.set(smx*.35*(1-dv),(.4-smy*.2)*(1-dv),camZ);
    cam.lookAt(world.position.x*.25,world.position.y*.2,0);
    renderer.render(scene,cam);
  }
  return {render:render,intro:intro};
}
gl3=initGL()||{};

/* one loop: ease the scroll progress, update overlays, render */
(function tick(){
  requestAnimationFrame(tick);
  var now=performance.now(),dtp=Math.min(.25,(now-(tick.t||now))/1000);tick.t=now;Ps+=(Pt-Ps)*(1-Math.exp(-dtp*7));if(Math.abs(Pt-Ps)<.0002)Ps=Pt;
  var S=journey(Ps);applyDom(S,Ps);
  if(gl3.render&&heroVisible&&!(S.ov>.97)){var _t=performance.now();gl3.render(S,Ps);if(window.__rms)window.__rms.push(performance.now()-_t)}
})();

/* ---------- hero intro ---------- */
if(hasG){
  var tl=gsap.timeline({defaults:{ease:"power4.out"}});
  if(gl3.intro)tl.to(gl3.intro,{v:1,duration:2.4,ease:"power3.out"},0);
  tl.from(".hero h1 .w",{yPercent:120,opacity:0,rotate:4,duration:1.1,stagger:.09},.35)
    .from(".kick",{x:40,opacity:0,duration:.9},.2)
    .from(".lead",{y:30,opacity:0,duration:.9},.95)
    .from(".cta a",{y:26,opacity:0,duration:.8,stagger:.1},1.1)
    .from(".orbit-nav a",{y:30,opacity:0,duration:.8,stagger:.08},1.3)
    .from(".nav-in>*",{y:-30,opacity:0,duration:.8,stagger:.1},.3);
}else if(gl3.intro){gl3.intro.v=1}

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
    if(next){var dm=document.createElement("div");dm.className="panel-dim";p.appendChild(dm);gsap.to(p,{scale:.93,ease:"none",scrollTrigger:{trigger:next,start:"top 85%",end:"top 12%",scrub:true}});gsap.to(dm,{opacity:.6,ease:"none",scrollTrigger:{trigger:next,start:"top 85%",end:"top 12%",scrub:true}})}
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

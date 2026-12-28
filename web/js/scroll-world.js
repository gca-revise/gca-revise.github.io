// The scrolling world: a sky and silhouettes drawn in code, which change as you scroll down the page.
// Macbeth only so far: a storm on the heath, a castle at night, then Birnam Wood advancing at dawn.
// Used by world-scenes.js. With Reduce motion on, it only redraws when the page is scrolled.
const ScrollWorld = {
  NAMES: ["heath", "castle", "windows", "wood"],
  picture: (name) => `img/worlds/macbeth-s-${name}.webp`,
  start(host) {
    const c = host.querySelector("canvas"), body = host.querySelector(".sw-body"), trail = host.querySelector(".sw-trail");
    const x = c.getContext("2d");
    const still = Worlds.reduced();
    let W = 0, H = 0, D = 1, U = 1, P = null, flash = 0, next = 3, asked = false;
    const size = () => {
      const r = host.getBoundingClientRect();
      c.style.left = r.left + "px";
      c.style.width = r.width + "px";
      D = Math.min(window.devicePixelRatio || 1, 1.5);
      // Stop above the phone's tab bar, so the ground is not hidden behind it.
      const bar = document.querySelector(".nl-tabbar"), b = bar && bar.getBoundingClientRect();
      const under = b && b.top > window.innerHeight / 2 && b.width > window.innerWidth / 2 ? window.innerHeight - b.top : 0;
      c.style.height = window.innerHeight - under + "px";
      const w = c.clientWidth, h = c.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h; c.width = W * D; c.height = H * D; U = Math.min(W, H * 0.8) / 400;
    };
    // Gemini's silhouettes, coloured in here. tint() keeps one coloured copy of each.
    const art = {}, tinted = {};
    ScrollWorld.NAMES.forEach((name) => { art[name] = new Image(); art[name].onload = () => ask(); art[name].src = ScrollWorld.picture(name); });
    const tint = (name, colour) => {
      const key = name + colour, img = art[name];
      if (!tinted[key]) {
        if (!img.naturalWidth) return null;
        const o = document.createElement("canvas");
        o.width = img.naturalWidth; o.height = img.naturalHeight;
        const g = o.getContext("2d");
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = colour;
        g.fillRect(0, 0, o.width, o.height);
        tinted[key] = o;
      }
      return tinted[key];
    };
    // Draws a picture w wide, centred on cx, with the point "foot" of its height (0 to 1) at y.
    const put = (name, colour, cx, y, w, foot) => {
      const pic = tint(name, colour);
      if (!pic) return;
      const h = (w * pic.height) / pic.width;
      x.drawImage(pic, cx - w / 2, y - h * foot, w, h);
    };
    // 0 at the top of the page, 1 by the last quote (the practice cards below stay at dawn).
    const where = () => {
      const top = trail.getBoundingClientRect().top + window.scrollY, far = top + trail.offsetHeight - window.innerHeight;
      return far > 0 ? Math.max(0, Math.min(1, window.scrollY / far)) : 0;
    };
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const stars=Array.from({length:140},()=>[rnd(),rnd()*.6,rnd()*1.5+.3,rnd()*6]);
    const drops=Array.from({length:150},()=>[rnd(),rnd(),.6+rnd()*.6]);
    const ridge=n=>{let v=.5;return Array.from({length:n+1},()=>(v=Math.max(0,Math.min(1,v+(rnd()-.5)*.55))))};
    const R1=ridge(14),R2=ridge(11),R3=ridge(9);
        const clamp=v=>Math.max(0,Math.min(1,v)),sm=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    // sky keyframes: progress, top, middle, horizon
    const SKY=[[0,'#151a2e','#3b3f63','#7d7190'],[.22,'#10142a','#343a5c','#6d7b74'],[.42,'#060a1e','#152046','#3a3f6e'],[.58,'#12060f','#4a0f1e','#a8332a'],[.74,'#1b1330','#7a3550','#e58a4e'],[1,'#27365c','#c46a5a','#f6c77a']];
    function sky(p){let i=0;while(i<SKY.length-2&&p>SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],t=clamp((p-a[0])/(b[0]-a[0]));return [1,2,3].map(k=>{const A=rgb(a[k]),B=rgb(b[k]);return `rgb(${A.map((v,j)=>mix(v,B[j],t)|0)})`})}
    function land(r,base,amp,col){x.fillStyle=col;x.beginPath();x.moveTo(-10,H+10);const n=r.length-1;for(let i=0;i<=n;i++){const px=i/n*(W+20)-10,py=base-r[i]*amp;if(!i)x.lineTo(px,py);else{const qx=(i-.5)/n*(W+20)-10;x.bezierCurveTo(qx,base-r[i-1]*amp,qx,py,px,py)}}x.lineTo(W+10,H+10);x.fill()}
    function glow(px,py,r,col){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
    function poly(pts){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()}
    function dagger(px,py,s,a){x.save();x.globalAlpha=a;glow(px,py,120*s,'rgba(190,215,255,.35)');x.translate(px,py);x.rotate(Math.PI-.55);x.scale(s,s);const g=x.createLinearGradient(-8,0,8,0);g.addColorStop(0,'#8d9ab4');g.addColorStop(.5,'#f3f7ff');g.addColorStop(1,'#6b7690');x.fillStyle=g;poly([[0,-92],[8,-66],[6,18],[-6,18],[-8,-66]]);x.fillStyle='#c9a35a';poly([[-24,18],[24,18],[18,27],[-18,27]]);x.fillRect(-5,27,10,34);x.beginPath();x.arc(0,66,7,0,7);x.fill();x.fillStyle='rgba(150,10,20,.85)';poly([[0,-92],[8,-66],[6,-40],[1,-52],[-2,-34],[-8,-66]]);x.restore()}
    const draw = (ms) => {
      asked = false;
      if (!c.isConnected) return stop();
      size();
      const t = still ? 0 : ms / 1000, target = where();
      P = P === null || still ? target : P + (target - P) * 0.09;
      const p = P;
     x.setTransform(D,0,0,D,0,0);const S=sky(p);const g=x.createLinearGradient(0,0,0,H*.82);g.addColorStop(0,S[0]);g.addColorStop(.6,S[1]);g.addColorStop(1,S[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
     const night=sm(.2,.4,p)*(1-sm(.66,.82,p));
     x.fillStyle='#fff';stars.forEach(([a,b,r,f])=>{x.globalAlpha=night*(still?.8:.5+.5*Math.sin(t*1.5+f));x.fillRect(a*W,b*H-p*60,r,r)});x.globalAlpha=1;
     // moon sinks, sun rises
     const my=H*mix(.5,.14,sm(.18,.45,p))+H*.6*sm(.6,.85,p),mx=W*mix(.8,.68,p);
     if(p<.86){glow(mx,my,90*U,'rgba(230,230,255,.35)');x.fillStyle=p>.52&&p<.7?'#e88a6c':'#eceafa';x.beginPath();x.arc(mx,my,26*U,0,7);x.fill()}
     const sun=sm(.72,1,p);if(sun){const sy=H*mix(.92,.42,sun);glow(W*.5,sy,300*U,'rgba(255,200,120,.55)');x.fillStyle='#ffe0a3';x.beginPath();x.arc(W*.5,sy,44*U,0,7);x.fill()}
     // clouds
     for(let i=0;i<7;i++){const cx=((i*.23+(still?0:t*.006*(1+i%3)))%1.4-.2)*W,cy=H*(.08+(i%4)*.09)-p*H*.15;x.save();x.translate(cx,cy);x.scale(3.4,1);glow(0,0,44*U,`rgba(20,16,36,${.55-.3*sun})`);x.restore()}
     land(R1,H*(.66-.05*sm(0,1,p)),H*.16,'rgba(30,27,52,.72)');
     land(R2,H*(.74-.03*sm(0,.5,p)),H*.11,'rgba(20,18,36,.92)');
     // castle: far on the horizon, close up, then high on Dunsinane
     const near=sm(.22,.56,p),away=sm(.66,.84,p),cs=U*mix(mix(.28,1.12,near),.62,away),cy=mix(mix(H*.66,H*.8,near),H*.62,away),ca=sm(.14,.3,p);
     if(ca){const cw=520*cs,cx=W*mix(mix(.72,.5,near),.5,away),lit=sm(.3,.6,p)*(1-sm(.9,1,p));x.globalAlpha=ca;glow(cx,cy-cw*.12,cw*.55,"rgba(190,140,190,.3)");put("castle","#0a0713",cx,cy,cw,.7);
       if(lit>0){x.globalAlpha=ca*lit*.85;x.shadowColor="rgba(255,160,60,.8)";x.shadowBlur=6;put("windows","#ffcf7a",cx,cy,cw,.7);x.shadowBlur=0}x.globalAlpha=1}
     land(R3,H*(.86+.02*sm(.6,.8,p)),H*.08,'#0d0b17');
     // the heath: the witches round their cauldron slide past as you leave
     const gone=sm(.14,.34,p);if(gone<1){const hw=Math.max(W,Math.min(H*1.05,W*1.7))*(1+gone*.6),hh=hw*617/1099,base=H+gone*H*.45;
       x.globalAlpha=1-sm(.55,1,gone);const gy=base-hh*.27;glow(W/2,base-hh*.32,hw*.42,'rgba(160,150,215,.42)');glow(W/2,gy,hw*.2,'rgba(110,255,150,.4)');put("heath","#09070f",W/2,base,hw,1);
       x.fillStyle='#8dffab';x.beginPath();x.ellipse(W/2,gy,hw*.045,hw*.007,0,0,7);x.fill();
       if(!still)for(let i=0;i<12;i++){const k=(t*.25+i/12)%1;x.fillStyle=`rgba(150,255,170,${.4*(1-k)})`;x.beginPath();x.arc(W/2+Math.sin(i*2+t)*hw*.035*(.4+k),gy-k*hw*.16,(.004+k*.012)*hw,0,7);x.fill()}
       x.globalAlpha=1}
     // the dagger
     const da=sm(.5,.56,p)*(1-sm(.63,.69,p));if(da)dagger(W*.5,H*.4+(still?0:Math.sin(t*1.4)*10),U*1.15,da);
     // Birnam Wood: two ranks of the army, marching opposite ways, rise towards the castle
     const wood=sm(.66,.97,p);if(wood){const tw=Math.max(520*U,W*.75);
       [["#1c2829",.74,.86,1],["#0a1112",1,1,-1]].forEach(([colour,size,at,way],row)=>{const w=tw*size,y=H*at+(1-wood)*H*(.3+row*.1)+H*.02+(still?0:Math.sin(t*2.2+row*2)*2);
         const shift=(((way*wood*W*.5+row*w*.4)%w)+w)%w;
         for(let cx=shift-w/2;cx-w/2<W;cx+=w-2)put("wood",colour,cx,y,w,1);
         x.fillStyle=colour;x.fillRect(0,y-1,W,H-y+2)})}
     // mist
     for(let i=0;i<5;i++){const mxx=((i*.29+(still?0:t*.012*(i%2?1:-1)))%1.4+1.4)%1.4-.2;x.save();x.translate(mxx*W,H*(.8+(i%3)*.06));x.scale(4,1);glow(0,0,60*U,`rgba(170,170,200,${.16*(1-night*.3)})`);x.restore()}
     // rain and lightning on the heath
     const rain=1-sm(.12,.3,p);if(rain&&!still){x.strokeStyle=`rgba(200,210,240,${.35*rain})`;x.lineWidth=1;x.beginPath();drops.forEach(([a,b,v])=>{const yy=((b+t*v*1.3)%1)*H,xx=((a+1-(t*v*.25)%1)%1)*W;x.moveTo(xx,yy);x.lineTo(xx-4,yy+16*v)});x.stroke();
      if(t>next){flash=1;next=t+4+Math.random()*5}if(flash>.01){x.fillStyle=`rgba(225,230,255,${flash*.35*rain})`;x.fillRect(0,0,W,H);flash*=.86}}
      if (!still) ask();
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };
    const stop = () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
  },
};

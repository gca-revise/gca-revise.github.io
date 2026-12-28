// The scrolling world: a sky and silhouettes drawn in code, which change as you scroll down the page.
// Macbeth only so far: a storm on the heath, a castle at night, then Birnam Wood advancing at dawn.
// Used by world-scenes.js. With Reduce motion on, it only redraws when the page is scrolled.
const ScrollWorld = {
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
      const w = c.clientWidth, h = c.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h; c.width = W * D; c.height = H * D; U = Math.min(W, H * 0.8) / 400;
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
    const trees=Array.from({length:110},(_,i)=>({x:rnd(),row:i%3,h:.7+rnd()*.6,d:rnd()}));
    const clamp=v=>Math.max(0,Math.min(1,v)),sm=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    // sky keyframes: progress, top, middle, horizon
    const SKY=[[0,'#151a2e','#3b3f63','#7d7190'],[.22,'#10142a','#343a5c','#6d7b74'],[.42,'#060a1e','#152046','#3a3f6e'],[.58,'#12060f','#4a0f1e','#a8332a'],[.74,'#1b1330','#7a3550','#e58a4e'],[1,'#27365c','#c46a5a','#f6c77a']];
    function sky(p){let i=0;while(i<SKY.length-2&&p>SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],t=clamp((p-a[0])/(b[0]-a[0]));return [1,2,3].map(k=>{const A=rgb(a[k]),B=rgb(b[k]);return `rgb(${A.map((v,j)=>mix(v,B[j],t)|0)})`})}
    function land(r,base,amp,col){x.fillStyle=col;x.beginPath();x.moveTo(-10,H+10);const n=r.length-1;for(let i=0;i<=n;i++){const px=i/n*(W+20)-10,py=base-r[i]*amp;if(!i)x.lineTo(px,py);else{const qx=(i-.5)/n*(W+20)-10;x.bezierCurveTo(qx,base-r[i-1]*amp,qx,py,px,py)}}x.lineTo(W+10,H+10);x.fill()}
    function glow(px,py,r,col){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
    function poly(pts){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()}
    function stone(px,py,w,h,l){x.beginPath();x.moveTo(px-w/2,py);x.quadraticCurveTo(px-w*.55+l,py-h*.8,px-w*.18+l,py-h);x.quadraticCurveTo(px+w*.3+l,py-h*1.04,px+w*.42+l,py-h*.8);x.quadraticCurveTo(px+w*.55,py-h*.4,px+w/2,py);x.fill()}
    function witch(px,py,s,f,t){const b=still?0:Math.sin(t*1.3+f)*2*s;x.save();x.translate(px,py);x.scale(f<3?1:-1,1);x.fillStyle='#07060c';x.beginPath();x.moveTo(-20*s,0);x.quadraticCurveTo(-16*s,-44*s,-2*s,-58*s+b);x.quadraticCurveTo(10*s,-66*s+b,17*s,-52*s+b);x.lineTo(25*s,-46*s+b);x.lineTo(15*s,-43*s+b);x.lineTo(33*s,-34*s+b);x.lineTo(13*s,-32*s);x.quadraticCurveTo(20*s,-12*s,18*s,0);x.fill();x.restore()}
    function castle(cx,base,s,lit){x.save();x.translate(cx,base);x.scale(s,s);x.fillStyle='#0a0713';
     poly([[-190,60],[-150,10],[-112,-4],[-90,-26],[96,-24],[128,2],[160,14],[200,60]]);
     const tower=(tx,w,h,roof)=>{x.fillRect(tx-w/2,-h,w,h);x.fillRect(tx-w/2-4,-h-8,w+8,10);for(let i=0;i<4;i++)x.fillRect(tx-w/2-4+i*(w+8)/3.6,-h-16,(w+8)/7,10);if(roof)poly([[tx-w/2,-h-8],[tx,-h-8-roof],[tx+w/2,-h-8]])};
     tower(-80,36,118,44);tower(78,42,132,0);tower(-30,28,150,52);tower(30,58,104,34);x.fillRect(-80,-78,160,60);for(let i=0;i<11;i++)x.fillRect(-72+i*14,-86,8,9);
     const win=[[-80,-90],[-30,-122],[-30,-94],[22,-78],[42,-78],[78,-106],[78,-78],[-52,-50],[55,-50]];
     win.forEach(([a,b],i)=>{if(lit*win.length>i){glow(a,b,17,'rgba(255,170,70,.45)');x.fillStyle='#ffcf7a';x.beginPath();x.arc(a,b-3,3.4,Math.PI,0);x.fillRect(a-3.4,b-3,6.8,10);x.fill()}});
     x.fillStyle='#1d0f10';x.beginPath();x.arc(0,-40,15,Math.PI,0);x.fillRect(-15,-40,30,22);x.fill();x.restore()}
    function dagger(px,py,s,a){x.save();x.globalAlpha=a;glow(px,py,120*s,'rgba(190,215,255,.35)');x.translate(px,py);x.rotate(Math.PI-.55);x.scale(s,s);const g=x.createLinearGradient(-8,0,8,0);g.addColorStop(0,'#8d9ab4');g.addColorStop(.5,'#f3f7ff');g.addColorStop(1,'#6b7690');x.fillStyle=g;poly([[0,-92],[8,-66],[6,18],[-6,18],[-8,-66]]);x.fillStyle='#c9a35a';poly([[-24,18],[24,18],[18,27],[-18,27]]);x.fillRect(-5,27,10,34);x.beginPath();x.arc(0,66,7,0,7);x.fill();x.fillStyle='rgba(150,10,20,.85)';poly([[0,-92],[8,-66],[6,-40],[1,-52],[-2,-34],[-8,-66]]);x.restore()}
    function fir(px,py,h,col){x.fillStyle=col;x.fillRect(px-h*.025,py-h*.15,h*.05,h*.17);for(let i=0;i<5;i++){const y=py-h*.1-i*h*.17,w=h*(.27-i*.042);poly([[px-w,y],[px,y-h*.27],[px+w,y],[px+w*.3,y-h*.04],[px,y+h*.02],[px-w*.4,y-h*.03]])}}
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
     const near=sm(.22,.56,p),away=sm(.66,.84,p),cs=U*mix(mix(.28,1.12,near),.62,away),cy=mix(mix(H*.66,H*.83,near),H*.62,away),ca=sm(.14,.3,p);
     if(ca){x.globalAlpha=ca;castle(W*mix(mix(.72,.5,near),.5,away),cy,cs,sm(.3,.6,p)*(1-sm(.9,1,p)));x.globalAlpha=1}
     land(R3,H*(.86+.02*sm(.6,.8,p)),H*.08,'#0d0b17');
     // heath: stones, witches, cauldron slide past
     const gone=sm(.14,.34,p);if(gone<1){const yy=H*.88+gone*H*.45,sp=1+gone*.9;x.save();x.translate(W/2,yy);x.scale(sp,sp);x.globalAlpha=1-sm(.55,1,gone);
      x.fillStyle='#120f20';[[-.46,44,120,8],[-.34,30,78,-6],[.34,34,96,6],[.47,50,140,-10]].forEach(([a,w,h,l])=>stone(a*W/sp+a*gone*120,10,w*U,h*U,l*U));
      glow(0,-18*U,120*U,'rgba(110,255,150,.33)');witch(-74*U,8,1.15*U,0,t);witch(78*U,6,1.2*U,3.4,t);witch(10*U,-22*U,1*U,1.7,t);
      x.fillStyle='#06050a';x.beginPath();x.ellipse(0,-10*U,34*U,25*U,0,0,7);x.fill();x.fillStyle='#8dffab';x.beginPath();x.ellipse(0,-31*U,28*U,6*U,0,0,7);x.fill();
      if(!still)for(let i=0;i<12;i++){const k=(t*.25+i/12)%1;x.fillStyle=`rgba(150,255,170,${.4*(1-k)})`;x.beginPath();x.arc(Math.sin(i*2+t)*22*U*(.4+k),-34*U-k*110*U,(3+k*9)*U,0,7);x.fill()}
      x.restore();x.globalAlpha=1}
     // the dagger
     const da=sm(.5,.56,p)*(1-sm(.63,.69,p));if(da)dagger(W*.5,H*.4+(still?0:Math.sin(t*1.4)*10),U*1.15,da);
     // Birnam Wood closes in on the castle
     const wood=sm(.66,.97,p);if(wood)trees.forEach(tr=>{const row=tr.row,side=tr.x<.5?-1:1,open=(1-wood)*.75;const px=tr.x*W+side*open*W,py=H*(.8+row*.085)+(1-wood)*H*.2-wood*H*.035*(2-row)+(still?0:Math.sin(t*2+tr.d*9)*1.5);
      const gap=1-clamp(1-Math.abs(tr.x-.5)*3.2);fir(px,py,(60+row*34)*U*tr.h*(.45+.55*gap),['#1d2b2c','#132021','#0a1314'][row])});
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

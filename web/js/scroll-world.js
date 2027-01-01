// The scrolling worlds: a sky drawn in code with Gemini's silhouettes, changing as you scroll down the page.
// Macbeth: a storm on the heath, the castle at night, then Birnam Wood advancing at dawn.
// Jekyll and Hyde: the by-street in fog, Carew and Hyde by the river under a full moon, then the laboratory.
// An Inspector Calls: the dining room, the Inspector arriving at the Birlings' house, the doorbell, then the works of Brumley.
// Frankenstein: the ship in the ice, the garret in a storm, then the Alps. Power and Conflict: the
// broken statue, the Light Brigade, then the poppies.
// Used by world-scenes.js. With Reduce motion on, it only redraws when the page is scrolled.
const clamp = (v) => Math.max(0, Math.min(1, v));
const sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;

const ScrollWorld = {
  SCENES: {
    macbeth: {
      objects: ["daggers"],
      names: ["heath", "castle", "windows", "wood"],
      // sky keyframes: progress, top, middle, horizon
      sky: [[0,"#151a2e","#3b3f63","#7d7190"],[.22,"#10142a","#343a5c","#6d7b74"],[.42,"#060a1e","#152046","#3a3f6e"],[.58,"#12060f","#4a0f1e","#a8332a"],[.74,"#1b1330","#7a3550","#e58a4e"],[1,"#27365c","#c46a5a","#f6c77a"]],
      night: (p) => sm(.2,.4,p) * (1 - sm(.66,.82,p)),
      paint(g) {
        const { x, W, H, U, p, t, still, night, glow, put, thing, poly, land, clouds, mist, R1, R2, R3, drops, storm } = g;
        // moon sinks, sun rises
        const my=H*mix(.5,.14,sm(.18,.45,p))+H*.6*sm(.6,.85,p),mx=W*mix(.8,.68,p);
        if(p<.86){glow(mx,my,90*U,'rgba(230,230,255,.35)');x.fillStyle=p>.52&&p<.7?'#e88a6c':'#eceafa';x.beginPath();x.arc(mx,my,26*U,0,7);x.fill()}
        const sun=sm(.72,1,p);if(sun){const sy=H*mix(.92,.42,sun);glow(W*.5,sy,300*U,'rgba(255,200,120,.55)');x.fillStyle='#ffe0a3';x.beginPath();x.arc(W*.5,sy,44*U,0,7);x.fill()}
        const sunny = sm(.72,1,p); clouds(sunny, "20,16,36");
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
        const da=sm(.5,.56,p)*(1-sm(.63,.69,p));if(da){const dy=H*.36+(still?0:Math.sin(t*1.4)*10);x.globalAlpha=da;glow(W*.5,dy,138*U,"rgba(190,215,255,.35)");x.globalAlpha=1;thing("daggers",W*.5,dy,U*210,Math.PI-.55,da)}
        // Birnam Wood: two ranks of the army, marching opposite ways, rise towards the castle
        const wood=sm(.66,.97,p);if(wood){const tw=Math.max(520*U,W*.75);
          [["#1c2829",.74,.86,1],["#0a1112",1,1,-1]].forEach(([colour,size,at,way],row)=>{const w=tw*size,y=H*at+(1-wood)*H*(.3+row*.1)+H*.02+(still?0:Math.sin(t*2.2+row*2)*2);
            const shift=(((way*wood*W*.5+row*w*.4)%w)+w)%w;
            for(let cx=shift-w/2;cx-w/2<W;cx+=w-2)put("wood",colour,cx,y,w,1);
            x.fillStyle=colour;x.fillRect(0,y-1,W,H-y+2)})}
        mist(.16*(1-night*.3), "170,170,200");
        storm(1-sm(.12,.3,p));
      },
    },
    "jekyll-hyde": {
      objects: ["cane"],
      names: ["street", "streetlit", "london", "londonlit", "lab", "carew", "carewlit"],
      sky: [[0,"#14161c","#2f3334","#75714c"],[.22,"#10131d","#262d3c","#5f6258"],[.42,"#070b18","#17213f","#48557a"],[.62,"#090a14","#1d1a33","#4f3550"],[.8,"#081512","#14362c","#4c7a50"],[1,"#2a2c45","#8a5a5e","#e3ab7c"]],
      night: (p) => sm(.24,.42,p) * (1 - sm(.7,.88,p)),
      paint(g) {
        const { x, W, H, U, p, t, still, night, glow, put, pic, thing, clouds, mist } = g;
        const flicker = still ? 1 : .9 + .06 * Math.sin(t * 7) + .04 * Math.sin(t * 17);
        // a full moon climbs over the city, then sinks before dawn
        const up = sm(.2,.5,p), down = sm(.7,.9,p), mx = W * .74, my = H * mix(.46,.17,up) + H * .7 * down;
        if (up && down < 1) { x.globalAlpha = up; glow(mx,my,120*U,"rgba(225,230,255,.4)"); x.fillStyle = "#eeecf6"; x.beginPath(); x.arc(mx,my,34*U,0,7); x.fill(); x.globalAlpha = 1; }
        const dawn = sm(.8,1,p);
        if (dawn) glow(W*.5, H*mix(.9,.6,dawn), 320*U, "rgba(255,190,130,.5)");
        clouds(dawn, "16,18,24");
        // London: far off behind the street, close for the middle of the book, then seen past the laboratory
        const near = sm(.2,.52,p), away = sm(.66,.86,p);
        // the lane by the river, where London steps back
        const lane = sm(.3,.42,p) * (1 - sm(.58,.68,p));
        const lw = Math.max(W, 620*U) * mix(mix(.75,1.3,near),.9,away), base = mix(mix(H*.8,H*1.02,near),H*.78,away);
        const colour = near > .5 && away < .5 ? "#0a0b15" : "#161826";
        [-1,0,1].forEach((i) => {
          const cx = W/2 + i*(lw-2);
          if (cx - lw/2 > W || cx + lw/2 < 0) return;
          put("london", colour, cx, base, lw, .86);
          x.globalAlpha = sm(.2,.45,p) * (1 - dawn) * (.65 - .45*away) * (1 - .7*lane);
          put("londonlit", "#ffcf7a", cx, base, lw, .86);
          x.globalAlpha = 1;
        });
        const h = (lw * 617) / 1099, floor = base + h * .13;
        x.fillStyle = colour; x.fillRect(0, floor, W, Math.max(0, H - floor));
        // the by-street, with its lamp and door, slides past as you leave
        const gone = sm(.16,.36,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.05, W*1.28)) * (1 + gone*.6), sh = (w*617)/1099, b = H + gone*H*.45;
          const left = W/2 - w/2, lampX = left + w*.167, lampY = b - sh*.76;
          x.globalAlpha = 1 - sm(.55,1,gone);
          glow(W/2, b - sh*.3, w*.5, "rgba(190,185,130,.34)");
          glow(lampX, lampY, w*.22, `rgba(255,196,100,${.6*flicker})`);
          put("street", "#08080c", W/2, b, w, 1);
          put("streetlit", "#ffc870", W/2, b, w, 1);
          x.fillStyle = `rgba(255,214,140,${.85*flicker})`; x.beginPath(); x.ellipse(lampX, lampY, w*.011, w*.018, 0, 0, 7); x.fill();
          x.globalAlpha = 1;
        }
        // Sir Danvers Carew, as the maid saw it from her window by the light of the full moon
        const come = sm(.3,.42,p), leave = sm(.58,.68,p);
        if (come && leave < 1) {
          const w = Math.max(W, Math.min(H*1.4, W*1.97)), sh = (w*619)/1101, b = H + (1-come)*H*.4 + leave*H*.5;
          const left = W/2 - w * (w > W*1.3 ? .42 : .5), at = (px, py) => [left + (w*px)/1101, b - sh + (w*py)/1101];
          x.globalAlpha = come * (1 - sm(.6,1,leave));
          glow(...at(520,440), w*.4, "rgba(190,200,245,.6)");
          x.fillStyle = "#07080f"; x.fillRect(0, b - sh*.08, W, H);
          put("carew", "#07080f", left + w/2, b, w, 1);
          glow(...at(268,265), w*.1, `rgba(255,196,100,${.55*flicker})`);
          put("carewlit", "#ffc870", left + w/2, b, w, 1);
          glow(...at(705,288), w*.09, `rgba(255,196,100,${.8*flicker})`);
          x.globalAlpha = 1;
        }
        // then the stick, broken in two
        const cane = sm(.57,.62,p) * (1 - sm(.68,.74,p));
        if (cane) {
          x.globalAlpha = cane; glow(W*.5, H*.36, 130*U, "rgba(255,220,180,.35)"); x.globalAlpha = 1;
          thing("cane", W*.5, H*.36, U*190, still ? 0 : Math.sin(t*1.2)*.06, cane);
        }
        // the laboratory rises into view, its glass glowing green
        const lab = sm(.68,.95,p), art = pic("lab");
        if (lab && art) {
          const w = Math.max(W, Math.min(H*1.05, W*1.12)), sh = (w*art.height)/art.width, b = H + (1-lab)*H*.5, top = b - sh;
          x.globalAlpha = sm(0,.4,lab);
          // a haze between the room and the city, so the bench stands out
          const haze = x.createLinearGradient(0, top - sh*.2, 0, top + sh*.5);
          haze.addColorStop(0, "rgba(40,80,62,0)"); haze.addColorStop(1, "rgba(62,108,82,.9)");
          x.fillStyle = haze; x.fillRect(0, top - sh*.2, W, H);
          glow(W/2, top + sh*.62, w*.44, `rgba(120,255,160,${.42*flicker})`);
          glow(W/2 - w/2 + w*.82, top + sh*.52, w*.16, "rgba(200,220,255,.4)");
          put("lab", "#07090c", W/2, b, w, 1);
          x.fillStyle = "#07090c"; x.fillRect(0, top + sh*.82, W, H);
          if (!still) for (let i = 0; i < 14; i++) {
            const k = (t*.18 + i/14) % 1;
            x.fillStyle = `rgba(160,255,180,${.35*(1-k)})`; x.beginPath();
            x.arc(W/2 + Math.sin(i*2.4 + t)*w*.02 + (i%5 - 2)*w*.05, top + sh*.55 - k*sh*.45, (.003 + k*.008)*w, 0, 7); x.fill();
          }
          x.globalAlpha = 1;
        }
        // London fog, thickest in the street
        mist(.3 - .14*sm(.2,.5,p), p < .66 ? "190,188,150" : "150,200,170");
        mist(.18*(1 - sm(.15,.4,p)), "190,188,150", -.18);
      },
    },
    inspector: {
      objects: ["photo", "ring", "phone"],
      names: ["dining", "town", "townlit", "door", "mansion", "mansionlit", "stander"],
      // Priestley's lighting: "pink and intimate until the Inspector arrives, and then it should be brighter and harder".
      // The doorbell rings as the light changes. Then the Birling works smoking by day, and the fire he warns of.
      sky: [[0,"#2b121c","#6b2f42","#c0707a"],[.2,"#2a1220","#6a2c48","#b8687c"],[.3,"#0d1020","#232a47","#6a4a58"],[.355,"#0d1020","#232a47","#6a4a58"],[.39,"#333b4a","#8792a6","#f4f7fc"],[.6,"#2d3442","#717c90","#dde3ec"],[.72,"#3f4756","#7f8898","#cfd2d4"],[.82,"#474957","#8c858a","#d6b99c"],[.91,"#2a1218","#6a2418","#d06a2a"],[1,"#1a0705","#7c2012","#f2933e"]],
      night: (p) => sm(.2,.28,p) * (1 - sm(.34,.37,p)),
      cue: { at: .375, sound: "bell", label: "Ring the bell" },
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, thing, clouds, mist } = g;
        const flicker = still ? 1 : .9 + .06 * Math.sin(t * 6) + .04 * Math.sin(t * 15);
        const hover = (speed) => (still ? 0 : Math.sin(t*speed)*9);
        // Brumley by day once he has gone, the factory chimneys smoking, until the sky catches fire
        const out = sm(.62,.74,p), fire = sm(.86,.98,p);
        if (out) {
          const w = Math.max(W, 700*U) * mix(.85,1.1,sm(.62,1,p)), base = H*mix(1.25,1,out);
          x.globalAlpha = out;
          const h = (w*617)/1099, lamps = sm(.82,.92,p);
          [-1,0,1].forEach((i) => {
            // a phone looks at the mill end of the picture, where the chimneys are
            const cx = W/2 + (W < H ? w*.22 : 0) + i*(w-2);
            if (cx - w/2 > W || cx + w/2 < 0) return;
            // smoke from the factory chimneys (where each one stands in the picture)
            [[.052,.396],[.106,.289],[.375,.378],[.896,.401]].forEach(([a,c], n) => {
              for (let j = 0; j < 10; j++) {
                const k = ((still ? 0 : t*.07) + j/10 + n*.23) % 1;
                const sx = cx - w/2 + a*w + k*k*w*.11 + Math.sin(k*9 + n)*w*.006, sy = base - h*.86 + c*h - k*h*.42;
                glow(sx, sy, w*(.012 + k*.05), `rgba(52,50,58,${out*.8*(1-k)})`);
              }
            });
            put("town", "#0b0a12", cx, base, w, .86);
            x.globalAlpha = out * lamps * .6; put("townlit", "#ffc978", cx, base, w, .86); x.globalAlpha = out;
          });
          const floor = base + ((w*617)/1099)*.13;
          x.fillStyle = "#0b0a12"; x.fillRect(0, floor, W, Math.max(0, H - floor));
          x.globalAlpha = 1;
          clouds(fire, "20,14,20");
        }
        // the dining room: champagne, candles and a warm pink light
        const gone = sm(.12,.22,p), room = pic("dining");
        if (gone < 1 && room) {
          const w = Math.max(W, Math.min(H*1.05, W*1.12)) * (1 + gone*.5), b = H + gone*H*.5;
          const size = Math.min(w, H*1.05), high = (size*room.height)/room.width;
          x.globalAlpha = 1 - sm(.5,1,gone);
          glow(W/2, b - high*.38, size*.6, `rgba(255,190,150,${.55*flicker})`);
          x.fillStyle = "#14070c"; x.fillRect(0, b - high*.12, W, H);
          put("dining", "#14070c", W/2, b, size, 1);
          [-.077, .063].forEach((at) => { glow(W/2 + size*at, b - high*.5, size*.025, `rgba(255,214,130,${.95*flicker})`); });
          x.globalAlpha = 1;
        }
        // the Inspector arrives: out of the fog into the lamplight at the Birlings' gates, where he stands
        // while his shadow climbs the front of the mansion. Nothing walks, so nothing can seem to go backwards.
        const come = sm(.13,.2,p), leave = sm(.355,.385,p), front = pic("mansion"), him = pic("stander");
        if (come && leave < 1 && front && him) {
          const w = Math.max(W, Math.min(H*1.5, W*1.6)), k = w/1101, sh = 619*k, b = H + (1-come)*H*.4;
          const left = Math.max(W - w, Math.min(0, W*.5 - 500*k)), at = (px, py) => [left + px*k, b - sh + py*k];
          const shape = (height) => (height*k*him.width)/him.height;
          x.globalAlpha = come * (1 - leave);
          glow(...at(780,380), w*.38, "rgba(190,150,190,.55)");
          x.fillStyle = "#0b0910"; x.fillRect(0, b - sh*.12, W, H);
          put("mansion", "#0b0910", left + w/2, b, w, 1);
          put("mansionlit", "#f2b779", left + w/2, b, w, 1);
          glow(...at(52,348), w*.17, `rgba(255,196,100,${.85*flicker})`);
          glow(...at(780,403), w*.05, `rgba(255,214,140,${.8*flicker})`);
          // his shadow, thrown by the lamp behind him, growing up the front of the house
          const grow = sm(.24,.345,p);
          if (grow) {
            const tall = mix(200, 390, grow), [sx, sy] = at(mix(520, 770, grow), 530);
            x.globalAlpha = come * (1 - leave) * .74 * clamp(grow*3);
            x.filter = "blur(2px)";
            put("stander", "#000000", sx, sy, shape(tall), 1);
            x.filter = "none";
            x.globalAlpha = come * (1 - leave);
          }
          const seen = sm(.17,.24,p), [hx, hy] = at(235, 578);
          glow(hx, hy - 125*k, 170*k, `rgba(255,214,150,${.75*seen})`);
          x.globalAlpha = come * (1 - leave) * seen;
          x.shadowColor = "rgba(255,214,160,.95)"; x.shadowBlur = 7;
          put("stander", "#030206", hx, hy, shape(225), 1);
          x.shadowBlur = 0;
          // the fog he steps out of, thinning to a low drift
          const fog = (1 - .75*sm(.18,.28,p)) * come * (1 - leave);
          x.globalAlpha = 1;
          [[150,470,150],[290,420,130],[230,560,170],[60,540,140],[400,550,130]].forEach(([fx, fy, r], i) => {
            const [cx, cy] = at(fx + (still ? 0 : Math.sin(t*.4 + i*2)*22), fy);
            glow(cx, cy, r*k, `rgba(196,190,205,${.6*fog})`);
          });
        }
        // the bell: the Inspector is in the doorway, the family around him, and the light is hard and white
        const inside = sm(.36,.4,p) * (1 - sm(.62,.7,p)), art = pic("door");
        if (inside && art) {
          const w = Math.max(W, Math.min(H*1.15, W*1.2)), sh = (w*art.height)/art.width, b = H, top = b - sh;
          x.globalAlpha = inside;
          const haze = x.createLinearGradient(0, top - sh*.3, 0, top + sh*.6);
          haze.addColorStop(0, "rgba(226,233,244,0)"); haze.addColorStop(1, "rgba(236,242,250,.92)");
          x.fillStyle = haze; x.fillRect(0, top - sh*.3, W, H);
          glow(W*.5, top + sh*.5, w*.42, "rgba(255,255,255,.95)");
          put("door", "#07080c", W/2, b, w, 1);
          x.fillStyle = "#07080c"; x.fillRect(0, b - sh*.11, W, H);
          x.globalAlpha = 1;
        }
        const flash = sm(.355,.375,p) * (1 - sm(.375,.42,p));
        if (flash) { x.fillStyle = `rgba(255,255,255,${.6*flash})`; x.fillRect(0, 0, W, H); }
        // Gerald's ring at the dinner party, Eva Smith's photograph as he questions them, then the telephone rings
        [["ring", .04, .1, H*.48, 120], ["photo", .47, .55, H*.3, 170], ["phone", .85, .94, H*.36, 170]].forEach(([name, from, to, y, tall]) => {
          const a = sm(from, from + .03, p) * (1 - sm(to, to + .03, p));
          if (!a) return;
          const py = y + (name === "phone" ? 0 : hover(1.4));
          x.globalAlpha = a; glow(W*.5, py, tall*.85*U, "rgba(255,225,180,.45)"); x.globalAlpha = 1;
          thing(name, W*.5, py, U*tall, name === "phone" && !still ? Math.sin(t*36)*.05 : 0, a);
        });
        // sparks: "fire and blood and anguish"
        if (!still && fire) for (let i = 0; i < 30; i++) {
          const k = (t*(.1 + (i%5)*.02) + i*.137) % 1;
          x.fillStyle = `rgba(255,${150 + (i%4)*25},60,${fire*(1-k)})`;
          x.fillRect(((i*.381) % 1)*W + Math.sin(t*2 + i)*8, H - k*H*.85, 2.5, 2.5);
        }
        mist(.12*out, "170,150,160");
      },
    },
    frankenstein: {
      names: ["ship", "tower", "towerlit", "alps", "alpssnow"],
      cue: { at: .345, sound: "thunder", label: "Thunder" },
      // polar night, the storm over the university, then morning in the Alps
      sky: [[0,"#050b1a","#103052","#3c7a86"],[.24,"#070a18","#182544","#3a4a70"],[.45,"#07070f","#1c1a30","#3d3650"],[.62,"#0a0a14","#252238","#5a4e6a"],[.8,"#1a2740","#4f6a90","#b9c6d8"],[1,"#33263f","#a86478","#f2b98a"]],
      night: (p) => 1 - sm(.68,.84,p),
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, clouds, mist } = g;
        // the northern lights over the ice
        const north = 1 - sm(.14,.34,p);
        if (north) for (let i = 0; i < 4; i++) {
          x.save(); x.translate(W*(.15+i*.25) + (still ? 0 : Math.sin(t*.25+i*2)*W*.08), H*(.16+(i%2)*.09)); x.rotate(-.35); x.scale(.45,1.9);
          glow(0,0,90*U,`rgba(90,255,190,${.3*north})`); x.restore();
        }
        const moon = 1 - sm(.6,.8,p);
        if (moon) { const mx = W*.78, my = H*(.2 + .05*p); x.globalAlpha = moon; glow(mx,my,90*U,"rgba(220,235,255,.35)"); x.fillStyle = "#e8f0fb"; x.beginPath(); x.arc(mx,my,22*U,0,7); x.fill(); x.globalAlpha = 1; }
        clouds(sm(.75,.9,p), "14,14,26");
        // the Alps, with the Creature alone on his rock
        const peaks = sm(.66,.93,p), art = pic("alps");
        if (peaks && art) {
          const w = Math.max(W, Math.min(H*1.2, W*1.25)), sh = (w*art.height)/art.width, b = H + (1-peaks)*H*.55;
          x.globalAlpha = sm(0,.35,peaks);
          glow(W*.6, b - sh*.7, w*.6, "rgba(255,200,160,.35)");
          put("alpssnow", "#c3d0e4", W/2, b, w, 1);
          put("alps", "#141a2c", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // Ingolstadt and the garret where he works, with lightning finding the rod
        const town = sm(.18,.42,p) * (1 - sm(.66,.82,p)), tw = pic("tower");
        if (town && tw) {
          const w = Math.max(W, Math.min(H*1.05, W*1.3)), sh = (w*tw.height)/tw.width, b = H + (1-sm(.18,.42,p))*H*.35 + sm(.66,.82,p)*H*.4, top = b - sh;
          // one flash every six seconds, timed from the thunderclap: slow enough not to trouble anyone sensitive to flashing
          const beat = still ? 0 : (((t - ScrollWorld.struck) % 6) + 6) % 6, strike = p > .34 && !still && beat < .22;
          x.globalAlpha = town;
          glow(W/2, top + sh*.4, w*.3, strike ? "rgba(190,210,255,.8)" : "rgba(150,140,210,.35)");
          put("tower", "#08070f", W/2, b, w, 1);
          x.shadowColor = "rgba(170,230,255,.9)"; x.shadowBlur = 8;
          put("towerlit", strike ? "#dff3ff" : "#ffcb7c", W/2, b, w, 1);
          x.shadowBlur = 0;
          if (strike || (still && p > .4)) {
            x.strokeStyle = "#e8f4ff"; x.lineWidth = 3*U; x.shadowColor = "#9cc4ff"; x.shadowBlur = 18;
            x.beginPath(); x.moveTo(W*.62, 0);
            const tipY = top + sh*.07;
            [[.57,.3],[.6,.42],[.52,.66],[.545,.74]].forEach(([a,c]) => x.lineTo(W*a, tipY*c));
            x.lineTo(W/2, tipY); x.stroke(); x.shadowBlur = 0;
          }
          x.fillStyle = "#08070f"; x.fillRect(0, b - 2, W, H);
          x.globalAlpha = 1;
        }
        // Walton's ship, held fast in the ice, slides past as you leave
        const gone = sm(.16,.36,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.1, W*1.3)) * (1 + gone*.6), sh = (w*577)/1028, b = H + gone*H*.45;
          x.globalAlpha = 1 - sm(.55,1,gone);
          glow(W/2, b - sh*.45, w*.55, "rgba(150,220,235,.45)");
          put("ship", "#06101d", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // snow, thickest on the ice
        const flakes = still ? 0 : 90 - 55*sm(.2,.45,p);
        x.fillStyle = "rgba(235,245,255,.75)";
        for (let i = 0; i < flakes; i++) {
          const fx = (((i*.618) % 1) + .03*Math.sin(t*.7+i) + 1) % 1, fy = ((i*.377) % 1 + t*(.03+(i%5)*.008)) % 1;
          x.beginPath(); x.arc(fx*W, fy*H, (1+(i%3)*.7)*U*.9, 0, 7); x.fill();
        }
        mist(.12, "170,195,215");
      },
    },
    "power-conflict": {
      names: ["desert", "charge", "poppies", "heads"],
      // desert evening, the red of battle, then a clear morning
      sky: [[0,"#3b2452","#a8506a","#f0a05c"],[.24,"#2c1a3e","#8a3c58","#e08050"],[.45,"#160a12","#5a1a1c","#b8482a"],[.62,"#1a1016","#4a2424","#8a4a34"],[.8,"#1d2b4a","#5a6c94","#d9b9a8"],[1,"#2f4a78","#8fa6c8","#ffe2b4"]],
      night: (p) => sm(.36,.46,p) * (1 - sm(.62,.74,p)) * .6,
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, clouds, mist } = g;
        // one sun: setting on the desert, rising over the poppies
        const set = sm(.14,.42,p), rise = sm(.72,1,p), sx = W*mix(.66,.5,rise);
        const sy = rise ? H*mix(.95,.4,rise) : H*(.42 + .5*set);
        if (set < 1 || rise) { glow(sx,sy,230*U,"rgba(255,200,120,.5)"); x.fillStyle = "#ffe2ab"; x.beginPath(); x.arc(sx,sy,44*U,0,7); x.fill(); }
        clouds(rise, "40,16,28");
        // Ozymandias: what is left of him
        const gone = sm(.18,.38,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.05, W*1.3)) * (1 + gone*.5), b = H + gone*H*.5;
          x.globalAlpha = 1 - sm(.55,1,gone);
          put("desert", "#1c0d16", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // the Light Brigade rides across as you scroll
        const war = sm(.28,.42,p) * (1 - sm(.64,.76,p)), ride = pic("charge");
        if (war && ride) {
          const w = Math.max(W, Math.min(H*1.2, W*1.7)), sh = (w*ride.height)/ride.width, b = H + (1-war)*H*.25;
          const x0 = W/2 + mix(-.45,.12,sm(.28,.72,p))*w;
          x.globalAlpha = war;
          const flash = still ? 0 : Math.max(0, 1 - ((t % 2.6) / .25));
          glow(W*.92, b - sh*.3, w*.3, `rgba(255,190,90,${.3+.6*flash})`);
          const bob = still ? 0 : Math.sin(t*9)*2.5*U;
          put("charge", "#120708", x0, b + bob, w, 1);
          put("charge", "#120708", x0 - w + 2, b + bob, w, 1);
          put("charge", "#120708", x0 + w - 2, b + bob, w, 1);
          x.fillStyle = "#120708"; x.fillRect(0, b - sh*.19, W, H);
          x.globalAlpha = 1;
        }
        // poppies, for those who came home and those who did not
        const field = sm(.68,.94,p), art = pic("poppies");
        if (field && art) {
          const w = Math.max(W, Math.min(H*1.1, W*1.2)), b = H + (1-field)*H*.55;
          x.globalAlpha = sm(0,.35,field);
          put("poppies", "#12121a", W/2, b, w, 1);
          put("heads", "#d2263a", W/2, b, w, 1);
          x.globalAlpha = 1;
          if (!still) for (let i = 0; i < 16; i++) {
            const k = (t*(.035+(i%4)*.006) + i*.173) % 1;
            x.fillStyle = `rgba(220,50,60,${field*(1-k)*.9})`; x.beginPath();
            x.ellipse(((i*.381) % 1)*W + Math.sin(t+i)*14, H*(.85 - k*.6), 4*U, 2.6*U, t*2+i, 0, 7); x.fill();
          }
        }
        // drifting sand, then the smoke of the guns
        const smoke = sm(.34,.48,p) * (1 - sm(.66,.8,p));
        mist(.14 + .3*smoke, smoke > .3 ? "90,70,70" : "240,180,130", -.02);
      },
    },
  },
  heard: {},
  struck: 0,   // when the last sound cue played, so lightning can keep time with it
  // The silhouettes, then the detailed objects (img/objects) that float past.
  pictures: (id) => {
    const { names, objects = [] } = ScrollWorld.SCENES[id];
    return [...names.map((name) => `img/worlds/${id}-s-${name}.webp`), ...objects.map((name) => `img/objects/${name}.webp`)];
  },
  start(host) {
    const id = host.dataset.text, scene = ScrollWorld.SCENES[id];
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
    ScrollWorld.pictures(id).forEach((src, i) => { const img = new Image(); img.onload = () => ask(); img.src = src; art[[...scene.names, ...(scene.objects || [])][i]] = img; img.onerror = () => ask(); });
    // Nothing of the scenery is drawn until every picture has arrived, so lit windows never float on their own.
    const ready = () => Object.values(art).every((img) => img.complete);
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
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 140 }, () => [rnd(), rnd()*.6, rnd()*1.5+.3, rnd()*6]);
    const drops = Array.from({ length: 150 }, () => [rnd(), rnd(), .6+rnd()*.6]);
    const ridge = (n) => { let v = .5; return Array.from({ length: n+1 }, () => (v = clamp(v + (rnd()-.5)*.55))); };
    const R1 = ridge(14), R2 = ridge(11), R3 = ridge(9);
    const rgb = (h) => [1,3,5].map((i) => parseInt(h.slice(i,i+2),16));
    function sky(p){let i=0;while(i<scene.sky.length-2&&p>scene.sky[i+1][0])i++;const a=scene.sky[i],b=scene.sky[i+1],t=clamp((p-a[0])/(b[0]-a[0]));return [1,2,3].map(k=>{const A=rgb(a[k]),B=rgb(b[k]);return `rgb(${A.map((v,j)=>mix(v,B[j],t)|0)})`})}
    function land(r,base,amp,col){x.fillStyle=col;x.beginPath();x.moveTo(-10,H+10);const n=r.length-1;for(let i=0;i<=n;i++){const px=i/n*(W+20)-10,py=base-r[i]*amp;if(!i)x.lineTo(px,py);else{const qx=(i-.5)/n*(W+20)-10;x.bezierCurveTo(qx,base-r[i-1]*amp,qx,py,px,py)}}x.lineTo(W+10,H+10);x.fill()}
    function glow(px,py,r,col){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
    function poly(pts){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()}
    // A detailed object, h tall, turned about its middle.
    const thing = (name, cx, cy, h, turn, fade) => {
      const img = art[name];
      if (!img.naturalWidth) return;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      x.save(); x.globalAlpha = fade; x.translate(cx, cy); x.rotate(turn); x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
    };
    let t = 0, p = 0;
    const clouds = (fade, colour) => {
      for (let i = 0; i < 7; i++) {
        const cx = ((i*.23 + (still ? 0 : t*.006*(1+i%3))) % 1.4 - .2)*W, cy = H*(.08+(i%4)*.09) - p*H*.15;
        x.save(); x.translate(cx,cy); x.scale(3.4,1); glow(0,0,44*U,`rgba(${colour},${.55-.3*fade})`); x.restore();
      }
    };
    const mist = (strength, colour, raise = 0) => {
      for (let i = 0; i < 5; i++) {
        const at = ((i*.29 + (still ? 0 : t*.012*(i%2 ? 1 : -1))) % 1.4 + 1.4) % 1.4 - .2;
        x.save(); x.translate(at*W, H*(.8+raise+(i%3)*.06)); x.scale(4,1); glow(0,0,60*U,`rgba(${colour},${strength})`); x.restore();
      }
    };
    // rain and lightning
    const storm = (rain) => {
     if(rain&&!still){x.strokeStyle=`rgba(200,210,240,${.35*rain})`;x.lineWidth=1;x.beginPath();drops.forEach(([a,b,v])=>{const yy=((b+t*v*1.3)%1)*H,xx=((a+1-(t*v*.25)%1)%1)*W;x.moveTo(xx,yy);x.lineTo(xx-4,yy+16*v)});x.stroke();
      if(t>next){flash=1;next=t+4+Math.random()*5}if(flash>.01){x.fillStyle=`rgba(225,230,255,${flash*.35*rain})`;x.fillRect(0,0,W,H);flash*=.86}}
    };
    let button = null;
    if (scene.cue) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "sw-bell";
      button.hidden = true;
      button.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 3a1.5 1.5 0 0 1 1.5 1.5v.7A6 6 0 0 1 18 11v4l2 3H4l2-3v-4a6 6 0 0 1 4.500-5.800v-.7A1.500 1.500 0 0 1 12 3Zm-2.5 16h5a2.500 2.500 0 0 1-5 0Z"/></svg><span>${scene.cue.label}</span>`;
      button.addEventListener("click", () => { ScrollWorld.struck = still ? 0 : performance.now() / 1000; Sound[scene.cue.sound](true); });
      host.append(button);
    }
    const draw = (ms) => {
      asked = false;
      if (!c.isConnected) return stop();
      size();
      t = still ? 0 : ms / 1000;
      const target = where();
      const before = P;
      P = P === null || still ? target : P + (target - P) * 0.09;
      p = P;
      // A scene can make a sound as you scroll down past a point: once each time the site is opened.
      const cue = scene.cue;
      if (cue && before !== null && before < cue.at && p >= cue.at) {
        ScrollWorld.struck = t;
        if (!ScrollWorld.heard[id]) ScrollWorld.heard[id] = Sound[cue.sound]();
      }
      // and around that point there is a button to ring it by hand, for anyone the browser kept quiet
      if (button) button.hidden = !(p > cue.at - .05 && p < cue.at + .09);
      x.setTransform(D,0,0,D,0,0);
      const S = sky(p), back = x.createLinearGradient(0,0,0,H*.82);
      back.addColorStop(0,S[0]); back.addColorStop(.6,S[1]); back.addColorStop(1,S[2]);
      x.fillStyle = back; x.fillRect(0,0,W,H);
      const night = scene.night(p);
      x.fillStyle = "#fff";
      stars.forEach(([a,b,r,f]) => { x.globalAlpha = night*(still ? .8 : .5+.5*Math.sin(t*1.5+f)); x.fillRect(a*W,b*H-p*60,r,r); });
      x.globalAlpha = 1;
      if (ready()) scene.paint({ thing, x, W, H, U, p, t, still, night, glow, put, pic: (n) => art[n].naturalWidth ? art[n] : null, poly, land, clouds, mist, storm, drops, R1, R2, R3 });
      if (!still) ask();
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };
    const stop = () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
  },
};

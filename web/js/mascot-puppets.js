// The drawings behind mascots.js: characters as cut-out puppets. Macbeth and Lady Macbeth have three outfits each.
//
//  - The pieces (head, body, arms, legs, plaits, cloak) are pictures in img/mascots/. Only the outfit on screen is loaded.
//  - This file joins the pieces, draws the faces and moves everything. There is no video and no outside tool.
//  - OUTFITS says where each piece goes. The first two letters of a picture's name say which outfit it belongs to:
//    ms soldier, mk king, mt tyrant, lt noblewoman, lq queen, ln sleepwalking.
//    ml Malcolm, wi a witch.
//    ig Inspector Goole, mb Mr Birling, mm Mrs Birling, sb Sheila, eb Eric, gc Gerald, es Eva Smith, ed Edna.
//    jk Dr Jekyll, hy Mr Hyde, ut Mr Utterson, ly Dr Lanyon, po Mr Poole, en Mr Enfield, gu Mr Guest.
//    fv Victor Frankenstein, fc the Creature, fw Walton, fe Elizabeth, fj Justine, fd De Lacey.
const Puppets = (() => {
  const K = "#33190A";   // the ink colour of every outline
  let uid = 0;
  // Width and height of each piece, in the units of the drawing.
  const SIZE = {
    ms_head: [324, 332], ms_body: [273.5, 368.5], ms_aLu: [114, 121], ms_aLf: [114, 141], ms_aRu: [114, 121], ms_aRf: [114, 141], ms_legL: [124, 185.5], ms_legR: [124.5, 185.5],
    mk_head: [323.5, 352.5], mk_body: [354, 361], mk_legL: [126.5, 134], mk_legR: [126.5, 134], mk_aLu: [111.5, 121], mk_aLf: [111.5, 143.5], mk_aRu: [111.5, 121], mk_aRf: [111.5, 143.5],
    mt_head: [321.5, 372], mt_body: [345.5, 365], mt_cloak: [357, 345], mt_aLu: [114, 102], mt_aLf: [114, 148.5], mt_aRu: [113.5, 102], mt_aRf: [113.5, 148.5], mt_legL: [130.5, 186], mt_legR: [131, 186],
    lt_head: [270, 276], lt_body: [355, 615.5], lt_aLu: [107.5, 182], lt_aLf: [107.5, 215.5], lt_aRu: [107.5, 182], lt_aRf: [107.5, 216],
    lq_head: [271, 328], lq_cloak: [316.5, 314], lq_body: [354.5, 615.5], lq_pL: [64.5, 304.5], lq_pR: [64, 304.5], lq_aLu: [101, 119], lq_aLf: [101, 155.5], lq_aRu: [101, 119], lq_aRf: [101, 155.5],
    ln_back: [262, 376.5], ln_head: [262, 376.5], ln_body: [354.5, 615.5], ln_aLu: [121, 182], ln_aLf: [121, 215.5], ln_aRu: [121.5, 182], ln_aRf: [121.5, 216], ln_candle: [221, 312],
    md_head: [228, 322], md_body: [339, 495], md_aLu: [106, 166], md_aLf: [106, 215], md_aRu: [106.5, 166], md_aRf: [106.5, 215], md_legL: [126, 170.5], md_legR: [126, 170.5],
    bq_head: [228, 323], bq_body: [382.5, 495], bq_aLu: [106.5, 166], bq_aLf: [106.5, 215], bq_aRu: [106.5, 166], bq_aRf: [106.5, 215], bq_legL: [126, 170.5], bq_legR: [126, 170.5],
    cp_head: [238.5, 315.5], cp_body: [338.5, 450], cp_aLu: [106.5, 166], cp_aLf: [106.5, 215], cp_aRu: [106.5, 166], cp_aRf: [106.5, 215], cp_legL: [126, 170.5], cp_legR: [126, 170.5],
    dn_head: [311.5, 303], dn_body: [238.5, 343], dn_aLu: [112, 144], dn_aLf: [112, 182], dn_aRu: [112, 144], dn_aRf: [112, 182], dn_legL: [131, 170], dn_legR: [131.5, 170],
    lx_head: [296.5, 297.5], lx_body: [241.5, 411], lx_aLu: [98, 168], lx_aLf: [98, 219], lx_aRu: [97.5, 168], lx_aRf: [97.5, 219], lx_legL: [110, 170], lx_legR: [110, 170],
    rs_head: [255, 309.5], rs_body: [255, 394.5], rs_aLu: [111, 161], rs_aLf: [111, 209], rs_aRu: [111, 161], rs_aRf: [111, 209], rs_legL: [130, 170.5], rs_legR: [130, 170.5],
    mu_head: [273.5, 356.5], mu_body: [237.5, 429], mu_aLu: [121.5, 194], mu_aLf: [121.5, 254.5], mu_aRu: [120.5, 194], mu_aRf: [120.5, 254.5], mu_legL: [108, 170], mu_legR: [108, 170],
    ml_head: [284, 287.5], ml_body: [262.5, 470.5], ml_aLu: [106.5, 144], ml_aLf: [106.5, 183.5], ml_aRu: [106.5, 144], ml_aRf: [106.5, 183], ml_legL: [130.5, 168.5], ml_legR: [131, 168.5],
    wi_back: [443, 520.5], wi_head: [443, 520.5], wi_body: [315.5, 507], wi_aLu: [135.5, 182], wi_aLf: [135.5, 222], wi_aRu: [135.5, 182], wi_aRf: [135.5, 221.5],
    // An Inspector Calls
    ig_head: [324, 323.5], ig_body: [237, 380], ig_aLu: [112, 144], ig_aLf: [112, 181.5], ig_aRu: [112, 144], ig_aRf: [112, 181.5], ig_legL: [126.5, 136], ig_legR: [126.5, 136.5],
    mb_head: [260.5, 298.5], mb_body: [246.5, 383], mb_aLu: [111.5, 144], mb_aLf: [111.5, 181.5], mb_aRu: [111.5, 144], mb_aRf: [111.5, 181.5], mb_legL: [126.5, 136.5], mb_legR: [127, 137],
    eb_head: [265.5, 310.5], eb_body: [235, 358], eb_aLu: [111, 144], eb_aLf: [111, 181], eb_aRu: [111.5, 144], eb_aRf: [111.5, 180.5], eb_legL: [126, 166], eb_legR: [126.5, 166],
    gc_head: [258.5, 302], gc_body: [235, 358], gc_aLu: [111, 144], gc_aLf: [111, 180.5], gc_aRu: [111.5, 144], gc_aRf: [111.5, 180.5], gc_legL: [126, 166], gc_legR: [126.5, 166],
    mm_head: [272.5, 318], mm_aLu: [108.5, 205], mm_aLf: [108.5, 254], mm_body: [384, 616], mm_aRu: [107.5, 205], mm_aRf: [107.5, 254],
    sb_head: [327, 293.5], sb_aLu: [108.5, 205], sb_aLf: [108.5, 254.5], sb_body: [353.5, 616], sb_aRu: [108, 205], sb_aRf: [108, 254.5],
    es_head: [260, 296], es_aLu: [108, 205], es_aLf: [108, 253], es_body: [333.5, 615], es_aRu: [107.5, 205], es_aRf: [107.5, 253],
    ed_head: [251, 301.5], ed_aLu: [108, 205], ed_aLf: [108, 253], ed_body: [349.5, 615], ed_aRu: [107.5, 205], ed_aRf: [107.5, 253.5],
    // Jekyll and Hyde
    jk_head: [258, 303.5], jk_body: [237, 379.5], jk_aLu: [111, 144], jk_aLf: [111, 181], jk_aRu: [111.5, 144], jk_aRf: [111.5, 181], jk_legL: [126, 136], jk_legR: [126.5, 136],
    hy_head: [302, 308], hy_body: [264, 337.5], hy_aLu: [117.5, 144], hy_aLf: [117.5, 185], hy_aRu: [117.5, 144], hy_aRf: [117.5, 184.5], hy_legL: [134, 167], hy_legR: [134.5, 167],
    ut_head: [268.5, 328], ut_body: [220.5, 340], ut_aLu: [110.5, 144], ut_aLf: [110.5, 180.5], ut_aRu: [111, 144], ut_aRf: [111, 180.5], ut_legL: [133.5, 166], ut_legR: [133.5, 166],
    // Frankenstein
    fv_head: [325, 318.5], fv_body: [248, 387], fv_aLu: [112, 144], fv_aLf: [112, 179.5], fv_aRu: [112, 144], fv_aRf: [112, 180], fv_legL: [130, 136.5], fv_legR: [130.5, 136.5],
    fc_head: [293, 326.5], fc_body: [338.5, 386.5], fc_aLu: [115.5, 144], fc_aLf: [115.5, 183.5], fc_aRu: [115.5, 144], fc_aRf: [115.5, 183.5], fc_legL: [134, 139], fc_legR: [134, 139.5],
    fw_head: [373, 308.5], fw_body: [285.5, 349], fw_aLu: [120, 144], fw_aLf: [120, 185.5], fw_aRu: [119.5, 144], fw_aRf: [119.5, 185], fw_legL: [132.5, 170], fw_legR: [133, 169.5],
    fe_head: [278, 343], fe_body: [328, 563.5], fe_aLu: [132, 229], fe_aLf: [132, 264], fe_aRu: [132, 229], fe_aRf: [132, 264],
    fj_head: [290.5, 301.5], fj_body: [306, 564], fj_aLu: [145, 210], fj_aLf: [145, 282], fj_aRu: [145, 210], fj_aRf: [145, 282],
    fd_head: [273.5, 325], fd_body: [259.5, 452], fd_aLu: [96.5, 167], fd_aLf: [96.5, 213], fd_aRu: [96.5, 167], fd_aRf: [96.5, 213], fd_legL: [110, 147], fd_legR: [110.5, 147],
    ly_head: [237, 280], ly_body: [266, 452], ly_aLu: [109.5, 167], ly_aLf: [109.5, 213.5], ly_aRu: [110, 167], ly_aRf: [110, 213.5], ly_legL: [125.5, 147], ly_legR: [125.5, 147],
    po_head: [259, 246.5], po_body: [208, 452], po_aLu: [95, 167], po_aLf: [95, 213], po_aRu: [94.5, 167], po_aRf: [94.5, 213], po_legL: [92.5, 147], po_legR: [92.5, 147],

    en_head: [267.5, 275.5], en_body: [257, 452], en_aLu: [110, 167], en_aLf: [110, 213], en_aRu: [111, 167], en_aRf: [111, 213], en_legL: [106.5, 147], en_legR: [106.5, 147],

    gu_head: [204.5, 242.5], gu_body: [250, 452], gu_aLu: [91.5, 167], gu_aLf: [91.5, 213], gu_aRu: [91.5, 167], gu_aRf: [91.5, 213], gu_legL: [93, 147], gu_legR: [93, 147],
  };
const MAC={skin:'#FDC29C',brow:'#33241f',h:690,chin:330,hip:560,eye:{x:44,y:203,rx:21,ry:21},browY:166,mouth:268,mw:19,name:'Macbeth'},
 LADY={skin:'#FDCBA6',brow:'#4a1713',h:722,chin:281,hip:560,body:[-130,262,.74,.74],shoe:1,eye:{x:47,y:172,rx:22,ry:20},browY:141,mouth:243,mw:19,lash:1,name:'Lady Macbeth'};
const PL={x:86,y:252,py:18,s:1.02};
const OUTFITS={
 soldier:{...MAC,p:'ms_',head:[-160,8,1,1],body:[-116,300,.85,.85],arm:{s:.92,px:79,py:30,cut:104,ex:56,x:84,y:378,r:36,c:'#547a42'},leg:{x:47,y:552,cx:70,dy:-47}},
 king:{...MAC,p:'mk_',head:[-160,-12,1,1],body:[-159,262,.9,.9],arm:{s:.92,px:79,py:30,cut:104,ex:56,x:112,y:404,r:36,c:'#8d1c2b'},leg:{x:50,y:552,cx:65,dy:0,rect:1}},
 tyrant:{...MAC,p:'mt_',head:[-160,-31,1,1],body:[-145,300,.84,.84],cloak:[-187,318,1.05,1],arm:{s:.92,px:79,py:30,cut:96,ex:58,x:98,y:388,r:31,c:'#7d8086',under:1},leg:{x:48,y:552,cx:74,dy:-47}},
 noble:{...LADY,p:'lt_',head:[-135,13,1,1],arm:{s:.76,px:74,py:28,cut:165,ex:53,x:74,y:326,r:32,c:'#35628c'},plait:PL},
 queen:{...LADY,p:'lq_',head:[-135,0,1,1],cloak:[-206,276,1.3,1.26],arm:{s:.92,px:72,py:28,cut:102,ex:46,x:76,y:326,r:34,c:'#2f8065'},plait:PL},
 sleep:{...LADY,p:'ln_',head:[-130,13,1,1],back:1,arm:{s:.76,px:87,py:28,cut:165,ex:66,x:74,y:326,r:35,c:'#f0e5cb'},barefoot:1,candle:1}};
// An Inspector Calls: one outfit each, because the play is a single evening. head is [left, top] from the middle of the face,
// rest is how they look while waiting, glad after a right answer. as swaps a mood for one that suits them: nobody jumps for joy beside a quote about Eva's death.
const MEN={h:690,chin:330,hip:560,eye:{x:42,y:200,rx:20,ry:18},browY:168,mouth:282,mw:19};
const WOMEN={h:722,chin:281,hip:560,body:[-130,262,.74,.74],shoe:1,lash:1,eye:{x:44,y:178,rx:21,ry:20},browY:146,mouth:244,mw:16};
// Their arm pieces have rounded ends that overlap by lap at the elbow, with an inked disc behind to finish the outline.
const sleeve=(c,x=80)=>({s:.92,px:79,py:30,cut:104,ex:47.5,x,y:374,r:34.5,c,lap:40,under:1}),long=(c,r=29)=>({s:.76,px:74,py:28,cut:165,ex:50.7,x:72,y:326,r,c,lap:40,under:1});
const LEGS={x:46,y:552,cx:74,dy:-27},COATLEGS={...LEGS,dy:3};   // under a long coat the legs start lower, so their tops stay hidden
const SHEILA={...WOMEN,p:'sb_',skin:'#FECDA9',brow:'#3f271c',lip:'#8f2f35',shoes:'#5a1f28',head:[-163,-4,1,1],arm:long('#fdcaa3',25.5),as:{right:'nod'}};
Object.assign(OUTFITS,{
 inspector:{...MEN,p:'ig_',skin:'#FCC29D',brow:'#3f2a1c',head:[-161,8,1,1],body:[-104,298,.88,.88],arm:sleeve('#2f394c'),leg:COATLEGS,mouth:307,mw:11,browY:172,
  rest:{open:.74,bAL:12,bAR:12,bY:5,px:0,mouth:'level'},as:{right:'tip',wrong:'shake'}},
 mrBirling:{...MEN,p:'mb_',skin:'#FCC4A0',brow:'#6d6a68',head:[-130,32,1,1],body:[-114,298,.93,.87],arm:sleeve('#2e2d2c',90),leg:{...COATLEGS,x:50},eye:{x:44,y:192,rx:20,ry:17},browY:158,
  rest:{open:.6,bAL:7,bAR:7,bY:-1,mouth:'smirk'},as:{right:'proud',wrong:'shake'}},
 eric:{...MEN,p:'eb_',skin:'#FFC39E',brow:'#33231c',head:[-132,20,1,1],body:[-104,298,.88,.79],arm:sleeve('#2d3a52'),leg:LEGS,
  rest:{open:.95,bAL:-14,bAR:-14,bY:-5,mouth:'sad'},as:{right:'nod'}},
 gerald:{...MEN,p:'gc_',skin:'#FFC59F',brow:'#6b4a2a',head:[-129,28,1,1],body:[-104,298,.88,.79],arm:sleeve('#2e2d2c'),leg:LEGS,
  rest:{open:.72,bAL:-2,bAR:3,bY:-3,mouth:'smile'},as:{right:'nod'}},
 mrsBirling:{...WOMEN,p:'mm_',skin:'#FCCEAB',brow:'#3a2119',lip:'#9a2f3a',shoes:'#3a2119',head:[-136,-29,1,1],body:[-142,262,.74,.74],arm:long('#e9dfca',27.5),mw:13,
  rest:{open:.56,bAL:13,bAR:13,bY:2,mouth:'sad'},glad:{open:.6,bAL:6,bAR:6,bY:-1,mouth:'smirk'},as:{right:'nod',wrong:'shake'}},
 sheila:{...SHEILA,rest:{open:1,bAL:-3,bAR:-3,bY:-6,mouth:'grin'}},
 sheilaLater:{...SHEILA,rest:{open:.88,bAL:-9,bAR:-9,bY:-2,mouth:'level'}},   // Acts 2 and 3: she has stopped smiling
 eva:{...WOMEN,p:'es_',skin:'#FDCEAC',brow:'#7a3a20',head:[-129,-7,1,1],body:[-123,262,.74,.74],arm:long('#8b8275'),mw:13,
  rest:{open:.8,bAL:-15,bAR:-15,bY:-1,py:3,mouth:'sad'},glad:{open:.85,bAL:-12,bAR:-12},as:{right:'nod',dance:'nod'}},
 edna:{...WOMEN,p:'ed_',skin:'#FCCFAC',brow:'#a07a45',shoes:'#2f302f',head:[-124,-12,1,1],body:[-129,262,.74,.74],arm:long('#2f302f'),mw:13,
  rest:{open:.9,bAL:-3,bAR:-3,bY:-2,mouth:'smile'},as:{right:'nod'}},
});
// Frankenstein: one outfit each. The Creature follows the novel (yellow skin, flowing black hair, black lips), never the films.
Object.assign(OUTFITS,{
 victor:{...MEN,p:'fv_',skin:'#FBC9A4',brow:'#4a2d1c',head:[-164,12,1,1],body:[-109,298,.88,.86],arm:sleeve('#3f6e50',84),leg:COATLEGS,eye:{x:42,y:206,rx:20,ry:18},browY:172,mouth:294,mw:15,
  rest:{open:.7,bAL:-12,bAR:-12,bY:-3,mouth:'level'},as:{right:'nod',wrong:'worried'}},
 creature:{...MEN,p:'fc_',skin:'#EDD49A',brow:'#25211f',lip:'#1d1716',head:[-146,41,1,1],body:[-155,296,.92,.88],arm:{...sleeve('#5b4239',98),ex:50.25},leg:{...COATLEGS,x:52},eye:{x:42,y:205,rx:19,ry:16},browY:178,mouth:298,mw:17,
  rest:{open:.78,bAL:-15,bAR:-15,bY:0,py:2,mouth:'sad'},glad:{open:.85,bAL:-10,bAR:-10},as:{right:'nod'}},
 walton:{...MEN,p:'fw_',skin:'#FFCBA0',brow:'#a87a35',head:[-187,22,1,1],body:[-127,292,.9,.88],arm:{...sleeve('#2d5580',98),ex:56},leg:LEGS,eye:{x:41,y:204,rx:20,ry:18},browY:176,mouth:290,mw:18,
  rest:{open:.95,bAL:2,bAR:2,bY:-5,mouth:'smile'},as:{right:'nod'}},
 elizabeth:{...WOMEN,p:'fe_',skin:'#FDCBA9',brow:'#a5742f',lip:'#a8434a',shoes:'#e9dfca',head:[-119,-1,.86,.86],body:[-131,262,.81,.81],arm:{s:.7,px:98,py:28,cut:189,ex:60,x:66,y:322,r:30,c:'#add0e0',lap:40,under:1},eye:{x:40,y:186,rx:19,ry:18},browY:156,mouth:250,mw:14,
  rest:{open:.92,bAL:-7,bAR:-7,bY:-3,mouth:'smile'},as:{right:'nod'}},
 justine:{...WOMEN,p:'fj_',skin:'#FDC8A2',brow:'#4a2d1c',lip:'#b0585a',shoes:'#2f302f',head:[-125,35,.86,.86],body:[-124,262,.81,.81],arm:{s:.7,px:104,py:28,cut:170,ex:57.75,x:62,y:322,r:30,c:'#6f625a',lap:40,under:1},eye:{x:40,y:197,rx:19,ry:18},browY:167,mouth:259,mw:14,
  rest:{open:.9,bAL:-9,bAR:-9,bY:-2,mouth:'smile'},as:{right:'nod'}},
 delacey:{...MEN,p:'fd_',skin:'#FCC7A0',brow:'#c9c7c2',head:[-136.75,87,1,1],body:[-103.8,298,.8,.74],arm:{s:.8,px:65.25,py:35,cut:127,ex:42.75,x:82,y:374,r:33.75,c:'#8b5a32',lap:40,under:1},leg:{x:40,y:552,cx:72,dy:-7},mouth:300,mw:12,
  rest:{shut:1,bAL:-6,bAR:-6,bY:-2,mouth:'smile'},jig:{shut:1}},   // old De Lacey is blind, so his eyes stay shut
});
// Jekyll and Hyde: one outfit each.
Object.assign(OUTFITS,{
 jekyll:{...MEN,p:'jk_',skin:'#FFC49C',brow:'#4e4238',head:[-129,28,1,1],body:[-104,298,.88,.88],arm:sleeve('#1d5a40'),leg:{...COATLEGS,x:40},
  rest:{open:.9,bAL:-9,bAR:-9,bY:-3,mouth:'smile'},stride:.35,as:{right:'nod'}},
 hyde:{...MEN,p:'hy_',skin:'#C9CFA2',brow:'#2a2224',head:[-150,46,1,1],body:[-116,298,.88,.84],arm:{...sleeve('#48624a',84),px:84,ex:52.5},leg:LEGS,size:.88,eye:{x:40,y:214,rx:19,ry:17},browY:186,mouth:299,
  rest:{open:.7,bAL:16,bAR:16,bY:4,tr:3,hr:-7,aL:16,aR:16,mouth:'smirk'},jig:{bAL:15,bAR:15,bY:4}},
 utterson:{...MEN,p:'ut_',skin:'#FACBA5',brow:'#8d8880',head:[-134,4,1,1],body:[-97,298,.88,.83],arm:sleeve('#4b3d34'),leg:LEGS,
  rest:{open:.78,bAL:4,bAR:4,bY:0,mouth:'level'},as:{right:'tip',wrong:'shake'}},
 lanyon:{...MEN,p:'ly_',skin:'#FCC69E',brow:'#b9b2a6',head:[-118.7,51,1,1],body:[-105,298,.79,.74],arm:{s:.8,px:73,py:35,cut:127,ex:44.5,x:80,y:374,r:35,c:'#5e2037',lap:40,under:1},leg:{x:34,y:552,cx:86,dy:-7},nose:'#f5ae8a',
  rest:{open:1,bAL:-12,bAR:-12,bY:-5,mouth:'level'},as:{right:'nod',wrong:'shake'}},
 poole:{...MEN,p:'po_',skin:'#FCC7A4',brow:'#b9b6b0',head:[-129.5,84,1,1],body:[-93.6,298,0.9,.74],arm:{s:.8,px:62.75,py:35,cut:127,ex:35.5,x:72,y:374,r:30.5,c:'#2d2d31',lap:40,under:1},leg:{x:40,y:552,cx:60,dy:-7},
  rest:{open:.72,bAL:-14,bAR:-14,bY:-3,mouth:'level'},as:{right:'nod',wrong:'shake'}},
 enfield:{...MEN,p:'en_',skin:'#FCC7A0',brow:'#a9793f',head:[-134,55,1,1],body:[-102.8,298,0.8,.74],arm:{s:.8,px:74.5,py:35,cut:127,ex:46.75,x:81,y:374,r:35.25,c:'#35496a',lap:40,under:1},leg:{x:40,y:552,cx:69,dy:-7},mouth:303,mw:12,
  rest:{open:.82,bAL:-3,bAR:-3,bY:-4,mouth:'smile'},as:{right:'proud'}},
 guest:{...MEN,p:'gu_',skin:'#FCC7A0',brow:'#3a2418',head:[-113.7,59,1.12,1.12],body:[-100,298,0.8,.74],arm:{s:.8,px:61,py:35,cut:127,ex:36.25,x:78,y:374,r:30.75,c:'#7b5433',lap:40,under:1},leg:{x:40,y:552,cx:60,dy:-7},
  rest:{open:.74,bAL:3,bAR:3,bY:0,mouth:'level'},as:{right:'tip',wrong:'shake'}},
});
// The later Macbeth characters, one outfit each, joined in the same way.
const LONGARM={s:.82,cut:126,ex:40};   // Macduff, Banquo and the Captain were drawn with longer arms
Object.assign(OUTFITS,{
 malcolm:{...MEN,p:'ml_',skin:'#FCCBA6',brow:'#8a5a24',head:[-140,43,1,1],body:[-110,298,.84,.72],arm:{...sleeve('#5b2f72',84),ex:45.5},leg:LEGS,mw:16,
  rest:{open:.86,bAL:5,bAR:5,bY:0,mouth:'level'},as:{right:'nod'}},
 macduff:{...MEN,p:'md_',skin:'#FCCBA2',brow:'#8a3f22',head:[-121,24,1.06,1.06],body:[-125,298,.74,.7],arm:{...sleeve('#3f618c',88),...LONGARM},leg:LEGS,mouth:264,mw:15,browY:166,
  rest:{open:.82,bAL:9,bAR:9,bY:1,mouth:'level'},as:{right:'nod'}},
 banquo:{...MEN,p:'bq_',skin:'#B57350',brow:'#33241f',head:[-121,23,1.06,1.06],body:[-141,298,.74,.7],arm:{...sleeve('#d9a21f',88),...LONGARM},leg:LEGS,mouth:263,mw:15,browY:166,
  rest:{open:.86,bAL:4,bAR:4,bY:-1,mouth:'level'},as:{right:'nod'}},
 captain:{...MEN,p:'cp_',skin:'#FCCBA2',brow:'#7a5432',head:[-125,37,1.06,1.06],body:[-125,298,.74,.75],arm:{...sleeve('#8d8f93',88),...LONGARM},leg:LEGS,mouth:288,mw:15,browY:178,eye:{x:42,y:208,rx:20,ry:17},
  rest:{open:.66,bAL:-8,bAR:-8,bY:0,mouth:'level'},as:{right:'nod'}},
 donalbain:{...MEN,p:'dn_',skin:'#FCCBAA',brow:'#9a6a2c',head:[-155,28,1,1],body:[-110,298,.93,.98],arm:{...sleeve('#46908f',82),y:384,px:73.5,ex:47.5},leg:{...LEGS,cx:80.5},mw:14,
  rest:{open:.95,bAL:-8,bAR:-8,bY:-2,mouth:'level'},as:{right:'nod'}},
 lennox:{...MEN,p:'lx_',skin:'#EEC79E',brow:'#26262a',head:[-149,37,1,1],body:[-120.5,298,1,.82],arm:{...sleeve('#c14a24',90),s:.82,px:62.7,cut:128,ex:38},leg:{...LEGS,cx:64},mw:15,
  rest:{open:.84,bAL:-5,bAR:-5,bY:-2,mouth:'level'},as:{right:'nod'}},
 ross:{...MEN,p:'rs_',skin:'#F9CCAD',brow:'#8b8a88',head:[-136,2,1.06,1.06],body:[-124,298,.97,.86],arm:{...sleeve('#4d6a8f',88),s:.86,px:73.7,cut:121,ex:42.5},leg:LEGS,mouth:271,mw:11,browY:166,
  rest:{open:.74,bAL:-6,bAR:-6,bY:-1,mouth:'level'},as:{right:'nod'}},
 murderer:{...MEN,p:'mu_',skin:'#F7C099',brow:'#33231d',head:[-137,47,1,1],body:[-120,298,1.02,.79],arm:{...sleeve('#5d5b59',90),s:.69,px:82.7,cut:154,ex:47.5},leg:{...LEGS,cx:64.7},mw:14,
  rest:{open:.62,bAL:13,bAR:4,bY:3,mouth:'smirk'},as:{right:'nod'}},
 witch:{...WOMEN,p:'wi_',skin:'#CDD5A0',brow:'#6f6f70',barefoot:1,head:[-169,2,.76,.76],back:1,body:[-128,262,.82,.88],arm:{s:.88,px:94,py:28,cut:142,ex:62,x:74,y:322,r:35,c:'#47704b',lap:40,under:1},mw:18,
  rest:{open:.7,bAL:14,bAR:2,bY:1,mouth:'smirk'},as:{right:'cackle',wrong:'shake'}},
});

  const im = (k, n, x = 0, y = 0) => { const [w, h] = SIZE[k.p + n]; return `<image href="img/mascots/${k.p + n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`; };
  const T = (a) => `translate(${a[0]} ${a[1]}) scale(${a[2]} ${a[3]})`;
function arm(k,s,id){const a=k.arm,W=SIZE[k.p+'aLu'][0],px=s=='L'?a.px:W-a.px,ex=s=='L'?a.ex:W-a.ex;
 return `<g data-p="arm${s}"><g transform="scale(${a.s}) translate(${-px} ${-a.py})"><circle cx="${ex}" cy="${a.cut}" r="${a.r}" fill="${a.c}" stroke="${K}" stroke-width="5"/><g data-p="fore${s}">${im(k,'a'+s+'f',0,a.cut-(a.lap||3))}${k.candle&&s=='R'?`<g data-p="candle"><circle data-p="glow" cy="-215" r="120" fill="url(#${id}g)"/><g transform="scale(1.02) translate(-92 -262)">${im(k,'candle')}</g></g>`:''}</g>${im(k,'a'+s+'u')}${a.under?'':`<circle cx="${ex}" cy="${a.cut}" r="${a.r-3}" fill="${a.c}"/>`}</g></g>`}
function face(k,id){const e=k.eye;let o='';
 for(const s of[-1,1]){const n=s<0?'L':'R';o+=`<g transform="translate(${s*e.x} ${e.y})"><g data-p="eye${n}"><clipPath id="${id}${n}"><ellipse rx="${e.rx}" ry="${e.ry}"/></clipPath><ellipse rx="${e.rx}" ry="${e.ry}" fill="#fff"/><g clip-path="url(#${id}${n})"><g data-p="pup${n}"><circle r="11.5" fill="#2b1712"/><circle cx="-4" cy="-4.5" r="3.6" fill="#fff"/></g><g data-p="lid${n}"><rect x="-50" y="-90" width="100" height="90" fill="${k.skin}"/><path d="M-50 0H50" stroke="${K}" stroke-width="6"/></g></g><ellipse rx="${e.rx}" ry="${e.ry}" fill="none" stroke="${K}" stroke-width="3.6"/>${k.lash?`<path d="M${s*(e.rx-3)} -9l${s*11} -8" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`:''}</g><path data-p="shut${n}" d="M${-e.rx} 6Q0 -18 ${e.rx} 6" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/></g>
 <g transform="translate(${s*e.x} ${k.browY})"><path data-p="brow${n}" d="M-25 4Q0 -9 25 2" fill="none" stroke="${k.brow}" stroke-width="${k.lash?8:11}" stroke-linecap="round"/></g>`}
 if(k.nose)o+=`<g transform="translate(0 ${k.mouth-40})" stroke="#7a2f22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M-18 -5Q-24 10 -11 10Q0 19 11 10Q24 10 18 -5" fill="${k.nose}"/><path d="M-3 -40Q-3 -27 -9 -15" fill="none"/></g>`;   // for a head drawn without a nose: nose is its colour
 return o+`<g transform="translate(0 ${k.mouth})" data-p="mouth"></g>`}
  // Mouths.
const M={smile:(w)=>`<path d="M${-w} -2Q0 13 ${w} -2" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 smirk:(w)=>`<path d="M${-w} 4Q${w*.3} 10 ${w} -7" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 grin:(w)=>`<path d="M${-w*1.25} -8Q0 -3 ${w*1.25} -8Q${w*1.1} 21 0 22Q${-w*1.1} 21 ${-w*1.25} -8Z" fill="#6e1c1c" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M${-w*1.08} -5Q0 -1 ${w*1.08} -5L${w} 3Q0 6 ${-w} 3Z" fill="#fff"/><path d="M${-w*.6} 17Q0 5 ${w*.6} 17Q0 23 ${-w*.6} 17Z" fill="#e0696a"/>`,
 sad:(w)=>`<path d="M${-w} 8Q0 -9 ${w} 8" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 level:(w)=>`<path d="M${-w} 2Q0 0 ${w} 2" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 oh:(w)=>`<ellipse cy="4" rx="${w*.5}" ry="12" fill="#6e1c1c" stroke="${K}" stroke-width="4"/>`};
  // Every number a pose can change, at rest: position (x, y whole puppet; tx, ty body over planted feet; uL, uR lifted feet), stretch, lean, head, arms, forearms, legs, eyes and brows.
const Z={x:0,y:0,tx:0,ty:0,uL:0,uR:0,sx:1,sy:1,r:0,tr:0,hr:0,hy:0,aL:8,aR:8,fL:0,fR:0,lL:0,lR:0,kL:0,kR:0,open:1,lidA:0,bY:0,bAL:0,bAR:0,px:0,py:0,shut:0,mouth:'smile'};
const S = Math.sin, PI = Math.PI, ab = Math.abs;
  // One jump per beat (f runs from 0 to 1): on the floor with bent knees, then up, then down again.
const JUMP = (f) => f < .34 ? { up: 0, dip: S(f / .34 * PI) } : { up: S((f - .34) / .66 * PI), dip: 0 };
  // Each mood gives the pose for a moment in time (seconds). Every part then eases towards it.
  // Standing still uses leaning only, never stretching: browsers round the size of upright pictures to whole
  // pixels, so a slow stretch judders.
const MOOD={
 idle:(t,k)=>({tr:.9+.7*S(t*1.1),hr:1.8*S(t*1.1-.9),aL:14+2.5*S(t*1.7),aR:14+2.5*S(t*1.7+.5),fL:4,fR:4,px:5*S(t*.7),open:.86,bAL:k.lash?13:7,bAR:k.lash?1:7,bY:k.lash?0:2,mouth:k.lash?'smirk':'smile'}),
 sly:(t)=>({hr:-5+1.5*S(t*1.5),tr:2,aL:9,fL:0,aR:48,fR:-104,open:.55,bAL:13,bAR:-2,px:6,mouth:'smirk'}),
 right:(t)=>{const{up:j,dip:d}=JUMP(t*1.7%1);return{y:-80*j,ty:16*d,sy:1-.02*d,aL:70+52*j+8*S(t*10),aR:70+52*j-8*S(t*10),fL:26,fR:26,hr:5*S(t*5.3),lL:14*j,lR:14*j,bY:-9,open:1,mouth:'grin'}},
 wrong:(t)=>({y:0,sy:.965,hr:-13+2*S(t*1.6),hy:16,tr:-4,aL:92,fL:92,aR:4,fR:0,open:.45,py:6,bAL:-15,bAR:-15,bY:-2,mouth:'sad'}),
 // Quieter moods for An Inspector Calls.
 nod:(t)=>({hy:9*Math.max(0,S(t*4.6)),hr:-2+1.5*S(t*1.3),aL:16,aR:16,fL:8,fR:8,tr:.9,open:.92,bAL:-5,bAR:-5,bY:-6,mouth:'smile'}),
 tip:(t)=>({hy:8*Math.max(0,S(t*2.8)),hr:3,aL:12,aR:112,fR:52,tr:1,open:.8,bAL:4,bAR:4,bY:-1,mouth:'smile'}),
 proud:(t)=>({tr:-3+1.2*S(t*3),hr:-3+2*S(t*3),aL:46,aR:46,fL:-78,fR:-78,open:.5,bAL:-2,bAR:-2,bY:-9,mouth:'grin'}),
 shake:(t)=>({hr:6*S(t*5),px:-6*S(t*5),hy:3,tr:1,aL:12,aR:12,fL:4,fR:4,open:.55,bAL:14,bAR:14,bY:4,mouth:'sad'}),
 cackle:(t)=>({hr:-7+4*S(t*2.6),hy:6*ab(S(t*8)),tr:2*S(t*2.6)+.9,aL:38+5*S(t*8),aR:38-5*S(t*8),fL:92,fR:92,open:.62,bAL:15,bAR:15,bY:-2,mouth:'grin'}),   // the witches
 worried:(t)=>({x:2.5*S(t*34),hr:2*S(t*2),hy:4,aL:30,fL:-70,aR:30,fR:-70,open:1,bAL:-15,bAR:-15,bY:-11,py:-1,px:9*S(t*2.2),mouth:'oh'}),
 // The feet stay on the floor and lift one at a time, except in the third move, which is a real jump.
 dance:(t,k,o)=>{const b=t*2.05+o.beat,B=Math.floor(b),f=b-B,m=Math.floor(B/8)%4,sd=B%2?1:-1,bo=ab(S(b*PI)),sw=S(b*PI),lift=S(f*PI),up=k.shoe?16:30,step={uL:sd<0?up*lift:0,uR:sd>0?up*lift:0,lL:sd<0?10*lift:0,lR:sd>0?10*lift:0},dip=(k.shoe?8:14)*(1-bo);
  if(m==0)return{...step,ty:dip,tx:-10*sw,tr:-5*sw,hr:-5*sw,aL:112+16*sw,aR:112-16*sw,fL:26+10*sw,fR:26-10*sw,bY:-7,mouth:'grin'};
  if(m==1){const L=Math.floor(B/2)%2,q=L?-1:1;return{uL:L?up*.8*bo:0,uR:L?0:up*.8*bo,lL:L?14*bo:0,lR:L?0:14*bo,ty:dip,tx:-q*10,tr:q*6,hr:-q*8,aL:L?120+6*bo:48,fL:L?14:-104,aR:L?48:120+6*bo,fR:L?-104:14,open:.6,bAL:L?-4:14,bAR:L?14:-4,mouth:'smirk'}}
  if(m==2){const{up:j,dip:d}=JUMP(f);return{y:-120*j,ty:20*d,r:sd*6*j,aL:44+74*j,aR:44+74*j,fL:24*j,fR:24*j,lL:30*j,lR:30*j,hr:-sd*6*j,shut:j>.3?1:0,bY:-8,mouth:'grin'}}
  return{...step,ty:dip,tx:14*sw,tr:7*sw,hr:-11*sw,aL:44+42*sw,aR:44-42*sw,fL:-18+24*sw,fR:-18-24*sw,mouth:'grin',bY:-4}}
};
class Puppet {
 constructor(el,name,o={}){this.el=el;this.o={beat:0,...o};this.build(name);
  this.v={...Z};this.mood='idle';this.t0=0;this.sp={a:0,v:0};this.cl={a:0,v:0};this.blink=2+Math.random()*3;this.step(0,.001,true)}
 build(name){const el=this.el,k=this.k=OUTFITS[name];this.id='pp'+(++uid);
  const pl=s=>{const q=k.plait,W=SIZE['lq_p'+s][0];return `<g data-p="plait${s}"><g transform="scale(${s=='L'?q.s:q.s} ${q.s}) translate(${-W/2} ${-q.py})">${im({p:'lq_'},'p'+s)}</g></g>`};
  const leg=s=>{const q=k.leg,cx=s=='L'?q.cx:SIZE[k.p+'legR'][0]-q.cx;return `<g data-p="leg${s}">${q.rect?`<rect x="-33" y="-52" width="66" height="86" rx="20" fill="#3b3034" stroke="${K}" stroke-width="5"/>`:''}<g transform="translate(${-cx} ${q.dy})">${im(k,'leg'+s)}</g></g>`};
  const shoe=s=>`<g data-p="leg${s}"><path d="M-15 -70V-6Q${s=='L'?-44:-20} 0 ${s=='L'?-42:-18} 13H${s=='L'?18:42}Q${s=='L'?20:44} 0 15 -6V-70Z" fill="${k.barefoot?k.skin:k.shoes||'#6b3f2a'}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></g>`;
  el.innerHTML=`<svg viewBox="${k.candle?"-200 -40 500":"-215 -40 430"} ${k.h+60}" xmlns="http://www.w3.org/2000/svg"><ellipse data-p="shadow" cx="0" cy="${k.h}" rx="150" ry="15" class="mascot-floor"/>${k.candle?`<radialGradient id="${this.id}g"><stop offset="0" stop-color="#ffd97a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></radialGradient>`:''}<g data-p="root">${k.shoe?shoe('L')+shoe('R'):leg('L')+leg('R')}<g data-p="torso">${k.back?`<g data-p="back"><g transform="${T(k.head)}">${im(k,'back')}</g></g>`:''}${k.cloak?`<g data-p="cloak"><g transform="${T(k.cloak)}">${im(k,'cloak')}</g></g>`:''}${arm(k,'L')}${arm(k,'R',this.id)}<g transform="${T(k.body)}">${im(k,'body')}</g>${k.plait?pl('L')+pl('R'):''}<g data-p="head"><g transform="${T(k.head)}">${im(k,'head')}</g>${face(k,this.id)}</g></g></g></svg>`;
  this.p={};el.querySelectorAll('[data-p]').forEach(n=>this.p[n.dataset.p]=n)}
 set(m){if(m!=this.mood){this.mood=m;this.t0=null}}
 step(t,dt,snap){const k=this.k,v=this.v,px=v.x+v.tx,py=v.y+v.ty,phr=v.hr;if(this.t0==null)this.t0=t;
  const calm=this.o.calm;const tt=calm?.3:t-this.t0,g={...Z,...MOOD[(k.as&&k.as[this.mood])||this.mood](tt,k,this.o)};
  if(k.rest&&this.mood=='idle')Object.assign(g,k.rest);
  if(k.glad&&this.mood=='right')Object.assign(g,k.glad);
  if(this.mood=='dance'){Object.assign(g,k.jig);if(k.stride)for(const n of['uL','uR','lL','lR'])g[n]*=k.stride}   // jig: a dancing face of their own; stride: smaller steps, so a long coat still covers the legs
  if(k.candle&&this.mood=='idle'){g.aR=34;g.fR=62;g.open=.95;g.px=0;g.bAL=g.bAR=-10;g.bY=-3;g.mouth='sad'}
  if(k.lash){if(g.fL<0){g.fL*=.55;g.aL*=.9}if(g.fR<0){g.fR*=.55;g.aR*=.9}}
  if(calm)g.y=g.x=g.r=g.tx=g.ty=g.uL=g.uR=0;
  const e=snap||calm?1:1-Math.exp(-dt*(this.mood=='dance'||this.mood=='right'?20:9));
  for(const n in g)if(typeof g[n]=='number')v[n]+=(g[n]-v[n])*e;
  if(g.mouth!=this.mm){this.mm=g.mouth;this.p.mouth.innerHTML=k.lip&&g.mouth!='grin'?M[g.mouth](k.mw).replaceAll(K,k.lip):M[g.mouth](k.mw)}
  // loose bits swing behind the movement
  const vx=(v.x+v.tx-px)/dt,vy=(v.y+v.ty-py)/dt,vh=(v.hr-phr)/dt;
  for(const[s,tg,st,dm]of[[this.sp,-v.r-v.tr-v.hr*.75+vx*.055,90,7],[this.cl,-v.tr*.6+vx*.03,60,6]]){s.v+=((tg-s.a)*st-s.v*dm)*Math.min(dt,.03);s.a+=s.v*Math.min(dt,.03)}
  if(calm){this.sp.a=this.cl.a=0}
  const lift=Math.max(-18,Math.min(26,vy*.035));
  const s=(n,a)=>this.p[n]&&this.p[n].setAttribute('transform',a),h=k.h,z=k.size||1,f=x=>x.toFixed(2);   // size: Hyde is smaller than Jekyll
  s('root',`translate(${f(v.x)} ${f(v.y)}) translate(0 ${h}) rotate(${f(v.r)}) scale(${f(v.sx*z)} ${f(v.sy*z)}) translate(0 ${-h})`);
  this.p.shadow.setAttribute('rx',f((150+v.y*.45)*z));this.p.shadow.setAttribute('cx',f(v.x));
  s('torso',`translate(${f(v.tx)} ${f(v.ty)}) rotate(${f(v.tr)} 0 ${k.hip})`);
  s('head',`translate(0 ${f(v.hy)}) rotate(${f(v.hr)} 0 ${k.chin-14})`);
  s('back',`translate(0 ${f(v.hy)}) rotate(${f(v.hr)} 0 ${k.chin-14})`);
  const a=k.arm,E=(w)=>`${w} ${a.cut}`,W=SIZE[k.p+'aLu'][0];
  s('armL',`translate(${-a.x} ${a.y}) rotate(${f(v.aL)})`);s('armR',`translate(${a.x} ${a.y}) rotate(${f(-v.aR)})`);
  s('foreL',`rotate(${f(v.fL)} ${E(a.ex)})`);s('foreR',`rotate(${f(-v.fR)} ${E(W-a.ex)})`);
  if(k.candle){const on=this.mood=='idle';this.p.candle.style.display=on?'':'none';const hx=W-(a.px-45),hy=SIZE[k.p+'aRf'][1]+a.cut-42;this.p.candle.setAttribute('transform',`translate(${hx} ${hy}) rotate(${f(v.aR+v.fR-v.tr-v.r)})`);this.p.glow.setAttribute('r',f(118+8*S(t*9)+5*S(t*23)))}
  if(k.leg){s('legL',`translate(${-k.leg.x} ${f(k.leg.y-v.uL)}) rotate(${f(v.lL)})`);s('legR',`translate(${k.leg.x} ${f(k.leg.y-v.uR)}) rotate(${f(-v.lR)})`)}
  else{s('legL',`translate(-46 ${f(h-14-v.uL)}) rotate(${f(v.lL*.8)} 0 -90)`);s('legR',`translate(46 ${f(h-14-v.uR)}) rotate(${f(-v.lR*.8)} 0 -90)`)}
  if(k.plait){const q=k.plait,r=v.hr*PI/180,cy=k.chin-14;for(const[n,sg]of[['plaitL',-1],['plaitR',1]]){const x=sg*q.x,y=q.y-cy;s(n,`translate(${f(x*Math.cos(r)-y*S(r))} ${f(cy+v.hy+x*S(r)+y*Math.cos(r))}) rotate(${f(this.sp.a-sg*lift+sg*-2)})`)}}
  if(k.cloak)s('cloak',`translate(0 300) rotate(${f(this.cl.a)}) scale(${f(1+Math.abs(lift)*.006)} 1) translate(0 -300)`);
  this.blink-=dt;if(this.blink<-.13)this.blink=2+Math.random()*3.5;
  const shut=v.shut>.5||(this.blink<0&&!calm),op=v.open;
  for(const[n,sg,ba]of[['L',1,v.bAL],['R',-1,v.bAR]]){
   this.p['eye'+n].style.display=shut?'none':'';this.p['shut'+n].style.display=shut?'':'none';
   s('pup'+n,`translate(${f(v.px)} ${f(v.py+1)})`);
   s('lid'+n,`translate(0 ${f(k.eye.ry*(1-2*op)-3)}) rotate(${f(sg*ba*.7)})`);
   s('brow'+n,`translate(0 ${f(v.bY)}) rotate(${f(sg*ba)})`)}
 }}

  // The pictures one outfit needs (the queen's plaits are also worn with the first gown).
  const pictures = (name) => {
    const k = OUTFITS[name];
    return Object.keys(SIZE).filter((n) => n.startsWith(k.p) || (k.plait && /^lq_p[LR]$/.test(n))).map((n) => `img/mascots/${n}.webp`);
  };
  return { Puppet, OUTFITS, SIZE, pictures };
})();

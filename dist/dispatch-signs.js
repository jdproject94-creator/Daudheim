import {rng} from './sector.js'

// Condensed signwriter's capitals, laid out on a ten by sixteen unit grid.
const strokes={
 A:'M0 16V4L4 0H6L10 4V16M0 9H10',B:'M0 0H7L10 3V6L8 8H0V0ZM0 8V16H7L10 13V10L8 8',
 C:'M10 4V3L7 0H3L0 3V13L3 16H7L10 13V12',D:'M0 0H6L10 4V12L6 16H0Z',
 E:'M10 0H0V16H10M0 8H8',G:'M10 4V3L7 0H3L0 3V13L3 16H10V9H6',
 H:'M0 0V16M10 0V16M0 8H10',I:'M5 0V16',L:'M0 0V16H10',N:'M0 16V0L10 16V0',
 O:'M3 0H7L10 3V13L7 16H3L0 13V3Z',P:'M0 16V0H7L10 3V6L7 9H0',
 R:'M0 16V0H7L10 3V6L7 9H0M5 9L10 16',S:'M10 2L8 0H3L0 3V6L10 10V13L7 16H2L0 14',
 T:'M0 0H10M5 0V16',U:'M0 0V13L3 16H7L10 13V0',V:'M0 0V6L5 16L10 6V0',
 '/':'M9 0L1 16'
}
export function freightSigns(g){
 const r=rng(937),ivory='#ffefd0',ochre='#bf8551',black='#151617'
 function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(text,x,y,w,h){
  const advance=c=>c==='I'?8:c===' '?9:16
  const span=[...text].reduce((n,c)=>n+advance(c),0)
  for(const shadow of [true,false]){
   g.save();g.translate(x,y+(shadow?4:0));g.scale(w/span,h/20)
   g.strokeStyle=shadow?'#0c0d0f':ivory;g.lineWidth=3.65;g.lineCap='square';g.lineJoin='bevel'
   for(const c of text){
    if(c!==' '){
     g.save();g.translate(c==='I'?-1:3,2);g.stroke(new Path2D(strokes[c]));g.restore()
    }
    g.translate(advance(c),0)
   }
   g.restore()
  }
 }
 function panel(y,h,c){
  fill(black,0,y,1024,h);fill('#73543e',5,y+5,1014,h-11);fill(c,9,y+9,1006,h-20)
  fill('#cca26a',12,y+10,1000,2);fill('#100e0ccc',12,y+h-16,1000,5)
  for(let i=0;i<h*2;i++)fill(i%2?'#cbb79312':'#0b080925',r()*966+12,y+12+r()*(h-30),r()*44,1+r()*2)
  for(const x of [27,997])for(const v of [y+26,y+h-28]){
   fill(black,x-7,v-5,15,16);fill('#897258',x-6,v-7,12,12);fill('#e4c9a1',x-4,v-7,8,3)
  }
  for(let i=0;i<155;i++)fill(i%3?'#996041':'#191719',r()*1014,y+(i%2?h-15:6)+r()*7,2+r()*9,1+r()*4)
 }
 panel(0,256,'#302e29')
 // A pitched loading shed enclosing a strapped crate.
 fill('#81462e',47,29,144,195)
 g.strokeStyle=ivory;g.lineWidth=12
 g.stroke(new Path2D('M59 111L119 61L179 111M72 112V183H166V112M88 130H150M119 130V180'))
 label('LONGHOUSE LOGISTICS',211,33,767,113)
 fill(ochre,216,158,758,4)
 g.font='900 54px sans-serif';g.textAlign='center';g.fillStyle='#ecd4aa'
 g.fillText('TROSSMEN   /   FREIGHT COOPERATIVE',595,217,752)
 panel(256,512,'#282e2b')
 label('ROUTE BOARD',275,279,474,60)
 for(let i=0;i<7;i++){
  const y=350+i*56
  fill('#998870',42,y,940,2)
  for(const x of [142,520,769])fill('#998870',x,y,2,56)
  g.font='bold 34px monospace';g.fillStyle=i?'#dac7a4':ivory
  if(i)g.fillText(String(i),94,y+40)
  else ['BAY','DESTINATION','WEIGHT','SEAL'].forEach((s,j)=>g.fillText(s,[94,330,645,876][j],y+40))
 }
 for(const [y,text,w,tone] of [[768,'DISPATCH',654,'#573424'],[896,'CARGO   /   RECEIVING',902,'#292e2c']]){
  panel(y,128,tone)
  label(text,512-w/2,y+21,w,84)
  if(w<700)for(const x of [53,854])for(const v of [55,69])fill(ochre,x,y+v,117,6)
 }
}

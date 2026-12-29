import {insignia} from './allegiances.js'
/* Each entry owns its own geometry and can be reused at any size. */
const path=(d,c,edge='',w=1)=>'<path d="'+d+'" fill="'+(c?'#'+c:'none')+'"'+(edge?' stroke="#'+edge+'" stroke-width="'+w+'"':'')+'/>'
const line=(d,c,w=1)=>path(d,'',c,w)
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="#'+c+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"/>'
const group=(t,b)=>'<g transform="'+t+'">'+b+'</g>'
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const mirror=b=>b+group('translate(100 0) scale(-1 1)',b)
const ink='16191b',coal='303537',steel='78807c',silver='bac2b9',linen='c5b797',nylon='756d52',olive='545542',rubber='242727',gold='ffc75a',orange='da6921'
const rivet=(x,y)=>dot(x,y,2,ink)+dot(x-.35,y-.45,1.14,silver)
const buckle=(x,y)=>group('translate('+x+' '+y+')',rect(-5,-4,10,9,ink,1.5)+rect(-4,-3,8,6,steel,1)+rect(-2.6,-2,5.2,4,ink)+rect(-1,-1.6,2,6,nylon))
// Left elevation, using the same coordinates as the playable Talon.
// The open stock, curved transverse magazine ribs and swept guard still
// separate at the small size used by a loot row.
const talon=group('scale(.49 .447) translate(-47 -193)',
 // Hinge, two through-cuts and the rubber butt.
 path('M577 234H615Q634 247 660 247H800V343H768L643 285L577 280ZM658 266L658 279L688 292L694 286V266L688 261H663ZM705 266L719 307L764 329L780 317L782 266L777 261H710Z','363b40',ink,4)+
 line('M615 237Q630 249 661 249H793M642 282L765 340M656 277L687 293L694 289M705 264L719 308L764 330L779 319',steel,3)+
 rect(793,246,18,98,rubber,4)+line('M796 250V337M807 251L805 311L808 338',steel,2)+
 rect(586,235,22,44,coal,4)+line('M590 236V274M600 256L602 268',steel,4)+
 // Pistol grip, trigger and paddle release.
 path('M529 280H581L573 304Q595 340 601 365L559 382L553 378L555 365L546 351L545 341L537 333V322L529 314Z',coal,ink,4)+
 path('M540 301L565 298L592 361L565 371L554 340Z','312e2c')+
 line('M575 349L555 311M564 378L595 365M481 279V310H529V280M512 280Q520 293 504 305M472 308L476 325',steel,5)+
 // Swept magazine and pressed transverse ribs.
 path('M406 272L465 299Q454 359 437 411L376 390Q398 344 406 272Z','22272b',ink,5)+
 rep(8,i=>group('translate('+(408-1.4*i-.18*i*i)+' '+(300+10.7*i)+') rotate('+(9+1.4*i)+')',
   rect(0,0,46,6,ink,2)+line('M0 0H45',steel,2.6)))+
 line('M417 293Q414 344 392 390M381 384L435 404M457 314L449 351',steel,3)+
 // Suppressor sleeve and hood.
 rect(55,233,190,36,'3f4449',8)+rect(56,254,180,11,coal,2)+
 rect(87,234,6,33,'625247')+rect(190,234,6,33,'564b40')+
 rect(94,233,96,34,'27282a',2)+rep(16,i=>line('M'+(95+i*6)+' 237l-5 22','383b3c',2.5))+
 line('M60 236H226M64 237V262M192 236V264M226 236V264',steel,4)+
 path('M65 232L69 203H82L87 232Z',coal,ink,3)+line('M68 229V205H79M68 219H83',silver,3)+dot(76,226,3,steel)+
 // Polymer fore-end and slide.
 rect(233,216,180,21,'505356',5)+line('M253 220H341',ink,6)+
 path('M234 229H399V284L328 274H236Z',coal,ink,4)+
 rep(23,i=>line('M'+(240+i*7)+' 231v'+(39+Math.max(0,i-12)),i%2?'43484a':'3a4044',4))+
 line('M238 230H395M237 220H260M343 217H395',steel,4)+
 rect(271,211,20,15,ink,2)+line('M273 213L289 215',silver,3)+rect(304,231,15,7,ink,3)+
 // Stamped steel cover, rear drum and selector.
 path('M400 217H575L586 227V278H569L558 291H529V279H473L466 309L400 284Z','42474a',ink,4)+
 path('M401 251H586V278H568L558 289H529V278H474L466 308L401 284Z','242a30')+
 path('M402 220H574L585 231V234H402Z','565e60')+
 rect(401,244,184,5,coal)+
 path('M541 216V204L559 198L575 207V217Z',rubber,ink,3)+
 line('M542 205L558 200L569 206M401 219H574L585 231M401 250H585M404 284L465 306',silver,3)+
 rep(4,i=>group('translate('+(418+40*i)+' 216)',rect(-3,0,8,30,rubber,3)+line('M-3 0V26',steel,3)))+
 line('M481 272L492 257H518',steel,4)+rivet(561,210)+
 line('M538 273L550 262L559 261',ink,9)+line('M538 270L550 260L558 259',steel,4)+
 dot(541,268,6,ink)+line('M539 270L543 266','a19980',2.5)+dot(564,259,3.4,'a44f39')+
 '<text x="420" y="272" fill="#d5d5cc" font-size="11" font-family="monospace">SP-TALON</text>')
// Project the KBP-9 left elevation into the shared sidearm viewBox.
const pm=group('translate(27 3) scale(.307) translate(-68 -289)',
 path('M173 381L187 438Q189 451 203 451H290L310 445M252 393Q274 429 233 439',null,ink,10)+
 line('M181 391L192 439Q194 446 204 446H290M256 397Q268 427 240 437',steel,3)+
 path('M76 354H426L441 394Q394 397 403 428L439 553V567L331 572Q332 537 323 506L291 403Q288 393 274 393H76Z',coal,ink,5)+
 path('M303 404Q353 386 391 448L421 546L344 550L304 421Z',rubber,ink,3)+
 rep(13,i=>line('M'+(316+i*3.4)+' '+(423+i*9)+'l'+(i<4?42+i*6:61)+' -2','404548',2.7))+
 path('M327 558H412L418 572L320 592L315 581L326 576Z',coal,ink,5)+
 line('M327 584L411 569M76 365H207M95 378H190',steel,4)+
 path('M76 408H90L93 390H139L146 400H168L172 411H182V433H171L169 446H94V440H76Z',coal,ink,6)+
 line('M78 410H92L96 392H136L141 406H166L168 416M119 412L135 417V441',steel,4)+
 rect(76,411,12,27,'464b50',2)+dot(114,400,8,ink)+line('M109 394L118 405',silver,2)+
 path('M408 341L429 316L440 325L426 343M83 303L88 290H104L109 302M372 306L378 290H393L398 306',coal,ink,4)+
 path('M70 309L77 301H203L206 308H258L262 301H413L431 358H79L70 351Z','50575b',ink,5)+
 path('M74 311L79 304H201L204 311H259L264 304H411L415 317H74Z',steel)+
 line('M79 304H201M265 304H410M74 344H259L269 338',silver,3)+
 path('M75 316H253L266 322V337L258 342H75Z',coal)+
 '<text x="89" y="337" fill="#181d21" font-family="monospace" font-weight="bold" font-size="21">KBP-9<tspan x="201" font-size="14">9x19mm</tspan></text>'+
 rep(8,i=>line('M'+(327+i*10)+' 319l12 38',ink,6)+line('M'+(331+i*10)+' 319l12 38',steel,2))+
 path('M220 365H324L322 376L233 385L222 380ZM350 369L403 361L413 380H352Z','505658',ink,4)+
 line('M232 366L318 369M357 371L399 365',steel,3)+dot(234,375,5,steel)+dot(405,371,3,'b78a73'))
// The Falcon and Metzger share the older, wood-grip profile.
const serviceBase=
 path('M65 33L67 63Q81 71 107 66L112 42M90 42Q85 55 92 58',null,steel,5)+
 path('M99 36L139 33L151 52L164 93L119 97L109 60L95 48Z',coal,ink,2.8)+
 path('M107 45Q136 29 145 50L158 90L123 94Z','713c29',ink,2)+
 path('M112 48Q134 33 142 50L151 85L125 89Z','975339')+
 rep(8,i=>line('M'+(115+i*1.3)+' '+(51+i*5)+'l25 -6','673620',1.5))+
 dot(133,66,10,'6b3828')+path('M132 58L135 63L141 63L136 67L138 73L132 70L127 74L128 67L123 64L130 63Z','c48353')+
 line('M126 94L161 90M113 44L125 41',silver,2)+
 rect(11,11,8,13,'404746',1)+rect(125,8,14,11,'404746',1)+
 path('M5 19L11 14H141L153 25L149 37L156 41L153 45L135 43L107 48L26 40L6 37Z','535d5d',ink,2.6)+
 path('M8 20L14 16H141L146 22H7Z',steel)+
 path('M7 31L147 29L144 38H7Z',coal)+
 rect(5,20,6,16,rubber,1)+rect(18,24,52,4,'485050')+
 line('M8 19L12 14H139M15 22H96M10 35H138M22 39L78 43',silver,1.7)+
 rep(7,i=>line('M'+(105+i*5)+' 19l-3 13',rubber,2.7))+
 dot(128,25,6,ink)+line('M126 26L139 22','979f98',3.2)+dot(119,23,1.8,orange)+rivet(90,39)
const round=group('translate(-10 0)',
 path('M7 27Q7 10 10 2Q15 10 14 27Z','b95d30',ink,1)+line('M9 13L9 27','e59356',1.9)+
 path('M5 24H15L16 34L19 39V75H15V78H19V82H1V78H5V75H1V39L5 34Z','b18a44',ink,1.6)+
 path('M10 25L15 26L16 34L18 39V74H10Z','806037')+
 path('M7 25H9V34L7 39V74H4V39L7 34Z','ffe293')+
 line('M5 34H15M1 40H18M2 73H17M3 80H17',gold,1.5)+
 line('M12 26V34L15 40V72','a88244',2))
const ammo=group('translate(14 20) rotate(-15) scale(.91)',round)+group('translate(86 20) rotate(15) scale(.91)',round)+group('translate(50 4) scale(1.09)',round)
const rounds=
 path('M6 37L24 19L91 25L94 63L79 80L8 76Z',olive,ink,2)+
 path('M6 37L24 19L91 25L77 43Z','a79b71')+
 path('M6 37L77 43L79 80L8 76Z','797656')+
 path('M6 42L77 48V57L7 52Z','cdaa5f')+
 path('M78 47L92 30V38L78 55Z','866626')+
 line('M6 37L24 19L91 25M7 37L77 43L90 27M77 43L79 79',linen,1.7)+
 group('translate(39 18) rotate(4)',rect(0,0,18,63,'4a513e')+rect(2,1,4,58,'686d55')+buckle(9,34))+
 group('translate(20 34) rotate(-8) scale(.63)',round)+group('translate(36 34) rotate(-8) scale(.63)',round)+
 path('M55 60L74 61V73L56 72Z',linen)+line('M59 63L71 64M59 66L67 67M59 69L71 70',olive,1.1)
const kit=
 path('M32 26V13Q32 9 37 9H63Q68 9 68 13V26H59V17H41V26Z',coal,steel,1.8)+
 rect(6,22,88,65,ink,9)+rect(7,20,86,62,'852f23',8)+
 rect(10,22,80,55,'ac402a',8)+path('M10 45L19 23H81L88 30L24 34Z','ce5738')+
 rep(2,i=>group('translate('+(14+63*i)+' 20)',rect(0,0,9,64,rubber,1)+rect(1,1,6,58,'4d4231')+rect(3,1,2,58,nylon)+buckle(4.5,42)))+
 rect(27,31,46,41,'96301e',5)+rect(43,34,14,34,'efebd0',1)+rect(32,44,36,13,'efebd0',1)+
 line('M30 34L34 32H67M26 23H76M9 39V29L13 24','e98a53',2.3)+
 line('M10 74L13 78H87L91 74','4f231d',2.4)
const box=
 path('M18 34L15 7M75 42L84 6M68 33V14',null,steel,3)+
 line('M15 11L17 27M84 8L80 24',silver,1.3)+
 rect(11,21,12,11,coal,2)+rect(71,21,11,12,coal,2)+
 path('M8 31L19 24H91L94 80L82 90H8Z','743821',ink,2)+
 path('M8 31L19 24H91L82 33Z','ffb95d')+
 rect(7,31,77,59,'b45020',4)+rect(10,34,70,48,orange,2)+
 rect(13,35,65,44,'a04621',3)+rect(14,37,63,40,'df7129',3)+
 rect(24,45,42,23,ink,3)+rect(27,48,36,15,'34413e',1)+
 line('M30 56H34L37 52L41 59L44 50L47 61L52 54L54 56H60','94d990',1.7)+
 rep(2,i=>group('translate('+(6+i*66)+' 30)',rect(0,0,12,60,coal,2)+rect(2,3,6,53,steel)+
 rect(2,21,8,24,rubber)+buckle(6,25)+rivet(6,6)+rivet(6,54)))+
 path('M30 86V78H58V86H53V83H35V86Z',ink)+line('M23 38H68M15 28H58','f9bf6e',1.7)+dot(64,72,2,gold)
// Dornwald canteen. Keep the split stencil and offset leather strap legible at belt scale.
const water=rect(40,9,20,10,steel,2)+rect(38,4,24,9,rubber,2)+
 rep(6,i=>rect(40+3.5*i,5,1.6,6,'606259'))+line('M40 4H60M40 15H60',silver,1.8)+
 path('M39 17Q16 22 16 40V78Q16 95 31 95H69Q84 95 84 78V40Q84 22 61 17Z','49544a',ink,2)+
 path('M18 36Q19 23 39 18H60Q36 22 32 36Z','818575')+
 line('M21 30Q26 23 40 19M44 18H59M20 87Q24 93 36 93H68','b7b6a4',2)+
 rect(15,34,70,51,'302f26',5)+rect(16,36,67,46,olive,4)+rect(20,37,51,44,'68684e',3)+
 line('M19 36H78M19 80H79M24 40V75','918969',1.6)+line('M73 39V78','383c2e',3)+
 path('M42 44Q27 64 42 64Q57 64 42 44Z','e1d6b3')+line('M34 60L49 52',olive,2.1)+
 line('M28 53Q30 42 40 41M44 41Q55 43 56 53M56 57Q54 67 44 68M40 68Q30 67 28 57','b7ae8d',1.5)+
 rect(29,71,26,3.6,'bf542f')+rect(58,34,10,49,'382b20',1)+rect(59,35,7,46,'62442d',1)+
 rect(56,39,14,13,'b09a6d',1)+rect(58,41,10,9,'38291d')+line('M57 45H69M63 44V50','b39057',2)+
 rep(4,i=>dot(63,56+i*5,1.3,ink))+dot(63,77,2.4,'b99f72')
const ration=group('rotate(-9 50 45)',
 path('M16 10H82L78 19L82 76L85 91H16L20 80L15 22Z','877458','473e26',2)+
 path('M23 14H79L75 30L79 72L76 87L23 85L26 70L21 23Z','aa9665')+
 line('M18 15H80M21 86H80M26 19L30 80M78 30V81','d4c494',2)+
 rect(27,28,42,39,'504c38',2)+rect(31,32,34,30,linen)+
 path('M35 35H61V39H35ZM35 42H56V44H35ZM35 53H60V55H35ZM35 58H52V60H35Z',olive)+
 rep(5,i=>rect(33+i*5,71,3,7,ink)))
const tin=(base,label,accent,h,coffee=false)=>group('translate(50 50) scale('+h+' 1) translate(-50 -50)',
 rect(21,9,58,82,base,8)+rect(29,12,5,72,accent)+rect(64,11,9,78,'1f1c19')+
 rect(20,25,60,50,label)+rect(27,26,6,48,accent)+rect(68,26,9,48,base)+
 rect(19,8,62,7,steel,3)+rect(19,84,62,8,steel,3)+
 line('M22 9H72M22 85H75M24 17H72M24 80H72',silver,2)+
 line('M24 29H76M24 70H76',linen,2)+
 (coffee?path('M35 46H58Q55 67 47 63Q36 62 35 46ZM56 48Q72 46 56 56Z',linen)+line('M42 33L44 40M49 35L50 41',linen,2):
 path('M37 60Q31 46 43 41T65 46L56 61Z','702e1c',linen,2)+dot(45,49,6,'e9ae85')+dot(45,49,3,linen)))
const coffee=tin('683326','9b5329','d28551',.95,true)
const stew=group('translate(0 9) scale(1 .86)',tin('4f513c','877f4e','b3af74',1.28))
const tusk=path('M17 28Q23 80 82 12Q76 91 15 86L6 73Z','b7a37e','433022',2)+path('M17 28Q23 80 82 12Q57 68 15 75Z','f4e3b8')+
 line('M20 72Q52 66 70 41','f9f2db',4)+path('M17 28L28 43L17 86L5 73Z','906a54')+line('M17 40L10 73L16 79M24 45L19 66','644733',3)
const dogHide=path('M26 6L45 19L57 14L75 8L83 19L75 30L80 55L91 75L69 90L52 80L28 91L12 80L24 53L19 35L12 21Z','6e4730',ink,2)+path('M24 8L43 24L78 12L76 19L55 32L65 64L79 76L70 83L50 73L30 85L22 73L36 54L33 28L18 21Z','a4764f')+
 rep(7,i=>line('M'+(30+i*6)+' '+(26+i%3*4)+'l-3 20l8 29','cc9c73',1.75))
const gland=path('M36 22Q52 24 56 8L68 11L63 33L77 36Q97 67 64 86L48 91L22 79L10 54L19 30Z','784264','361b33',2)+
 path('M27 33L45 30L68 39L75 59L52 77L30 69L20 49Z','b86383')+
 line('M54 22L48 44L34 57L39 69M28 40L48 44L67 55L74 71','6b2c51',4)+
 dot(30,39,9,'de9cad')+dot(30,37,3,'f7d7ed')+dot(61,65,8,'d578a2')+dot(61,65,3,'f3b5cd')
const scrap=rect(18,12,67,76,'38443a',3)+rep(3,i=>rect(23,21+i*16,52,10,'857543',1))+
 group('rotate(30 48 54)',rect(23,35,53,54,coal,4)+rep(6,i=>rect(28+i*8,32,3,60,silver))+rect(25,40,46,42,ink,4)+
 rep(4,i=>rect(32,46+i*8,34,3,steel))+dot(51,57,10,'57644d')+dot(51,57,4,gold))
const spark=rep(7,i=>group('rotate('+(i*360/7)+' 50 50)',path('M50 42L39 34L45 25L42 9L57 27L51 31L59 48Z','37abc4','a0f4ff',2)))+dot(50,50,14,'d8fbff')+dot(50,50,9,'51d2f3')+dot(50,50,6,'efffff')
const heart=path('M11 34L31 13L57 7L79 19L90 47L69 84L35 89L20 65Z','7d3024','e47439',2)+
 path('M33 17L44 33L65 23L75 38L57 53L73 76L47 64L38 79L35 57L16 45L37 41Z','e65c27')+
 path('M23 44L44 39L65 27L55 50L64 64L50 57L37 68L41 54Z','ffcc56')+dot(48,48,7,'fff6c7')
const lens=rep(4,i=>group('rotate('+(i*45)+' 50 50)',line('M50 7C74 5 75 95 50 93C25 95 25 5 50 7Z',i%2?'86c194':'75ecbd',4)))+
 dot(50,50,20,'275850')+dot(50,50,12,'a7fee4')+dot(50,50,7,'437563')+dot(48,45,4,'cafff7')
const relic=rep(9,i=>group('rotate('+(i*40)+' 50 50)',path('M40 19L54 3L58 26Z','ae74e8','d7c4ff',1.4)))+
 dot(50,50,32,'bd87e0')+dot(50,50,29,'f6ecff')+dot(50,50,26,'120c23')+line('M31 52Q39 69 62 64','b960f2',2.8)
const shells=rep(3,i=>group('translate('+(9+i*27)+' '+(i===1?12:22)+')',rect(0,0,25,63,'772a1b',2)+rect(2,0,17,61,'b44b2e',2)+rect(6,3,4,52,'de7542')+
 rect(-1,48,26,15,'c88937',2)+rect(2,50,8,12,gold)+line('M0 63H25',linen,3)))
const nato=group('translate(5 10) rotate(-12 45 60) scale(.88)',ammo)+rect(49,36,43,9,'69aada',1)
const warsaw=group('translate(5 12) rotate(10 45 60) scale(.87)',ammo)+rect(49,36,43,9,'c9754d',1)
// Compact M43 brass, strapped together in russet cloth.
const m43=rep(3,i=>group('translate('+(24+26*i)+' '+(i===1?4:9)+') scale(1.31 1.04)',round))+
 path('M9 48L91 44V62L9 66Z','84412b',ink,1.8)+line('M10 50L89 46M10 64L90 60','c27b4f',1.7)+
 path('M56 46L65 45L58 63L49 64Z','ecc078')+path('M71 45L80 45L73 62L64 62Z','ecc078')
const long=group('translate(32 2) scale(1.2 1.18)',round)+group('translate(62 6) scale(1.2 1.1)',round)

// Recognizable profiles matching the fitted first-person sights and furniture.
const arms={
 ulf:['a0653c','744124','post',34,0,39],norn:['b1aba1','733f23','rib',8,0,1],brine:['9c8a7e','565747','post',54,0,49],
 lance:['978d6c','49483d','prism',16,0,24],rook:['586b70','383d41','post',89,1,32],eiger:['9c998c','434a50','scope',1,0,17],
 vektor:['71765d','955539','post',59,0,28],
 grom:['a35a48','763627','rib',78,0,43],
 berkut:['847f55','64442a','post',24,0,53],
 jackal:['b49f81','625543','prism',27,0,36],
 wraith:['687783','3a4a57','post',49,0,26],
 volk:['94624d','5d4134','scope',18,1,20],
 lynx:['7b9597','8f9d98','scope',3,0,24]
}
function rifle(id,bare=false){
 const [tone,grip,sight,start,mute,mag]=arms[id],scope=sight==='scope',drum=id==='berkut'||id==='brine',wood=['volk','ulf','norn'].includes(id)
 const magX=173-mag/2
 return rect(start,34,175-start,10,steel,2)+line('M'+start+' 35H141',silver,2)+
  rect(start-2,mute?29:31,mute?73:21,mute?21:16,coal,3)+
  line('M'+start+' 33h'+(mute?69:18),silver,2)+
  rep(mute?2:3,i=>rect(start+3+i*(mute?58:6),mute?30:32,3,mute?19:14,rubber))+
  path('M239 31L296 30L305 25H370L379 80H351L317 58H243Z',wood?grip:tone,ink,2)+
  path('M266 40H353V52L304 49L269 54Z',wood?nylon:coal)+
  rect(364,27,14,53,rubber,2)+line('M367 30L370 76M253 32H302',silver,2)+
  path('M214 50L242 50L252 91L227 96Z',grip,ink,2)+
  line('M196 49L199 70L221 68M211 50Q206 58 211 65',steel,4)+
  (drum?rect(145,51,55,46,grip,4)+rep(5,i=>rect(150+i*10,60,5,33,rubber,1)):
  group('translate('+magX+' 47) skewX(-9)',rect(0,0,mag,scope?30:49,grip,3)+rep(3,i=>rect(3+i*(mag-6)/3,8,3,scope?18:35,rubber,1))+rect(0,scope?25:43,mag,5,steel)))+
  path('M92 29L168 25L248 28L261 40L247 57H145L135 53H91Z',tone,ink,2)+
  rect(92,29,58,26,wood?grip:coal,2)+rep(6,i=>rect(96+i*9,34,4,14,tone,1))+
  rect(157,39,79,7,rubber,2)+line('M160 29H238M172 47H215M98 30H142',silver,2)+
  rivet(242,45)+rivet(161,49)+rect(152,24,85,5,ink,1)+rep(12,i=>rect(153+i*7,23,4,3,steel))+
  (bare?'':scope?rect(150,9,98,14,steel,2)+rect(143,4,28,22,coal,3)+rect(232,6,24,19,coal,3)+rect(199,2,16,20,rubber,2)+
  line('M147 7H168M178 11H229M236 9H253',silver,2)+rect(145,8,4,13,id==='volk'?orange:'6fcedd'):
  sight==='post'?path('M95 31V14H104L111 30Z',steel,ink,1):sight==='rib'?rect(89,23,150,5,rubber):
  rect(183,5,sight==='reflex'?25:40,21,coal,4)+rect(185,9,4,14,sight==='prism'?'8defde':orange)+line('M191 8H204',silver,2))+
  (id==='berkut'?line('M95 46L65 60H114',steel,4):'')
}
const falcon=group('translate(0 15) scale(1 .85)',serviceBase)+rect(106,19,13,7,coal,1)+rect(30,18,5,9,steel)+rect(23,28,84,12,'96937e',2)+rect(32,38,67,6,coal)
// Rotate the bow into the long-gun slot. The open limb and crossed
// cables remain readable in the small market thumbnail.
const halfBow=path('M92 31L68 14L52 16L25 32L12 47L18 51L39 33L56 26L67 26L83 41Z',olive,ink,2)+
 line('M20 42L46 24L64 21L86 34',silver,2)+line('M42 25L47 31M46 23L51 29',orange,3)+
 dot(16,52,14,ink)+dot(16,52,11,steel)+dot(16,52,8,ink)+line('M9 51L23 53M16 45V59',nylon,2)+dot(16,52,3,gold)
const bow=line('M16 62H194M16 52L194 41M16 41L194 52',silver,1.6)+
 halfBow+group('translate(210 0) scale(-1 1)',halfBow)+
 path('M74 24H86L97 32H115L126 25H138L120 43H92Z',coal,ink,2)+
 rect(94,30,22,15,'72422b',3)+rep(4,i=>line('M'+(96+5*i)+' 34l3 9',nylon,2))+
 line('M91 16V60',silver,2)+path('M86 16L91 4L96 16Z',steel,ink,1)+rect(88,52,6,8,orange,1)
const arrows=rep(3,i=>group('translate('+(i*11-10)+' 0) rotate(32 50 50)',
 line('M50 7V97',steel,4)+line('M49 7V97',silver)+path('M42 17L50 0L58 17Z',silver,ink)+
 path('M46 76L50 69L54 76V93H46Z',i===1?orange:olive,ink)))
const items={bow,arrows,val:talon,pm,ammo,rounds,kit,box,water,ration,coffee,stew,tusk,dogHide,gland,scrap,spark,heart,lens,relic,shells,nato,warsaw,m43,long,falcon}
for(const id in arms)items[id]=rifle(id)
function illustration(id,m,w){
 // Generated by tools/stk-icon.mjs and tools/fm500-icon.mjs. The HUD and traders share the transparent
 // sprite. Only the inventory tile paints a grid and the equipment labels.
 if(id==='knife')return ['0 0 380 100','<image width="380" height="100" href="fm500-profile.webp"/>']
 if(id==='stk47')return ['0 0 380 100','<image width="380" height="100" href="stk-'+(m?.optic==='holo1'?'holo':'iron')+'.webp"/>']
 if(id==='bow')return ['0 0 210 69',bow]
 if(!m||!Object.keys(m).length)return ['0 0 '+w+' 100',items[id]||'']
 const pistol=w===170,kbp=id==='pm',isTalon=id==='val',parts=arms[id],small=m.optic==='arc1'||m.optic==='holo1'
 const factory=parts&&m.optic?rifle(id,true):items[id]
 let additions='',left=0,top=0,bottom=100
 if(m.optic){
  const x=kbp?117:pistol?122:isTalon?215:199,y=kbp?7:pistol?14:isTalon?12:24
  const dotSight=m.optic==='holo1'?path('M-21 0V-14L-13 -20H10L19 -12V0Z',coal,ink,2)+rect(-18,-14,6,12,'87a3a8',2)+line('M-12 -17H9L15 -11',silver,2)+rivet(7,-6):rect(-18,-21,36,22,coal,3)+rect(-13,-17,24,10,'682c2a',2)+rect(-18,-18,5,14,'ed634b',1)+line('M-17 -20H15',silver,1.8)+rivet(7,-6)
  const large=m.optic==='K8',lens=large?58:37
  const scope=rect(-lens,-19,2*lens,14,steel,2)+rect(-lens-7,-25,23,26,coal,3)+rect(lens-16,-21,24,21,coal,3)+rect(-8,-28,16,25,rubber,2)+rect(-lens-5,-22,4,17,large?'6fcedd':'eb983d')+line('M'+(-lens+2)+' -23h13M-8 -27H7M'+(lens-13)+' -19h17',silver,1.6)
  additions+=group('translate('+x+' '+y+')',rect(-23,-7,46,8,ink,1)+(small?dotSight:scope))
  top=Math.min(0,y-(small?24:30))
 }
 if(m.muzzle){
  const x=kbp?27:parts?parts[3]+3:7,y=kbp?15:pistol?id==='falcon'?37:27:39
  const length=m.muzzle==='tube'?74:m.muzzle==='brake'?26:19
  left=Math.min(0,x-length-2)
  additions+=group('translate('+(x-length)+' '+y+')',rect(0,-9,length+4,19,coal,3)+line('M3 -7h'+length,silver,1.45)+rect(length-8,-10,8,21,rubber,1)+(length>30?rect(4,-10,5,21,ink,2):rep(3,i=>rect(i*5,-5,3,12,ink))))
 }
 if(m.grip){
  const vertical=m.grip==='front'
  additions+=group('translate(117 '+(isTalon?36:52)+')',rect(-17,-1,39,9,coal,2)+
    (vertical?rect(-10,6,21,39,rubber,3)+rep(5,i=>rect(-11,11+i*6,22,3,steel,1)):path('M-16 4L22 4L-16 37L-24 31Z',rubber,ink,1)+line('M-14 31L11 9',steel,2)))
 }
 if(m.rail)additions+=kbp?dot(31,44,2.2,'ed634b'):group('translate('+(pistol?'21 46':isTalon?'108 29':'86 44')+')',rect(-12,-5,35,13,rubber,3)+rect(-13,-3,6,9,'ee4025')+line('M-5 -3H17',silver,2))
 if(m.stock)additions+=group(isTalon?'translate(0 2) scale(1 .86)':'translate(0 0)',rect(301,21,61,14,rubber,4)+line('M303 23H357',steel,1.5)+rect(359,23,19,60,coal,4)+rep(5,i=>rect(363,31+i*9,13,3,steel,1)))
 if(m.mag){
  const deep=m.mag==='longmag'
  additions+=group(kbp?'translate(119 91) rotate(-10)':isTalon?'translate(175 91) rotate(17)':pistol?'translate(141 93)':'translate(164 91)',rect(-18,-3,37,deep?17:7,coal,2)+rect(-18,deep?10:0,37,5,deep?steel:orange,1))
  bottom=(deep?112:100)+(isTalon?6:0)
 }
 return [[left,top,w-left,bottom-top].join(' '),factory+additions]
}
// Standard quartermaster portraits, one atlas shared by shop, locker and bag.
// Cap retains its embroidered Trossmen mark when printed outside inventory.
export const plateIds='hood halo breach salet brim oath marten cap skarn thorn cowl vest scout heavy ghost eclipse winter bastion ion reeds pack cache sling reliquary saga loden bracken'.split(' ')
export function equipmentPrint(id,dye=1){
 let i=plateIds.indexOf(id)
 if(i<0)return ''
 if((id==='hood'||id==='vest')&&[0,2,3,4].includes(dye))i=plateIds.length+2*[0,2,3,4].indexOf(dye)+(id==='vest'?1:0)
 return '<svg viewBox="0 0 96 96" aria-hidden="true" style="overflow:hidden"><image x="'+(-96*(i%6))+'" y="'+(-96*Math.floor(i/6))+'" width="576" height="576" style="image-rendering:pixelated" href="quartermaster69.webp"/></svg>'
}
export function icon(id,mounts){
 if(id!=='cap'&&plateIds.includes(id))return equipmentPrint(id)
 const width=id==='val'||id==='knife'||arms[id]?380:id==='pm'||id==='falcon'||id==='kestrel'?170:100
 const [view,art]=illustration(id,mounts,width)
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>'
}


// Specialist kit gets its own silhouette in both the backpack and the market.
const shade=(s,h)=>'<g style="filter:'+h+'">'+s+'</g>'
const trossmanCap=path('M14 63L17 36L30 18L57 11L78 17L89 36L90 60L80 65L73 59L45 51L29 59Z','515e3e',ink,2)+
 path('M15 55L24 31L40 19L57 17L43 33L45 48Z','74805e')+
 path('M17 57Q51 38 85 56L73 64Q44 54 26 77L9 72L4 68Z','343929',steel,2)+
 path('M15 57Q44 44 75 54L45 57L24 71L5 68Z','878860')+
 rect(28,31,20,14,'343a27',2)+group('translate(31 32) scale(.14 .12)',insignia[4].map(poly=>path('M'+poly.join(' ')+'Z','dfbc7a')).join(''))+
 line('M36 21L48 15L57 15M55 46Q52 22 61 15M13 65L24 59',linen,1.6)
const seal=dot(50,46,12,gold)+dot(48,45,11,rubber)+line('M60 46L69 46','ffe6a1',2)
const dial=dot(50,50,28,steel)+dot(50,50,24,ink)+dot(50,50,21,'ded3ae')+line('M38 38L50 50L63 45',ink,3)
Object.assign(items,{
 cap:trossmanCap,
 kestrel:group('translate(1 14) scale(.79)',serviceBase)+rect(115,31,49,15,coal,2)+rect(113,29,12,19,steel),
 watch:rect(34,4,32,92,nylon,3)+dial,locket:line('M11 6L50 54L89 6',gold,4)+dot(50,65,26,gold)+dot(50,65,20,nylon)+seal,
 wire:rep(5,i=>group('translate('+i*3+' '+i*4+')',dot(42,39,33,'a2673a')+dot(42,39,24,coal))),
 tape:rect(5,21,90,58,steel,5)+rect(11,26,78,29,linen,2)+rect(23,39,54,14,coal,5)+mirror(dot(30,46,5,silver)),
 battery:rect(33,9,34,10,steel)+rect(28,15,44,72,olive,5)+rect(28,15,44,21,orange,2)+line('M43 26H57M50 19V33M43 76H57',linen,3),tobacco:shade(ration,'sepia(.9)'),bolts:scrap,
 sample:rect(31,14,38,73,'92a2ac',7)+rect(30,11,40,12,coal)+rect(34,42,32,40,'764982',5)+rect(39,28,4,50,linen),
 deerAntlers:mirror(path('M46 90L41 75L18 56L9 31L9 9L14 27L22 38L24 15L28 29L26 46L39 59L36 35L41 25L41 43L48 57L47 74L51 84Z','896644',ink,2)+line('M47 82L44 67L23 50L13 30M24 48L26 22M44 62L39 43',linen,3)+line('M42 89L51 85','dac392',5)),
 deerHide:path('M18 9L36 21L49 15L63 21L82 7L90 20L75 41L77 62L91 80L76 92L62 79L49 87L37 80L21 94L10 81L24 62L26 40L12 21Z','a56d4b',ink,3)+path('M24 20L41 29L49 21L66 30L79 20L64 46L71 70L58 64L49 81L39 63L26 73L35 48Z','76492f')+path('M31 71L45 62L49 78L55 62L69 71L63 78L49 85L37 78Z','c6ab81'),
 antler:mirror(line('M47 82L22 55L11 12M23 56L29 19M37 72L39 36',linen,7)),fins:shade(tusk,'hue-rotate(145deg)'),pelt:shade(dogHide,'brightness(1.45)'),coil:spark,mist:shade(gland,'hue-rotate(80deg)'),eye:shade(relic,'hue-rotate(-114deg)')
})

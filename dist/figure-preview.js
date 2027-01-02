// The editable character mirror has its own readable, antialiased inspection
// resolution. Keep the stylized contact/gear portrait print independent.
export function figurePreview({creating=false,close=false,cssHeight=0,dpr=1}={}){
 if(!creating)return {height:close?180:356,ink:close}
 const density=Math.min(1.5,Math.max(1,Number.isFinite(dpr)?dpr:1))
 const pixels=Math.ceil(Math.max(0,Number.isFinite(cssHeight)?cssHeight:0)*density)
 return {height:Math.min(960,Math.max(608,pixels)),ink:false}
}

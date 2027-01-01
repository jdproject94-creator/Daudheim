// A single 72-pixel print for both the contact mark and larger dialogue art.
// The pattern stays in print coordinates so a moving actor cannot make it crawl.
const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
const grounds={
 Merc:[107,132,143],enemy:[174,88,59],Scientist:[95,149,145],
 Seeker:[130,141,99],Remnant:[180,128,73],Draugr:[156,144,111]
}
const ramp=[[18,23,30],[32,37,44],[51,53,54],[77,73,66],[105,95,79],
 [138,124,105],[173,155,130],[209,190,157],[238,222,188],[255,240,201]]
export function inkPortrait({width:w,height:h,data:a},team,transparent=false){
 const base=grounds[team]||grounds.Draugr
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(x+y*w)*4,j=(x&3)+4*(y&3),noise=matrix[j]-7.5
  if(a[i+3]<128){
   if(transparent)continue
   // Screen-printed field colour, worn diagonal hatch and a light edge
   // behind the unlit side of the jaw.
   const u=x/w,v=y/h,edge=x>0&&a[i-1]>127||x<w-1&&a[i+7]>127||y>0&&a[i+3-w*4]>127||y<h-1&&a[i+3+w*4]>127
   const band=(u+.38*v),stripe=(x+y)%7===0
   const f=.56+u*.54-v*.28+(band>.78&&band<.85?.23:0)+(stripe?.11:0)
   for(let k=0;k<3;k++)a[i+k]=edge?[32,30,28][k]:Math.round((base[k]*f+noise*.95)/12)*12
   continue
  }
  const l=.25*a[i]+.625*a[i+1]+.125*a[i+2]
  const index=Math.max(0,Math.min(9,Math.floor((l*1.19+noise*1.06)/27)))
  const colour=ramp[index]
  for(let k=0;k<3;k++)a[i+k]=colour[k]+Math.round((a[i+k]-l)*.062)*8
 }
 if(!transparent)for(let i=3;i<a.length;i+=4)a[i]=255
}

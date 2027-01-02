import json
d=json.load(open('pos.json'))
open('sp.html','w').write('''<!doctype html><meta charset=utf-8><style>@font-face{font-family:Poppins;font-weight:700;src:url(fonts/Poppins-Bold.ttf)}body{margin:0}</style><canvas id=c width=1920 height=1080 style="width:1280px;height:720px"></canvas><script>window.KS=1;const D='''+json.dumps(d)+'''</script><script src=lib.js></script><script src=pieces.js></script><script>
document.fonts.load('700 40px Poppins').then(()=>setTimeout(()=>{
const out=document.getElementById('c').getContext('2d'),Q=200;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
function wood(c,x,y,a,b){c.fillStyle=a;c.fillRect(x,y,Q+1,Q+1)}
function side(P,f0,top,hl){const v=document.createElement('canvas');v.width=1920;v.height=1080;const c=v.getContext('2d');const X=f=>(f-f0)*Q,Y=r=>(top-r)*Q+8; // rank index
 for(let f=0;f<10;f++)for(let r=8;r>0;r--){const fi=Math.floor(f0)+f,x=X(fi),y=Y(r);if(x>1920||x<-Q||y>1080||y<-Q)continue;const dark=(fi+r)%2===1;wood(c,x,y,dark?'#b17e59':'#ecd4af',dark?'#3d1a08':'#a87433')}
 return{v,c,X,Y}}
const SH={};function shaded(k,w){if(SH[k+w])return SH[k+w];const a=pieceSprite(k,w),v=document.createElement('canvas');v.width=v.height=450;const c=v.getContext('2d');c.drawImage(a,0,0);c.globalCompositeOperation='source-atop';
 let g=c.createLinearGradient(90,60,370,400);if(w){g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.45,'rgba(240,220,180,.18)');g.addColorStop(1,'rgba(150,100,50,.55)')}else{g.addColorStop(0,'rgba(170,175,200,.75)');g.addColorStop(.35,'rgba(90,92,110,.5)');g.addColorStop(1,'rgba(0,0,0,0)')}c.fillStyle=g;c.fillRect(0,0,450,450);
 return SH[k+w]=v}
const pcs=(c,P,X,Y)=>{for(const k in P){const f='abcdefgh'.indexOf(k[0]),r=+k[1],x=X(f)+Q/2,y=Y(r);if(x<-Q||x>2100||y<-Q||y>1080)continue;const t=P[k];c.save();const z=Q*1.12;c.imageSmoothingQuality='high';c.drawImage(pieceSprite(t.toLowerCase(),t!==t.toLowerCase()),x-z/2,y+Q/2-z/2,z,z);c.restore()}};
const PY=+(new URLSearchParams(location.search).get('py')||.93);
function tint(c,x,y,col){c.save();c.globalAlpha=.82;c.fillStyle=col;c.fillRect(x,y,Q,Q);c.restore()}
function arrow(c,a,b,w,col,dark){const an=Math.atan2(b[1]-a[1],b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);c.save();c.translate(...a);c.rotate(an);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=22;c.shadowOffsetY=8;const h=w*1.35,l=w*2;c.beginPath();c.moveTo(0,-w/2);c.lineTo(L-l,-w/2);c.lineTo(L-l,-h);c.lineTo(L,0);c.lineTo(L-l,h);c.lineTo(L-l,w/2);c.lineTo(0,w/2);c.closePath();c.fillStyle=col;c.fill();c.shadowColor='transparent';c.lineWidth=7;c.strokeStyle=dark;c.stroke();c.restore()}
function badge(c,x,y,t,col,r=64){c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=22;c.shadowOffsetY=8;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.shadowColor='transparent';c.lineWidth=8;c.strokeStyle='#fff';c.stroke();c.fillStyle='#fff';c.font='700 '+r*1.25+'px Poppins';c.textAlign='center';c.fillText(t,x,y+r*.44);c.restore()}
function plate(c,x,y,w,h,num,sub,col,up,rot){c.save();c.translate(x+w/2,y+h/2);c.rotate(rot);c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=45;c.shadowOffsetY=18;const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.beginPath();c.roundRect(-w/2,-h/2,w,h,46);c.fill();c.shadowColor='transparent';c.lineWidth=9;c.strokeStyle=col[2];c.stroke();
 c.textAlign='center';c.save();c.transform(1,0,-.14,1,0,0);c.font='700 '+h*.66+'px Poppins';c.fillStyle='#fff';c.fillText(num,-8,h*.14);c.restore();c.font='700 '+h*.24+'px Poppins';const tw=c.measureText(sub).width;c.fillStyle=col[3];c.fillText(sub,-h*.14,h*.4);const ax=tw/2+h*.04,ay=h*.315,r=h*.115;c.fillStyle=col[3];c.beginPath();c.arc(ax+r*.6,ay,r,0,7);c.fill();c.strokeStyle='#14121a';c.lineWidth=r*.3;c.lineCap=c.lineJoin='round';c.beginPath();const d=up?-1:1,cx=ax+r*.6;c.moveTo(cx,ay-d*r*.5);c.lineTo(cx,ay+d*r*.5);c.moveTo(cx-r*.42,ay+d*r*.1);c.lineTo(cx,ay+d*r*.55);c.lineTo(cx+r*.42,ay+d*r*.1);c.stroke();c.restore()}
// left: 800 plays Nxd5??  (b..f files), washed out
const A=side(D.L,1.05,7);tint(A.c,A.X(2),A.Y(3),'#ff6a5a');tint(A.c,A.X(3),A.Y(5),'#ff3a2c');pcs(A.c,D.L,A.X,A.Y);
// right: 1500 plays Nxe5!!
const B=side(D.R,-1.6,7);tint(B.c,B.X(5),B.Y(3),'#7fe0d2');tint(B.c,B.X(4),B.Y(5),'#22c9b4');pcs(B.c,D.R,B.X,B.Y);
const mid=(t,b)=>{out.beginPath();out.moveTo(0,0);out.lineTo(t,0);out.lineTo(b,1080);out.lineTo(0,1080);out.closePath()};const mt=1010,mb=890;
out.filter='none';out.drawImage(B.v,0,0);out.filter='none';
out.save();mid(mt,mb);out.clip();out.fillStyle='#000';out.fillRect(0,0,1920,1080);const G=document.createElement('canvas');G.width=1920;G.height=1080;const gc=G.getContext('2d');gc.filter='grayscale(1) contrast(1.15) brightness(.82)';const A2=side(D.L,1.05,7);pcs(A2.c,D.L,A2.X,A2.Y);gc.drawImage(A2.v,0,0);out.drawImage(G,0,0);
 // red squares + the two knights in colour on top of the grey
 for(const[f,r]of[[2,3],[3,5]]){out.save();out.beginPath();out.rect(A.X(f),A.Y(r),Q,Q);out.clip();out.drawImage(A.v,0,0);out.restore()}
 const vg=out.createLinearGradient(0,0,0,1080);vg.addColorStop(0,'rgba(0,0,0,.35)');vg.addColorStop(.5,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.3)');out.fillStyle=vg;out.fillRect(0,0,1920,1080);out.restore();
const ct=(S,f,r)=>[S.X(f)+Q/2,S.Y(r)+Q/2];
{const a=ct(A,2,3),b=ct(A,3,5),u=Math.atan2(b[1]-a[1],b[0]-a[0]);arrow(out,[a[0]+Math.cos(u)*20,a[1]+Math.sin(u)*20],[b[0]-Math.cos(u)*92,b[1]-Math.sin(u)*92],42,'#ff3b2b','#6d0d06')}
{const a=ct(B,5,3),b=ct(B,4,5),u=Math.atan2(b[1]-a[1],b[0]-a[0]);arrow(out,[a[0]+Math.cos(u)*20,a[1]+Math.sin(u)*20],[b[0]-Math.cos(u)*92,b[1]-Math.sin(u)*92],42,'#ffc21a','#7a4a00')}
// glowing split
out.save();out.shadowColor='#ffb52a';out.shadowBlur=50;out.strokeStyle='#fff';out.lineWidth=16;out.beginPath();out.moveTo(mt,-20);out.lineTo(mb,1100);out.stroke();out.stroke();out.restore();
plate(out,60,42,720,318,'800','RATING',['#3a3740','#17151c','#ff4a3a','#ff6a5c'],false,-.035);
plate(out,1075,34,790,340,'1500','RATING',['#26352f','#0e1714','#2fe0a6','#45f0b6'],true,.03);
badge(out,A.X(4)-4,A.Y(5)+22,'??','#e8261a',70);badge(out,B.X(5)-4,B.Y(5)+22,'!!','#12b8a6',70);
document.title='ok'},100));</script>''')

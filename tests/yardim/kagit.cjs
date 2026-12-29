// Sahte kâğıt fotoğrafı: perspektif, gölge, titrek çizgi, gürültü.
const R = require('path').join(__dirname, '../../www/');require(R+'lang/tr.js');require(R+'js/i18n.js');const T=require(R+'js/core.js'),F=require(R+'js/foto.js');
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
exports.make=function(o){const r=rng(o.seed||7),W=68*12,H=(o.type==='half'?52.5:105)*12,p=new Float32Array(W*H*3);const bg=o.bg||[240,238,230];for(let i=0;i<W*H;i++)for(let c=0;c<3;c++)p[i*3+c]=bg[c];
const dot=(x,y,w,c)=>{for(let j=Math.floor(y-w);j<=y+w;j++)for(let i=Math.floor(x-w);i<=x+w;i++)if(i>=0&&j>=0&&i<W&&j<H&&Math.hypot(i-x,j-y)<=w)for(let k=0;k<3;k++)p[(j*W+i)*3+k]=c[k]};
const line=(a,b,c,w=2.4)=>{const n=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let i=0;i<=n;i++)dot(a[0]+(b[0]-a[0])*i/n+Math.sin(i/23)*1.5,a[1]+(b[1]-a[1])*i/n+Math.cos(i/31)*1.5,w,c)};
const circ=(x,y,R1,c,w=2.4,gap=0)=>{for(let i=0;i<=400*(1-gap);i++){const t=i/400*6.283;dot(x+Math.cos(t)*(R1+Math.sin(t*3)*R1*.07),y+Math.sin(t)*(R1+Math.cos(t*2)*R1*.07),w,c)}};
const L=o.line||[60,60,70],m=12;const B=(x,y,w,h)=>{line([x,y],[x+w,y],L);line([x+w,y],[x+w,y+h],L);line([x+w,y+h],[x,y+h],L);line([x,y+h],[x,y],L)};B(3,3,W-6,H-6);const ends=o.type==='half'?[0]:[0,1];for(const e of ends){B((34-20.15)*m,e?H-16.5*m-3:3,40.3*m,16.5*m);B((34-9.15)*m,e?H-5.5*m-3:3,18.3*m,5.5*m)}if(o.type!=='half'){line([3,H/2],[W-3,H/2],L);circ(W/2,H/2,9.15*m,L)}
for(const q of o.ps){const x=q.u*W,y=q.v*H,c=q.c,s=q.r*m;if(q.k==='x'){line([x-s,y-s],[x+s,y+s],c,3);line([x+s,y-s],[x-s,y+s],c,3)}else if(q.k==='d'){for(let j=0;j<s;j+=1.5)circ(x,y,j,c,2);line([x-3,y-s*.4],[x-3,y+s*.4],[255,255,255],2)}else{circ(x,y,s,c,2.6,q.gap||0);if(q.n){line([x,y-s*.45],[x,y+s*.45],c,1.8);if(q.n>1)line([x-s*.3,y-s*.45],[x+s*.3,y-s*.45],c,1.8)}}}
for(const a of o.ar||[])line([a[0]*W,a[1]*H],[a[2]*W,a[3]*H],a[4]||[30,30,30],2);
const w=900,h=1200,c=o.corners||[[150,90],[760,120],[840,1110],[60,1080]],q=F.quad(c),d=new Uint8ClampedArray(w*h*4);
// ters dönüşüm: nokta nokta Newton yerine sık örnekleme
for(let i=0;i<w*h;i++){const n=(r()-.5)*14,x=i%w,y=(i/w)|0,s=1-.35*(x/w)*(y/h);for(let k=0;k<3;k++)d[i*4+k]=(o.desk||[200,196,188])[k]*s+n;d[i*4+3]=255}
for(let y=0;y<H*1.5;y++)for(let x=0;x<W*1.5;x++){const u=(x+.5)/(W*1.5),v=(y+.5)/(H*1.5),[X,Y]=q(u,v),i=((Y|0)*w+(X|0))*4,j=(Math.floor(v*H)*W+Math.floor(u*W))*3,s=1-.35*(X/w)*(Y/h),n=(r()-.5)*14;for(let k=0;k<3;k++)d[i+k]=p[j+k]*s+n}
return{im:{w,h,d},c}};
exports.F=F;exports.T=T;

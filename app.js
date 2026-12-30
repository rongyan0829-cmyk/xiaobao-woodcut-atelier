'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const icons={
home:'M3 10 12 3l9 7v11h-6v-8H9v8H3z',
close:'M6 6l12 12M18 6 6 18',
roller:'M3 3h15v7H3zM18 6h3v6l-10 2v3M9.5 17h3v5h-3z',
book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
hand:'M5 13V7a1.6 1.6 0 0 1 3.2 0v4-7a1.6 1.6 0 0 1 3.2 0v7-8a1.6 1.6 0 0 1 3.2 0v8-5a1.6 1.6 0 0 1 3.2 0v9l2-2c2-1 3 1 1.5 3L17 21q-1 1-5 1-7 0-7-9Z',
volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.3 2.7Q12 12.3 12 14M12 17v.25',
expand:'M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5',
undo:'M4 10h10a5 5 0 0 1 0 10H8M9 5l-5 5 5 5',
save:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
pause:'M8 5v14M16 5v14',check:'M4 12l5 5L20 6',play:'M6 4v16l13-8z',
stamp:'M3 20h18M4 17v-4l6-1-1-6a3 3 0 0 1 6 0l-1 6 6 1v4z',
eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'};
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
$$('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const btn=(cmd,label,symbol='',cls='')=>'<button class="'+cls+'" data-do="'+cmd+'">'+(symbol?'<i>'+icon(symbol)+'</i>':'')+label+'</button>';
const panel=$('#popup'),B=$('#board'),ctx=B.getContext('2d'),stage=$('#stage'),tip=$('#cue'),src=$('#source');
let step=-1,free=false,sound=true,revealTimer,timer,audio,lastFX=0,timerDemo,mouse=new Map(),mode=0,tool=0,stamp=0,stamped=false,ready=false;
const W=B.width,H=B.height,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
function paper(w=W,h=H){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
function notice(t){clearTimeout(timer);$('#notice').textContent=t;timer=setTimeout(()=>$('#notice').textContent='',2600)}
function fx(kind='tap'){
 if(!sound||!window.AudioContext)return;
 let move=['ink','cut','rub','peel'].includes(kind);
 if(move&&performance.now()-lastFX<75)return;
 try{
 audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
 let dur=kind==='peel'?.26:move?.105:.065,len=Math.floor(audio.sampleRate*dur),buffer=audio.createBuffer(1,len,audio.sampleRate),a=buffer.getChannelData(0);
 for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/len)*(1-i/len)*(move?.105:.18);
 let f=audio.createBiquadFilter(),s=audio.createBufferSource();s.buffer=buffer;f.type='bandpass';f.frequency.value=({cut:2600,ink:650,rub:1300,peel:3800})[kind]||580;f.Q.value=move?.65:3;s.connect(f).connect(audio.destination);s.start();lastFX=performance.now()
 }catch{}
}
function show(html,big=false){
 mouse.clear();release(); $('#inner').innerHTML=html;panel.classList.toggle('big',big);
 if(!panel.open)panel.showModal();panel.scrollTop=0;movePointers();
}
function movePointers(){for(let el of [...$$('.finger'),$('#notice')]) (panel.open?panel:document.body).appendChild(el)}
panel.onclose=()=>{if(panel.open)return;clearFilm();$('#inner').innerHTML='';movePointers()};
panel.onclick=e=>{if(e.target===panel){let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exitPanel()}};
const tools=[
['画稿与铅笔','小宝先用铅笔画下战士的笑脸。把画稿反着转到木板上，印出来的人物就和画稿朝向一样了。',[12,574,322,306]],
['木板','木板是一张可以反复印画的底版。把不想印黑的地方刻低，留下的高处就能沾到墨。',[790,300,965,503]],
['三角刀','刀口像个小小的 V 字。用它刻出细细的线，正好表现竹篮上交错的竹篾。',0],
['圆口刀','刀口弯弯的，像个 U 字。试着推一小段，看看它刻出的弧形沟槽，适合表现水波和衣纹。',1],
['平口刀','刀口平平的，能铲去较大一片木头。想给天空留一大块白，就请它来帮忙。',2],
['墨滚与墨盘','先在墨盘里来回滚，让滚筒沾上一层薄薄的墨，再滚过木板。凸起处变黑，凹下去的地方留白。',[345,444,406,339]],
['印纸','轻轻提起纸的两个角，对齐木板再放下。落下后别来回挪动，图案才不会印重。',[795,292,895,409]],
['擦印垫','一手稳住纸，另一只手带着垫子，在纸背慢慢打圈。每个角落都擦到，油墨才能均匀地印到纸上。',[1186,720,270,156]]
];
const spotData=[[12,72,0],[35,68,5],[92,78,1],[55,87,2],[77,88,7]];
$('#spots').innerHTML=spotData.map(([x,y,n])=>'<button aria-label="认识'+tools[n][0]+'" style="left:'+x+'%;top:'+y+'%" data-do="tool'+n+'"><b>'+tools[n][0]+'</b></button>').join('');
function drawTool(n){
 const blade=['M0 10L18 16L0 22L11 16Z','M24 12Q-5 2 1 17Q4 26 24 19L24 17Q2 22 6 14L24 15Z','M0 24L7 7L32 12V20Z'][n];
 const content=n<3?'<path fill="#837c70" d="M15 13h67v6H15z"/><path fill="#b5b1a6" d="'+blade+'"/><path fill="#aa723c" d="M73 8C125 2 179-2 178 17S125 32 73 24Z"/><path fill="#b79c6a" d="M66 8h12v16H66Z"/><path fill="none" stroke="#e4b580" d="M84 12Q143 4 171 12M84 19Q135 15 164 22"/>':n===3?'<rect x="-34" y="-54" width="62" height="108" rx="9" fill="#27221f"/><path d="M-17 -42V42" stroke="#69615b" stroke-width="7"/><path fill="none" d="M0 -54H48V54H0M48 0H80" stroke="#775434" stroke-width="8"/><rect x="70" y="-15" width="92" height="30" rx="13" fill="#a36336"/>':'<rect x="-44" y="-39" width="88" height="78" rx="16" fill="#c9a775"/><rect x="-44" y="-45" width="88" height="78" rx="16" fill="#f6e2bb"/><path d="M-35 -40L-30 26M-28 -41L-22 26M33 -40L36 23" stroke="#c5a97a"/>';
 return '<svg viewBox="0 -10 184 52" stroke-width="1.5" stroke="#59351d" stroke-linejoin="round">'+content+'</svg>'
}
function guide(n=0){
 const [name,desc,asset]=tools[n];
 show('<h2>林叔叔的工具箱</h2><div id="tablist">'+tools.map((t,j)=>btn('tool'+j,t[0],'',j===n?'pick':'')).join('')+'</div><div class="toolpic">'+(typeof asset==='number'?drawTool(asset):'<canvas></canvas>')+'</div><h3>'+name+'</h3><p>'+desc+'</p><div class="row">'+btn("tool"+((n+1)%8),"再看一件")+btn(step===-1?"start":"close",step===-1?"开始制作":"回到木板","roller","primary")+'</div>');
 if(Array.isArray(asset)){
 let c=$('.toolpic canvas'),im=$('.desk img');c.width=asset[2];c.height=asset[3];let draw=()=>c.getContext('2d').drawImage(im,...asset,0,0,c.width,c.height);if(im.complete)draw();else im.addEventListener('load',draw,{once:true})
 }
}
const names=['转印','刻版','滚墨','铺纸','擦印','揭纸','作品'];
const titles=['把画稿印到木板上','刻出会变白的地方','让木板沾上墨','给木板铺上纸','在纸背打圈','慢慢揭开画纸','小宝和你的木刻画'];
const helps=['顺着提示从上往下拖，让画稿翻过去。','林叔叔刻好了一部分。沿着红色提示拖动刻刀，刻去的地方会留白。','在版面上来回滚动，注意四个角。','从上往下拉纸，铺到木板的下边缘。','带着擦印垫来回擦，纸背会慢慢透出图案。','从纸的下边向上拉，看看印出来的画！','印画和木板的左右正好相反。再印一张，试试不同的墨色吧！'];
const seals=['小宝','小小木刻家','我印的画'];
const wood=paper(),base=paper(),carved=paper(),inked=paper(),rubbed=paper(),plate=paper(),paperFace=paper(),result=paper(),rough=paper(),sheet=paper(),black=paper(),outline=paper(),target=paper(),temp=paper(),thin=paper(120,60);
let rollerX=.5,loadPath=0,loadDone=false;
let mask,srcPixels,holes,amount=0,inkLevel=0,rubLevel=0,pen=null,history=[],lastRender=0,dirty=false,signPos=null,tilt=0,slide=0,dragged=false,inking=false;
const zones=[[.175,.525,.124,.2],[.451,.36,.084,.11],[.612,.18,.082,.116],[.806,.58,.088,.134]];
function texture(){
 let r=104729;function rand(){r=r*16807%2147483647;return r/2147483647}
 let grain=wood.createImageData(W,H),p=paperFace.createImageData(W,H);
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
 let l=y+9*Math.sin(x*.005+y*.008)+2*Math.sin(x*.017+y*.003)+3*Math.cos(x*.007-y*.01),g=6*Math.sin(l*.123)+4*Math.sin(l*.57)+3*Math.sin(l*1.83)+5*Math.sin(l*.029)+23*(rand()-.5);
 let u=2*x/W-1,b=2*y/H-1;u*=u;b*=b;u*=u;b*=b;let v=u*u+b*b;g-=v*19;
 grain.data[k]=187+g;grain.data[k+1]=129+g*.93;grain.data[k+2]=78+g*.8;grain.data[k+3]=255;
 let j=12*(rand()-.5)-v*4;p.data[k]=252+j;p.data[k+1]=243+j;p.data[k+2]=220+j;p.data[k+3]=255
 }
 wood.putImageData(grain,0,0);paperFace.putImageData(p,0,0);
 for(let j=0;j<2500;j++){let x=rand()*W,y=rand()*H;wood.fillStyle=j%2?'#65270027':'#fff1c324';wood.fillRect(x,y,4+rand()*65,rand()*1.7)}
 for(let j=0;j<180;j++){let x=rand()*W,y=rand()*H;wood.strokeStyle='#3a120e18';wood.beginPath();wood.moveTo(x,y);wood.lineTo(x+rand()*150,y+rand()*3);wood.stroke()}
}
function init(){
 if(ready)return;texture();
 base.save();base.translate(W,0);base.scale(-1,1);base.drawImage(src,0,0,W,H);base.restore();
 srcPixels=base.getImageData(0,0,W,H);mask=black.createImageData(W,H);holes=target.createImageData(W,H);
 let line=outline.createImageData(W,H);
 let regions=new Uint8Array(W*H);
 for(let [cx,cy,rx,ry] of zones)for(let y=Math.floor((cy-ry)*H);y<(cy+ry)*H;y++){
 let dx=rx*Math.sqrt(Math.max(0,1-((y/H-cy)/ry)**2));regions.fill(1,y*W+Math.round((cx-dx)*W),y*W+Math.round((cx+dx)*W))
 }
 for(let i=0;i<W*H;i++){
 const k=i*4,a=srcPixels.data[k],x=i%W,y=Math.floor(i/W);
 mask.data[k]=36;mask.data[k+1]=27;mask.data[k+2]=21;mask.data[k+3]=255-a;
 let inside=regions[i];
 if(inside){holes.data[k]=191;holes.data[k+1]=67;holes.data[k+2]=28;holes.data[k+3]=a*.92}
 if(Math.abs(a-srcPixels.data[k-4])>36||Math.abs(a-srcPixels.data[k-4*W])>36)line.data.set([54,30,21,195],k);
 }
 target.putImageData(holes,0,0);outline.putImageData(line,0,0);black.putImageData(mask,0,0);
 rough.drawImage(wood.canvas,0,0);rough.fillStyle='#ffda917d';rough.fillRect(0,0,W,H);ready=true
}
function wipe(g){g.clearRect(0,0,W,H)}
function reset(){
 [carved,inked,rubbed].forEach(wipe);history=[];amount=inkLevel=rubLevel=0;stamped=false;signPos=null;dragged=false;tool=0;inking=false;mode=0;tilt=slide=0;
}
window.addEventListener('load',()=>{if(src.naturalWidth)setTimeout(init,380)});
function begin(f=false){
 if(panel.open)panel.close();if(!src.complete||!src.naturalWidth){notice('画稿正在准备，请稍后再试');return}
 init();reset();free=f;change(f?1:0)
}
function change(n){
 clearTimeout(revealTimer);
 stopDemo();mouse.clear();release();dragged=false;amount=0;tilt=slide=0;step=n;
 $('#home').hidden=n!==-1;$('#work').hidden=n===-1;$('#homebtn').hidden=n===-1;
 if(n<0){if(typeof stopCam==='function')stopCam();return}
 if(n===2){history=[];inking=false;loadPath=0;rollerX=.5;loadDone=false}
 if(n===6){finishPrint();mode=0}
 updateUI();render()
}
function updateUI(){
 let n=step;if(n<0)return;
 $('#steps').innerHTML=names.map((name,i)=>'<span class="'+(i<n?'done':i===n?'on':'')+'">'+name+'</span>').join('');
 let hand=$('#handbtn').classList.contains('active');
 $('.portrait').classList.toggle('lin',[1,2,4].includes(n));
 $('#heading').textContent=n===1&&free?'在木板上自由刻画':n===6&&free?'我的木刻画':titles[n];
 const cameraHints=['双手捏住纸角，一起往下拉。','一手张开扶住木板，另一手捏合并移动刻刀。','张开一手，另一手捏合后带着墨滚来回移动。','双手捏合，慢慢向下铺平纸张。','张开一手固定纸，另一手捏合后打圈。','两手同时捏合，从下往上揭开纸。',free?'双手靠近再分开，放大印画。合拢双手就能返回。':'张开手掌，先靠近再向两边拉开，看看画里发生了什么！'];
 $('#instruction').textContent=hand?cameraHints[n]:n===1&&free?'按住拖动刻刀。刻去的木头，印出来会变成白线。':n===6&&!free?'点「让画动起来」，看看小朋友把碗递给了谁。':helps[n];
 stage.classList.toggle('paper',n===6);
 $('#meter').style.visibility=n===6?'hidden':'visible';
 let extra=btn('tools','工具箱','book'),go='';
 if(n===0){extra+=btn('free','自由刻画');go=btn('demo','看示范','play')+btn('next','开始刻版','','primary')}
 if(n===1){extra=['三角刀','圆口刀','平口刀'].map((t,i)=>btn('nib'+i,t,'',tool===i?'pick':'')).join('')+btn('undo','撤销','undo');go=(!free?btn('demo','帮我刻完'):btn('clear','清空'))+btn('next','去滚墨','','primary')}
 if(n===2||n===4){extra=btn('clear',n===2?'重新滚墨':'重新擦印','undo')+btn('demo',n===2?'滚匀油墨':'帮我擦匀');go=btn('next',n===2?'去铺纸':'去揭纸','','primary')}
 if(n===2&&!inking){
 $('#heading').textContent='先让墨滚吃饱墨';
 $('#instruction').textContent=hand?'一手张开，另一手捏着墨滚，在盘里来回滚。':'在墨盘里左右来回滚，让滚筒均匀沾墨。';
 extra=btn('tools','工具箱','book')+btn('demo','看示范','play');go=btn('load','给木板上墨','roller','primary')
 }
 if(n===3||n===5){extra+=btn('demo','看示范','play');go=btn('next',n===3?'去擦印':'看作品','','primary')}
 if(n===6){
 extra=btn('preview','放大看','eye')+btn('stamp','盖章','stamp')+btn('again','再印一张');
 go=btn('save','保存作品','save',free?'primary':'')+(free?'':btn('movie','让画动起来','play','primary'))
 }
 $('#extras').innerHTML=extra;$('#go').innerHTML=go;progress()
}
function progress(){
 let value=([amount,free?(history.length?1:0):step===1?ratio(carved,true):0,inkLevel,amount,rubLevel,amount,1])[step]||0;
 if(step===2&&!inking){
 value=clamp(loadPath);$('#go button').disabled=value<1||!!timerDemo;
 tip.innerHTML=value>=1?'墨滚准备好了':dragged?'':'左右拖动墨滚';
 $('#meter span').style.width=value*100+'%';return
 }
 $('#meter span').style.width=value*100+'%';
 let b=$('[data-do="next"]');if(b)b.disabled=!!timerDemo||value<(step===1?.006:step===2||step===4?.025:.99);
 if(step===1)$('[data-do="undo"]').disabled=!history.length;
 tip.innerHTML=step===6&&mode===1?'在画上点一下，盖上印章':value===0&&!pen&&!dragged?['向下拖动画稿','', '按住拖动，滚上油墨','向下拉，铺好纸','在纸上画大圈','从下往上，揭开纸',''][step]:'';
}
function ratio(layer,cut=false){
 thin.clearRect(0,0,120,60);thin.drawImage(layer.canvas,0,0,120,60);let a=thin.getImageData(0,0,120,60).data;
 let tot=0,n=0;for(let y=0;y<60;y++)for(let x=0;x<120;x++){
 if(cut&&!zones.some(z=>((x/120-z[0])/z[2])**2+((y/60-z[1])/z[3])**2<=1))continue;
 n++;tot+=a[(y*120+x)*4+3]/255}
 return tot/n
}

// Ink can only touch the raised part of the plate. Each mask is in plate coordinates.
function raised(){
 wipe(plate);
 if(free){plate.fillStyle='#221b17';plate.fillRect(0,0,W,H);plate.globalCompositeOperation='destination-out';plate.drawImage(carved.canvas,0,0)}
 else{
 plate.fillStyle='#251a14';plate.fillRect(0,0,W,H);
 plate.globalCompositeOperation='destination-in';plate.drawImage(target.canvas,0,0);
 plate.globalCompositeOperation='destination-out';plate.drawImage(carved.canvas,0,0);
 plate.globalCompositeOperation='source-over';plate.drawImage(black.canvas,0,0)
 }
 plate.globalCompositeOperation='source-over'
}
function coat(out,layer,alpha=1){
 out.save();out.globalAlpha=alpha;out.drawImage(layer.canvas,0,0);out.restore()
}
function boardArt(){
 raised();coat(ctx,rough);
 wipe(temp);coat(temp,wood);temp.globalCompositeOperation='destination-in';coat(temp,plate);temp.globalCompositeOperation='source-over';
 ctx.save();ctx.shadowColor='#3f210aaf';ctx.shadowBlur=4;ctx.shadowOffsetY=4;coat(ctx,temp);ctx.restore();
 coat(ctx,plate,.45);
 if(!free)coat(ctx,outline,.55);
 if(step===1&&!free){
 wipe(temp);coat(temp,target);temp.globalCompositeOperation='destination-out';coat(temp,carved);temp.globalCompositeOperation='source-over';coat(ctx,temp,.93);
 }
 if(step>1){plate.globalCompositeOperation='destination-in';coat(plate,inked);plate.globalCompositeOperation='source-over';coat(ctx,plate,.99)}
}
function inkImage(){
 raised();plate.globalCompositeOperation='destination-in';coat(plate,inked);coat(plate,rubbed);plate.globalCompositeOperation='source-over';
}
function finishPrint(){
 inkImage();coat(result,paperFace);result.save();result.translate(W,0);result.scale(-1,1);coat(result,plate);result.restore();if(signPos)sealDraw(result)
}
function sealDraw(out){
 const {x,y,i}=signPos;
 out.save();out.translate(x,y);out.rotate(-.07);
 out.fillStyle='#ab3122';out.fillRect(-48,-48,96,96);out.strokeStyle='#f6dfba';out.lineWidth=2;out.strokeRect(-43,-43,86,86);
 out.fillStyle='#fff2d1';out.textAlign='center';out.textBaseline='middle';
 const rows=[['小宝'],['小小','木刻家'],['我印','的画']][i];
 rows.forEach((s,j)=>{out.font=(rows.length===1?40:s.length===3?26:34)+'px Brush,serif';out.fillText(s,0,rows.length===1?0:j*36-18,79)});out.restore()
}
function flip(targetCtx,layer,alpha=1){
 targetCtx.save();targetCtx.translate(W,0);targetCtx.scale(-1,1);coat(targetCtx,layer,alpha);targetCtx.restore()
}
function flap(y,reverse){
 // A bent leading edge casts a shadow and curls back towards the hand.
 if(y<=0)return;
 ctx.save();let bend=Math.sin(Math.PI*y/H),off=tilt*bend,curve=bend*37;
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,y+off);ctx.quadraticCurveTo(W/2,y+curve,0,y-off);ctx.closePath();
 ctx.shadowColor='#23150890';ctx.shadowOffsetY=12;ctx.shadowBlur=22;ctx.fillStyle='#f8efd8';ctx.fill();
 ctx.shadowColor='transparent';ctx.clip();coat(ctx,sheet);
 if(bend>.01){
 let g=ctx.createLinearGradient(W/2,y-120*bend,W/2,y+20*bend);
 g.addColorStop(0,'#b69a6200');g.addColorStop(.58,'#98744844');g.addColorStop(.94,'#fffdeb99');g.addColorStop(1,'#a37941ac');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 }
 ctx.restore();
 if(reverse&&bend>.01){
 ctx.save();ctx.beginPath();ctx.moveTo(0,y-off);ctx.quadraticCurveTo(W/2,y+curve,W,y+off);ctx.lineTo(W-18*bend,y-128*bend+off);ctx.quadraticCurveTo(W/2,y-92*bend,18*bend,y-128*bend-off);ctx.closePath();
 ctx.shadowColor='#35180265';ctx.shadowBlur=15;ctx.shadowOffsetY=-6;ctx.fillStyle='#fff8de';ctx.fill();ctx.shadowColor='transparent';ctx.clip();ctx.translate(0,2*y);ctx.scale(1,-1);coat(ctx,plate,.91);ctx.restore()
 }
}
function tray(){
 coat(ctx,wood);ctx.save();
 ctx.shadowColor='#34180566';ctx.shadowBlur=15;ctx.shadowOffsetY=14;ctx.fillStyle='#4e3727';
 ctx.beginPath();ctx.roundRect(96,95,W-192,H-190,40);ctx.fill();ctx.shadowColor='transparent';
 let rim=ctx.createLinearGradient(0,95,W,H);['#473931','#eed9b8','#725a45','#594638','#a28e71'].forEach((s,i)=>rim.addColorStop(i/4,s));
 ctx.strokeStyle=rim;ctx.lineWidth=22;ctx.stroke();ctx.beginPath();ctx.roundRect(123,122,W-246,H-244,26);ctx.clip();
 ctx.fillStyle='#251e1b';ctx.fillRect(0,0,W,H);
 for(let i=0;i<130;i++){ctx.fillStyle='rgba(254,235,211,'+(.06+.04*Math.sin(i*46))+')';ctx.fillRect(W/2+Math.cos(i*5)*W*.48,130+i*3.9,120+Math.cos(i)*80,1.8)}
 ctx.fillStyle='#151210';ctx.fillRect(124,183,rollerX*(W-248),410);ctx.restore();
 let x=231+rollerX*(W-462);
 ctx.save();ctx.translate(x,H*.5);ctx.shadowColor='#14080399';ctx.shadowBlur=17;ctx.shadowOffsetY=16;
 let metal=ctx.createLinearGradient(0,-270,0,270);['#594234','#eccea0','#655749','#dac291','#715639'].forEach((s,i)=>metal.addColorStop(i/4,s));
 ctx.strokeStyle=metal;ctx.lineWidth=24;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(0,-236);ctx.lineTo(161,-236);ctx.lineTo(161,236);ctx.lineTo(0,236);ctx.stroke();ctx.fillStyle='#745136';ctx.fillRect(153,-17,115,34);
 let grip=ctx.createLinearGradient(0,-54,0,54);['#4f2715','#bb7942','#d39055','#8c4e28','#48220e'].forEach((s,i)=>grip.addColorStop(i/4,s));ctx.fillStyle=grip;ctx.beginPath();ctx.roundRect(247,-50,330,100,50);ctx.fill();
 ctx.fillStyle=metal;ctx.fillRect(-15,-265,30,530);
 let r=ctx.createLinearGradient(-94,0,94,0),d=1-clamp(loadPath);
 [19,42,81,44,27,13].forEach((v,i)=>{let f=Math.round(v+d*93);r.addColorStop(i/5,'rgb('+f+','+(f-4)+','+(f-8)+')')});
 ctx.fillStyle=r;ctx.beginPath();ctx.roundRect(-96,-216,192,432,20);ctx.fill();ctx.clip();ctx.shadowColor='transparent';ctx.globalAlpha=.15;ctx.drawImage(wood.canvas,-W*rollerX,-280,W*1.15,540);ctx.restore()
}
function render(){
 if(step<0)return;
 if(step===0){
 coat(ctx,wood);coat(ctx,outline,amount);
 if(amount<1){
 coat(sheet,paperFace);flip(sheet,outline,.87);flip(sheet,black,.12);
 ctx.save();ctx.translate(0,amount*H);ctx.shadowColor='#261507a2';ctx.shadowBlur=22;ctx.shadowOffsetY=-8;ctx.drawImage(sheet.canvas,0,0);ctx.restore();
 let g=ctx.createLinearGradient(0,amount*H,0,amount*H+95);g.addColorStop(0,'#ba976e');g.addColorStop(.2,'#fff9eb');g.addColorStop(.95,'#cfb08800');ctx.fillStyle=g;ctx.fillRect(0,amount*H,W,95)
 }
 }else if(step===2&&!inking){tray()}else if(step<4){
 boardArt();if(step===3){coat(sheet,paperFace);flap(Math.round(H*amount),false)}
 }else if(step===4){inkImage();coat(ctx,paperFace);coat(ctx,plate,.48)}
 else if(step===5){
 inkImage();coat(sheet,paperFace);coat(sheet,plate,.48);coat(ctx,wood);coat(ctx,plate,.72);
 flap(H*(1-amount),true);
 if(amount>=1){finishPrint();coat(ctx,result)}
 }else coat(ctx,result);
 if(step===1&&pen){
 for(let j=0;j<7;j++){
 let a=pen.x+Math.sin(j*2.7)*35-15,b=pen.y-j*7;
 ctx.strokeStyle=j%2?'#f3cd8c':'#ae6533';ctx.lineWidth=4;ctx.beginPath();ctx.arc(a,b,3+j*.7,j,j+4.2);ctx.stroke()
 }
 }
 progress()
}
function queueDraw(){if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;render()})}}
function line(g,p,q,w,a=1){
 g.save();g.globalAlpha=a;g.strokeStyle='#000';g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x+.01,q.y+.01);g.stroke();g.restore()
}
function mark(p,q,t,record=true){
 let width=(free?[10,29,65]:[46,90,146])[t];line(carved,p,q,width);
 if(record)history.at(-1).points.push(q);
}
function cursor(p){
 let el=$('#toolCursor');if(!p||step===2&&!inking||![1,2,4].includes(step)){el.style.display='none';return}
 let idx=step===1?tool:step===2?3:4;
 if(el.dataset.tool!==String(idx)){el.innerHTML=drawTool(idx);el.dataset.tool=idx}
 el.style.display='block';el.style.left=(B.offsetLeft+B.clientWidth*p.x/W)+'px';el.style.top=(B.offsetTop+B.clientHeight*p.y/H)+'px';
 el.style.transform='translateY(-50%) rotate('+(step===1?-30:step===2?-65:16)+'deg)';
}
function startAction(p){
 if(step<0||timerDemo)return;stopDemo();
 if(step===6){if(mode===1){signPos={x:clamp(p.x,56,W-56),y:clamp(p.y,56,H-56),i:stamp};mode=0;fx();finishPrint();render()}else preview();return}
 if([0,3,5].includes(step)&&amount>=1)return;
 if(step===1){history.push({tool,points:[p]})}
 pen=p;dragged=true;tip.innerHTML='';moveAction(p)
}
function moveAction(q){
 if(!pen)return;
 switch(step){
 case 0:case 3:case 5:
 amount=clamp(step===5?1-q.y/H:q.y/H);
 if(amount>.92)amount=1;fx('peel');break;
 case 1:mark(pen,q,tool);fx('cut');break;
 case 2:
 if(!inking){loadPath+=Math.abs(pen.x-q.x)/(W*1.22);rollerX=clamp((q.x-230)/(W-460));fx('ink');break}
 line(inked,pen,q,194,.995);inkLevel=ratio(inked);fx('ink');break;
 case 4:line(rubbed,pen,q,165,.985);rubLevel=ratio(rubbed);fx('rub');break;
 }
 pen=q;cursor(q);queueDraw()
}
function release(){
 pen=null;cursor(null);tilt=0;if(step>=0)queueDraw();
 if(step===5&&amount>=1&&!timerDemo){
 clearTimeout(revealTimer);
 revealTimer=setTimeout(()=>{if(step===5&&amount>=1&&!pen&&!timerDemo)change(6)},480)
 }
}
function coord(x,y){
 const r=B.getBoundingClientRect();return{x:clamp((x-r.left)/r.width)*W,y:clamp((y-r.top)/r.height)*H}
}
function drag(p){
 if(mouse.size===2&&[0,3,5].includes(step)){
 const a=[...mouse.values()].sort((a,b)=>a.x-b.x);p={x:W/2,y:(a[0].y+a[1].y)/2};tilt=clamp((a[1].y-a[0].y)/2,-120,120)
 }moveAction(p)
}
B.addEventListener('pointerdown',e=>{
 if(e.button||mouse.size&&![0,3,5].includes(step))return;
 e.preventDefault();let p=coord(e.clientX,e.clientY);
 B.setPointerCapture(e.pointerId);mouse.set(e.pointerId,p);if(mouse.size===1)startAction(p);else drag(p)
});
B.onpointermove=e=>{const p=coord(e.clientX,e.clientY);if(mouse.has(e.pointerId)){mouse.set(e.pointerId,p);drag(p)}else if(!pen&&!timerDemo&&e.pointerType==='mouse')cursor(p)};
B.onpointerleave=()=>{if(!pen)cursor(null)};
B.onlostpointercapture=B.onpointerup=B.onpointercancel=e=>{if(mouse.delete(e.pointerId)&&!mouse.size)release()};
function stopDemo(){clearInterval(timerDemo);timerDemo=null}
function demo(){
 stopDemo();release();if(step===1&&free||step===6)return;
 let frame=0,n=step;dragged=true;
 if(n===1)history.push({fill:true});
 timerDemo=setInterval(()=>{
 frame++;let v=frame/46;
 if(step!==n){stopDemo();return}
 if(n===2&&!inking){rollerX=.5-.49*Math.sin(Math.PI*3*v);loadPath=v;fx("ink")}else if(n===1||n===2||n===4){
 let g=n===1?carved:n===2?inked:rubbed;
 let frac=v*5,k=Math.floor(frac),t=frac-k,x=(k%2?1-t:t)*W;g.fillStyle='#111';g.fillRect(k%2?x:0,k*H/5-2,k%2?W-x:x,H/5+4);
 cursor({x,y:(k+.5)*H/5});fx(n===1?'cut':n===2?'ink':'rub');
 if(v>=1)g.fillRect(0,0,W,H);
 if(n===2)inkLevel=ratio(inked);if(n===4)rubLevel=ratio(rubbed)
 }else{amount=v;fx('peel')}
 if(v>=1){stopDemo();release()}queueDraw()
 },35);progress()
}
function undo(){
 stopDemo();history.pop();wipe(carved);
 history.forEach(h=>{if(h.fill)carved.fillRect(0,0,W,H);else h.points.forEach((p,i)=>mark(h.points[i-1]||p,p,h.tool,false))});render()
}
// The story is separate from the child's print. Never draw a video frame into result.
let film=null;
function clearFilm(){
 const old=film;film=null;
 if(old){clearTimeout(old.end);old.v.pause();old.v.removeAttribute('src');old.v.load()}
 panel.classList.remove('cinema','leaving');
 panel.removeAttribute('aria-label');
 spreading=resetSpread=false
}
function exitPanel(){
 if(!film){panel.close();return}
 if(film.closing)return;
 const f=film;f.closing=true;clearTimeout(f.end);f.v.pause();
 panel.classList.add('leaving');
 Promise.race([f.zoom(true),new Promise(resolve=>setTimeout(resolve,650))]).then(()=>{if(film===f){clearFilm();panel.close()}})
}
panel.oncancel=e=>{if(film){e.preventDefault();exitPanel()}};
function toggleFilm(){
 const f=film;if(!f||f.closing)return;
 if(f.v.paused||f.v.ended){
 clearTimeout(f.end);if(f.v.ended)f.v.currentTime=0;f.play()
 }else f.v.pause()
}
function preview(motion=false){
 if(panel.open)return;
 spreading=resetSpread=false;
 const home=step<0;
 if(!motion||(!home&&free)){
 show('<img src="'+B.toDataURL('image/png')+'" alt="木刻画成品"><div class="row">'+btn('close','回到作品')+btn('save','保存印画','save','primary')+'</div>',true);
 return
 }
 const still=home?'art/print.webp':B.toDataURL('image/png');
 const back=home?'回到桌前':'回到作品';
 panel.classList.add('cinema');
 panel.setAttribute('aria-label','军民相迎 · 木刻动画');
 show('<div id="cinemaSheet"><div id="picture"><img alt="乡亲们迎接新四军战士" src="'+still+'"><video playsinline preload="auto" aria-label="木刻动画，战士和乡亲握手，接过孩子递来的碗"></video></div><div id="filmTrack"><span></span></div></div><div class="row">'+btn('film-toggle','播放','play')+btn('film-sound','声音','volume')+btn('close',back,'undo','primary')+'</div><div id="filmNote" role="status"></div>',true);
 const wrap=$('#cinemaSheet'),v=$('#picture video'),note=$('#filmNote'),playBtn=$('[data-do="film-toggle"]'),snd=$('[data-do="film-sound"]'),bar=$('#filmTrack span');
 const f=film={v};const alive=()=>film===f&&!f.closing;
 const hint=$('#handbtn').classList.contains('active')?'张开手掌，合拢双手就能回来。':'';
 f.zoom=async out=>{
 if(!wrap.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 let a=(home?$('.desk'):B).getBoundingClientRect(),b=wrap.getBoundingClientRect();
 let x=a.left+a.width*(home?.7:.5)-b.left-b.width/2;
 let y=a.top+a.height*(home?.54:.5)-b.top-b.height/2;
 let tr='translate('+x+'px,'+y+'px) rotate('+(home?5:-.4)+'deg) scale('+(a.width*(home?.445:1)/b.width)+')';
 const anim=wrap.animate([{transform:tr},{transform:'none'}],{duration:out?470:630,easing:'cubic-bezier(.36,.05,.2,1)',direction:out?'reverse':'normal',fill:out?'forwards':'none'});
 await anim.finished.catch(()=>{})
 };
 f.zoom(false);
 const label=(b,i,t)=>b.innerHTML='<i>'+icon(i)+'</i>'+t;
 f.soundButton=()=>label(snd,v.muted?'mute':'volume',v.muted?'开声音':'静音');
 f.play=async()=>{
 try{await v.play()}catch(e){
 if(!alive()||e.name==='AbortError')return;
 if(e.name==='NotAllowedError'&&!v.muted){v.muted=true;f.soundButton();return f.play()}
 if(e.name==='NotAllowedError')note.textContent='点一下播放，看看画里的故事。'
 }
 };
 v.muted=!sound;f.soundButton();
 v.onplaying=()=>{
 if(!alive())return;
 wrap.classList.add('running');label(playBtn,'pause','暂停');note.textContent=hint
 };
 v.onpause=()=>{if(alive()&&!v.ended)label(playBtn,'play','继续')};
 v.onwaiting=()=>{if(alive())note.textContent='动画正在准备…'};
 v.ontimeupdate=()=>{if(alive()&&v.duration)bar.style.width=(v.currentTime/v.duration)*100+'%'};
 v.onended=()=>{
 if(!alive())return;
 wrap.classList.remove('running');label(playBtn,'play','再看一次');
 note.textContent=hint;
 f.end=setTimeout(()=>{if(alive()&&v.ended)exitPanel()},3200)
 };
 v.onerror=()=>{
 if(!alive())return;
 if(!f.fallback){f.fallback=true;v.src='art/story.webm';f.play();return}
 note.textContent='动画没加载成功，请返回后再试一次。';playBtn.hidden=snd.hidden=true
 };
 v.src='art/story.mp4';f.play()
}

function download(){
 let out=paper(W+108,H+108);out.fillStyle='#fcf3dd';out.fillRect(0,0,W+108,H+108);out.drawImage(result.canvas,54,54);
 out.canvas.toBlob(blob=>{let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='小宝的木刻工坊_我的印画.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6000)},'image/png')
}
function next(){
 if(step===1&&!free&&ratio(carved,true)<.97){
 show('<h2>还剩一些红色的地方</h2><p>红色标记表示这里还没刻低。想保留现在的刀痕，还是请林叔叔帮你把剩下的部分刻完？</p><div class="row">'+btn('keep','按现在的样子印')+btn('assist','帮我刻完','','primary')+'</div>');return
 }
 if(step===2&&inkLevel<.97||step===4&&rubLevel<.96){
 show('<h2>有的地方会印得淡一些</h2><p>'+(step===2?'墨滚还没经过整块木板。':'纸背还没完全擦匀。')+'你可以试着印出现在的效果，再和下一张比一比。</p><div class="row">'+btn('keep','试印一张')+btn('assist','帮我补齐','','primary')+'</div>');return
 }
 change(step+1)
}
function act(a){
 if(a!=='sound')fx();
 if(/^tool\d/.test(a))return guide(+a.slice(4));
 if(a.startsWith('nib')){tool=+a.slice(3);updateUI();return}
 if(a.startsWith('seal')){stamp=+a.slice(4);mode=1;panel.close();render();return}
 switch(a){
 case 'start':begin();break;
 case 'free':begin(true);break;
 case 'tools':guide();break;
 case 'undo':undo();break;
 case 'close':exitPanel();break;
 case 'load':inking=true;dragged=false;updateUI();render();break;
 case 'next':next();break;
 case 'demo':demo();break;
 case 'keep':panel.close();change(step+1);break;
 case 'assist':panel.close();demo();break;
 case 'clear':stopDemo();dragged=false;if(step===1){history=[];wipe(carved)}if(step===2){inkLevel=0;wipe(inked)}if(step===4){rubLevel=0;wipe(rubbed)}render();break;
 case 'home':show('<h2>回到工坊首页？</h2><p>这次的刀痕和印画会清空。'+(step===6?'想留作纪念，记得先保存作品。':'')+'</p><div class="row">'+btn('close','继续制作')+btn('leave','回到首页','home','primary')+'</div>');break;
 case 'leave':panel.close();change(-1);break;
 case 'sound':sound=!sound;$('#audio i').innerHTML=icon(sound?'volume':'mute');$('#audio').setAttribute('aria-label',sound?'关闭音效':'开启音效');if(sound)fx();notice(sound?'音效已开启':'音效已关闭');break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('当前窗口不支持全屏'));break;
 case 'help':show('<h2>跟着小宝学木刻</h2><p><b>先来认一认</b>　点桌上的红色加号，看看林叔叔怎么用这些工具。</p><p><b>用手指或鼠标</b>　按住拖动就能操作。刻掉的地方会留白，留下的地方才能沾墨。也可以选「自由刻画」，在空白木板上刻自己的图案。</p><p><b>用摄像头</b>　点「手势模式」，在镜头前张开双手。捏住再移动，松开就放下。遇到困难可以随时用触屏或鼠标接着做。</p><p><b>让画动起来</b>　印好故事里的画后，点「让画动起来」。开启手势后，张开手掌，从靠近到分开就能看动画，再合拢就能回来。</p><p>这里都是虚拟工具，现实中使用刻刀请让大人陪同。</p><div class="row">'+btn('tools','认识工具','book')+btn('close','知道了','check','primary')+'</div>');break;
 case 'camera':cameraPanel();break;
 case 'stop':stopCam();break;
 case 'enable':startCam();break;
 case 'switch':changeHand();break;
 case 'again':wipe(inked);wipe(rubbed);inkLevel=rubLevel=0;signPos=null;change(2);break;
 case 'save':download();break;
 case 'stamp':show('<h2>选一方印章</h2><p>选好后，点一下画面就能落印。再选一次可以换位置。</p><div class="row">'+seals.map((t,i)=>btn('seal'+i,t,'','primary')).join('')+'</div><div class="row">'+btn('unseal','不盖章')+'</div>');break;
 case 'unseal':signPos=null;mode=0;finishPrint();render();panel.close();break;
 case 'preview':preview();break;
 case 'movie':preview(true);break;
 case 'film-toggle':toggleFilm();break;
 case 'film-sound':if(film){film.v.muted=!film.v.muted;film.soundButton()}break
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b&&!b.disabled)act(b.dataset.do)});
if(!document.fullscreenEnabled)$('#full').hidden=true;
document.onfullscreenchange=()=>$('#full').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏显示');


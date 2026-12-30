// MediaPipe runs locally and only after an explicit camera request.
let camStream,detector,attempt=0,tracked=[],held=false,domFocus=null,dominant=1,blocked=false,spreading=false,resetSpread=false;
const cam=$('#camera video'),handbtn=$('#handbtn'),dots=$$('.finger');
function cameraPanel(){
 let running=!!camStream;
 show('<h2>用双手做木刻</h2><p><b>先把双手放进镜头</b>　坐在光线充足的地方，手掌朝前，两只手稍微分开。蓝色是扶板的手，红色是操作的手。</p><p><b>捏一捏</b>　用操作手的食指移动光点，拇指和食指捏合一下选按钮。刻版、滚墨和擦印时，另一只手张开，操作手捏着移动。</p><p><b>一起拉</b>　转印和铺纸时，双手捏合向下拉。揭纸时，双手从下往上拉。松开就停下。</p><p><b>让画动起来</b>　印好故事里的画后，张开手掌，先靠近再向两边拉开。播放时把双手合拢就能回来。</p><p>仅在本机识别双手，不录制、不上传。请在家长同意后开启。不开摄像头也能完成全部步骤。</p><div class="row">'+btn('switch',dominant?'惯用右手':'惯用左手')+btn(running?'stop':'enable',running?'关闭摄像头':'开启摄像头','hand','primary')+'</div>')
}
function changeHand(){dominant=1-dominant;cameraPanel()}
function clearGrip(){
 spreading=resetSpread=false;
 if(held){held=false;release()}
 dots.forEach(d=>d.hidden=true);
 domFocus?.classList.remove('hover');domFocus=null;tracked=[]
}
function stopCam(){
 attempt++;if(panel.open)panel.close();camStream?.getTracks().forEach(t=>t.stop());camStream=null;cam.srcObject=null;clearGrip();$('#camera').hidden=true;handbtn.classList.remove('active');handbtn.querySelector('span').textContent='手势模式';updateUI()
}
async function startCam(){
 panel.close();let key=++attempt;
 if(!navigator.mediaDevices?.getUserMedia)return fail('当前窗口无法使用摄像头。请在浏览器里打开网页，或直接用触摸和鼠标操作。');
 $('#camera').hidden=false;$('#state').textContent='正在准备…';
 try{
 const live=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}});
 if(key!==attempt){live.getTracks().forEach(t=>t.stop());return}
 camStream=live;cam.srcObject=live;await cam.play();$('#state').textContent='正在加载手势…';
 if(!detector){
 const {FilesetResolver,HandLandmarker}=await import('./mp/vision_bundle.mjs');
 const fs=await FilesetResolver.forVisionTasks(new URL('./mp',location.href).href);
 const obj=await HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:new URL('mp/hand.task',location.href).href,delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.42,minHandPresenceConfidence:.45,minTrackingConfidence:.45});
 if(key!==attempt){obj.close();return}
 detector=obj
 }
 if(key!==attempt)return;
 handbtn.classList.add('active');handbtn.querySelector('span').textContent='手势已开';
 updateUI();let last=-1,tm=0;
 function detect(now){
 if(key!==attempt)return;
 if(live.getVideoTracks()[0]?.readyState==='ended')return stopCam();
 if(cam.readyState>=2&&cam.currentTime!==last&&now-tm>40){
 try{tm=now;last=cam.currentTime;gesture(detector.detectForVideo(cam,now).landmarks)}
 catch(e){console.warn(e);return fail('手势暂停，请重新开启或用手指继续。')}
 }
 requestAnimationFrame(detect)
 }
 requestAnimationFrame(detect)
 }catch(e){
 if(key===attempt)fail(e.name==='NotAllowedError'?'没有摄像头权限。可在浏览器中允许访问，或直接用手指、鼠标操作。':e.name==='NotFoundError'?'未找到摄像头，仍可用触屏或鼠标继续。':'无法启动手势识别，请用浏览器打开并检查摄像头和模型文件。')
 }
}
function fail(s){stopCam();notice(s)}
function gesture(hands){
 const dist=(a,b)=>Math.hypot((a.x-b.x)*cam.videoWidth,(a.y-b.y)*cam.videoHeight);
 let points=hands.map(h=>({x:clamp((.89-h[8].x)/.78)*innerWidth,y:clamp((h[8].y-.1)/.75)*innerHeight,g:dist(h[4],h[8])/Math.max(1,dist(h[5],h[17]))})).sort((a,b)=>a.x-b.x);
 if(dominant)points.reverse();
 const state=$('#state');
 if(points.length<2)spreading=false;
 if(!points.length){clearGrip();blocked=true;state.textContent='请伸出双手';return}
 let fresh=points.length!==tracked.length;
 points.forEach((p,i)=>{
 let last=fresh?null:tracked[i];
 if(last){p.x=last.x*.5+p.x*.5;p.y=last.y*.5+p.y*.5}
 p.on=p.g<(last?.on?.52:.33);
 let d=dots[i];d.hidden=false;d.style.left=p.x+'px';d.style.top=p.y+'px';d.classList.toggle('held',p.on)
 });
 if(points.length<2)dots[1].hidden=true;
 let [a,b]=points,click=a.on&&!tracked[0]?.on&&!fresh;
 if(!a.on&&!b?.on)blocked=false;
 tracked=points;state.textContent=b?'双手已识别':'请伸出另一手';
 let hit=document.elementFromPoint(a.x,a.y)?.closest('button');
 if(hit!==domFocus){domFocus?.classList.remove('hover');domFocus=hit;hit?.classList.add('hover')}
 if(!held&&click&&hit&&!blocked){blocked=true;hit.click();return}
 if(panel.open&&panel.classList.contains('big')&&b&&!a.on&&!b.on){let span=Math.abs(a.x-b.x)/innerWidth;if(span>.48)resetSpread=true;if(resetSpread&&span<.26){resetSpread=false;spreading=false;exitPanel();return}}
 if(panel.open||step<0||mouse.size||blocked||timerDemo)return;
 if(step===6&&!mode&&b&&!a.on&&!b.on){
 const sep=Math.abs(a.x-b.x)/innerWidth;
 if(sep<.34)spreading=true;
 if(spreading&&sep>.56){spreading=false;preview(!free);resetSpread=true;return}
 }
 let dual=[0,3,5].includes(step),p=coord(a.x,a.y),start;
 if(dual&&b){let q=coord(b.x,b.y);tilt=clamp((p.y-q.y)*(dominant?1:-1)/2,-115,115);p={x:W/2,y:(p.y+q.y)/2}}
 let r=B.getBoundingClientRect();
 start=dual?a.on&&b?.on:a.on&&(step===6||b&&!b.on);
 if(!start){if(held){held=false;release()}if(!hit&&b&&!dual)cursor(p);else if(!held)cursor(null);return}
 if(!held){
 if(hit||(!dual&&(a.x<r.left||a.x>r.right||a.y<r.top||a.y>r.bottom)))return;
 if(dual&&(p.y<(step===5?.45:0)*H||p.y>(step===5?1:.63)*H))return;
 if(step===6){blocked=true;startAction(p);return}
 held=true;startAction(p)
 }else moveAction(p)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&camStream)stopCam()});
window.addEventListener('pagehide',()=>{if(camStream)stopCam()})

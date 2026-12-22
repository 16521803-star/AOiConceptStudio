const defaultMC='https://cdn.fbsbx.com/v/t65.102178-21/960207852_2800855920389210_1125739041579943760_n.jpg/a_oi_concept_30s_silent.mp4?_nc_ht=cdn.fbsbx.com&_nc_ohc=aGNecx2K_p0Q7kNvwFRNT_d&sdl=0&ccb=14-4&oh=00_AQWYuvg-vjze1WB4x7wpIQDD7CHgSsGnOZ4-5n_MmX61sQ&oe=6B50C8E8&_nc_sid=4ee932';
function setupMC(){
  const video=$('mcVideo'), field=$('mcUrl'), note=$('mcStatus');
  const bus=new BroadcastChannel('aoi-mc-'+location.pathname);
  let url='', enabled=true, speaking=false, rate=1, pending=null;
  let lastTime=-1, lastProgress=Date.now(), retries=0, correction=0, started=false;
  const cache=typeof indexedDB==='undefined'?null:makeVideoCache(video,()=>enabled);
  video.preload='auto';
  function setSpeed(){
    const target=rate+correction;
    if(!Number.isFinite(video.playbackRate)||Math.abs(video.playbackRate-target)>.001)video.playbackRate=target;
  }
  function send(){
    if(!screenMode)bus.postMessage({running:!video.paused&&video.readyState>=3,url,enabled,speaking,rate,time:video.currentTime||0,at:Date.now()});
  }
  function align(){
    if(!pending||!video.duration||!Number.isFinite(video.duration))return;
    const d=video.duration;
    const elapsed=(Date.now()-pending.at)/1000;
    const target=(pending.time+elapsed*pending.rate)%d;
    // Compare on a circle: 29.95 s and 0.05 s are only 100 ms apart.
    const drift=((target-video.currentTime+1.5*d)%d)-d/2;
    const valid=pending.running&&elapsed>=0&&elapsed<2&&enabled;
    pending=null;
    correction=0;
    if(valid&&!video.seeking){
      if(Math.abs(drift)>1.5 || (!started&&Math.abs(drift)>.15)){
        video.currentTime=target;
      }else if(Math.abs(drift)>.08){
        correction=Math.max(-.04,Math.min(.04,drift/3));
      }
    }
    setSpeed();
  }
  function apply(next,on){
    if(!on)video.autoplay=false;
    if(enabled!==on||next!==url){
      lastProgress=Date.now();lastTime=-1;retries=0;started=false;correction=0;
    }
    enabled=on;
    $('mcEnabled').checked=enabled;
    if(next!==url){
      url=next;
      field.value=url.startsWith('local:')?'':url;
      $('mcLink').href=url;
      video.hidden=true;
      video.muted=true;
      if(cache)cache.open(url);
      else video.src=url;
      note.textContent='Đang kết nối video MC…';
    }
    if(!enabled){
      video.pause();
      video.hidden=true;
      note.textContent='Đang dùng ảnh nền.';
    }else if(!cache?.loading && video.paused && !video.error){
      video.play().catch(e=>{
        if(enabled&&e.name!=='AbortError')note.textContent='Không phát được MC. Kiểm tra liên kết hoặc thử lại.';
      });
    }
  }
  function motion(active,speed){
    speaking=active;
    rate=active?speed:1;
    if(!screenMode)setSpeed();
    $('frame').classList.toggle('mcSpeaking',active);
  }
  video.onloadedmetadata=align;
  video.onplaying=()=>{
    started=true;
    setSpeed();
    video.hidden=!enabled;
    if(enabled)note.textContent='MC đang phát lặp · Video tắt tiếng';
    send();
  };
  video.onwaiting=()=>{
    if(enabled)note.textContent='MC đang chờ dữ liệu video…';
  };
  // Recover independently in each window. Never restart when the user turned MC off.
  function recover(){
    if(!enabled||!url||cache?.loading||(cache&&!video.src))return;
    const now=Date.now();
    if(!video.error && !video.paused && video.currentTime!==lastTime){
      if(lastTime>=0)retries=0;
      lastTime=video.currentTime;
      lastProgress=now;
      return;
    }
    if(!video.error&&(video.paused||video.ended)){apply(url,true);return}
    if(now-lastProgress<8000||retries>=2)return;
    lastProgress=now;retries++;
    note.textContent='Đang kết nối lại video MC…';
    const resumeAt=video.ended?0:video.currentTime;
    if(!video.error&&Number.isFinite(video.duration)&&video.duration>0&&video.readyState>=2&&!video.seeking&&retries===1){
      video.currentTime=(resumeAt+.04)%video.duration;
      return;
    }
    video.load();
    video.onloadedmetadata=()=>{
      video.onloadedmetadata=align;
      if(!pending&&resumeAt>0&&resumeAt<video.duration)video.currentTime=resumeAt;
      align();
    };
    apply(url,true);
  }
  setInterval(recover,1500);
  window.addEventListener('pageshow',recover);
  window.addEventListener('online',()=>{retries=0;lastProgress=0;recover()});
  document.addEventListener?.('visibilitychange',()=>{if(!document.hidden)recover()});
  video.onerror=()=>{
    if(cache?.fallback())return;
    video.hidden=true;
    note.textContent='Không tải được video. Đang dùng ảnh sản phẩm, hãy cập nhật link MP4.';
  };
  bus.onmessage=({data})=>{
    if(!screenMode){if(data==='ready')send();return}
    if(data.refresh===url&&cache){cache.open(url);return}
    if(!data.url)return;
    pending=data;
    apply(data.url,data.enabled);
    correction=0;
    motion(data.speaking,data.rate);
    align();
  };
  if(screenMode){bus.postMessage('ready');return}
  let initial=defaultMC,on=true;
  try{initial=localStorage.aoiMCUrl||initial;on=localStorage.aoiMCEnabled!=='off'}catch{}
  apply(initial,on);
  function change(next,active){
    if(!next.startsWith('local:')&&!/^https:\/\//i.test(next)){note.textContent='Cần đường dẫn HTTPS trực tiếp tới video.';return}
    try{localStorage.aoiMCUrl=next;localStorage.aoiMCEnabled=active?'on':'off'}catch{}
    if(video.error&&next===url)url='';
    apply(next,active);send();
  }
  if(cache)cache.controls(()=>url,change,()=>bus.postMessage({refresh:url}));
  else $('mcPick').onclick=()=>{note.textContent='Trình duyệt không hỗ trợ IndexedDB.'};
  $('mcEnabled').onchange=e=>change(url,e.target.checked);
  $('mcApply').onclick=()=>change(field.value.trim(),true);
  $('mcReset').onclick=()=>change(defaultMC,true);
  window.mcVoice=(active,speed=1)=>{
    if(!enabled)return;
    motion(active,speed);
    if(video.paused&&!video.error)apply(url,true);
    send();
  };
  setInterval(()=>{if(enabled)send()},3000);
}

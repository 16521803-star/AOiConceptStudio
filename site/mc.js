const defaultMC='https://cdn.fbsbx.com/v/t65.102178-21/960207852_2800855920389210_1125739041579943760_n.jpg/a_oi_concept_30s_silent.mp4?_nc_ht=cdn.fbsbx.com&_nc_ohc=aGNecx2K_p0Q7kNvwFRNT_d&sdl=0&ccb=14-4&oh=00_AQWYuvg-vjze1WB4x7wpIQDD7CHgSsGnOZ4-5n_MmX61sQ&oe=6B50C8E8&_nc_sid=4ee932';
function setupMC(){
  const video=$('mcVideo'), field=$('mcUrl'), note=$('mcStatus');
  const bus=new BroadcastChannel('aoi-mc-'+location.pathname);
  let url='', enabled=true, speaking=false, rate=1, pending=null;
  function send(){
    if(!screenMode)bus.postMessage({url,enabled,speaking,rate,time:video.currentTime||0,at:Date.now()});
  }
  function align(){
    if(!pending||!video.duration||!Number.isFinite(video.duration))return;
    const t=(pending.time+(Date.now()-pending.at)*pending.rate/1000)%video.duration;
    if(Math.abs(video.currentTime-t)>.25)video.currentTime=t;
    pending=null;
  }
  function apply(next,on){
    enabled=on;
    $('mcEnabled').checked=enabled;
    if(next!==url){
      url=next;
      field.value=url;
      $('mcLink').href=url;
      video.hidden=true;
      video.muted=true;
      video.src=url;
      note.textContent='Đang kết nối video MC…';
    }
    if(!enabled){
      video.pause();
      video.hidden=true;
      note.textContent='Đang dùng ảnh nền.';
    }else if(video.paused && !video.error){
      video.play().catch(e=>{
        if(enabled&&e.name!=='AbortError')note.textContent='Không phát được MC. Kiểm tra liên kết hoặc thử lại.';
      });
    }
  }
  function motion(active,speed){
    speaking=active;
    rate=active?speed:1;
    video.playbackRate=rate;
    $('frame').classList.toggle('mcSpeaking',active);
  }
  video.onloadedmetadata=align;
  video.onplaying=()=>{
    video.hidden=!enabled;
    if(enabled)note.textContent='MC đang phát lặp · Video tắt tiếng';
    send();
  };
  video.onerror=()=>{
    video.hidden=true;
    note.textContent='Không tải được video. Đang dùng ảnh sản phẩm, hãy cập nhật link MP4.';
  };
  bus.onmessage=({data})=>{
    if(!screenMode){if(data==='ready')send();return}
    if(!data.url)return;
    pending=data;
    apply(data.url,data.enabled);
    motion(data.speaking,data.rate);
    align();
  };
  if(screenMode){bus.postMessage('ready');return}
  let initial=defaultMC,on=true;
  try{initial=localStorage.aoiMCUrl||initial;on=localStorage.aoiMCEnabled!=='off'}catch{}
  apply(initial,on);
  function change(next,active){
    if(!/^https:\/\//i.test(next)){note.textContent='Cần đường dẫn HTTPS trực tiếp tới video.';return}
    try{localStorage.aoiMCUrl=next;localStorage.aoiMCEnabled=active?'on':'off'}catch{}
    if(video.error&&next===url)url='';
    apply(next,active);send();
  }
  $('mcEnabled').onchange=e=>change(url,e.target.checked);
  $('mcApply').onclick=()=>change(field.value.trim(),true);
  $('mcReset').onclick=()=>change(defaultMC,true);
  window.mcVoice=(active,speed=1)=>{
    if(!enabled)return;
    motion(active,speed);
    if(video.paused&&!video.error)apply(url,true);
    send();
  };
  setInterval(()=>{if(enabled&&!video.paused)send()},3000);
}

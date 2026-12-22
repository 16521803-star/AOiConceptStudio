const api='http://127.0.0.1:8765';
let current, playProduct;
function stopVoice(){
  const old=current;
  current=null;
  $('loopProgress').textContent='';
  old?.abort();
  if(old)window.mcVoice?.(false);
  window.speechSynthesis?.cancel();
  $('status').textContent='';
}

function setupVoice(){
  const voice=$('voice'), status=$('status'), rate=$('rate');
  async function connect(){
    stopVoice();
    $('connect').disabled=true;
    status.textContent='Đang kết nối VieNeu…';
    try{
      const res=await fetch(api+'/voices',{signal:AbortSignal.timeout(5000)});
      if(!res.ok) throw Error();
      const voices=Object.entries(await res.json());
      if(!voices.length) throw Error();
      voice.length=1;
      for(const [key,label] of voices) voice.add(new Option(label,key));
      voice.value=voices.find(([key,label])=>key===localStorage.aoiVoice)?.[0]
        || voices.find(([,label])=>label.includes('Mai Anh'))?.[0] || voices[0][0];
      status.textContent='VieNeu Turbo · '+voices.length+' giọng · 48 kHz';
    }catch{
      voice.length=1;
      status.textContent='Hãy chạy voice/start.cmd trên laptop rồi bấm Kết nối VieNeu. Có thể dùng giọng trình duyệt trong lúc chờ.';
    }finally{$('connect').disabled=false}
  }
  async function play(text,next,cursor){
    text=spokenDimensions(text);
    stopVoice();
    if(!text.trim()){status.textContent='Nhập lời dẫn trước khi phát.';return}
    const task=current=new AbortController();
    task.resume=next;
    task.cursor=cursor;
    const speed=Number(rate.value);
    function done(msg,success=false){
      if(current!==task) return;
      stopVoice();
      status.textContent=msg;
      if(success) next?.();
    }
    try{
      if(!voice.value){
        const u=new SpeechSynthesisUtterance(text);
        u.lang='vi-VN'; u.rate=speed;
        u.onstart=()=>{if(current===task)window.mcVoice?.(true,speed)};
        u.onend=()=>done('Đã đọc xong.',true);
        u.onerror=()=>done('Không phát được giọng trình duyệt.');
        speechSynthesis.speak(u);
        return;
      }
      if(text.length>3000) return done('Mỗi lượt đọc tối đa 3.000 ký tự.');
      const ctx=new AudioContext();
      task.signal.onabort=()=>ctx.close();
      await ctx.resume();
      if(current!==task)return;
      status.textContent='Đang tạo giọng VieNeu…';
      const {res,source,key}=await audioSource(text,voice.value,task.signal,()=>{
        if(current===task)status.textContent='VieNeu đang bận · Tự động thử lại…';
      });
      if(current!==task)return;
      const chunks=[];
      if(res.status===409) return done('VieNeu đang bận. Thử lại sau vài giây.');
      if(!res.ok) throw Error();
      const reader=res.body.getReader();
      let carry=null, end=0, pending=0, finished=false;
      while(true){
        const part=await reader.read();
        if(part.done) break;
        if(current!==task)return;
        if(key) chunks.push(part.value);
        let bytes=part.value;
        if(carry!==null){
          const joined=new Uint8Array(bytes.length+1);
          joined[0]=carry; joined.set(bytes,1); bytes=joined;
        }
        carry=bytes.length%2 ? bytes.at(-1):null;
        const count=Math.floor(bytes.length/2);
        if(!count) continue;
        const buf=ctx.createBuffer(1,count,48000);
        const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
        const samples=buf.getChannelData(0);
        for(let i=0;i<count;i++) samples[i]=view.getInt16(i*2,true)/32768;
        const src=ctx.createBufferSource();
        src.buffer=buf; src.playbackRate.value=speed; src.connect(ctx.destination);
        end=Math.max(end,ctx.currentTime+(end?0.005:0.16));
        pending++;
        src.onended=()=>{if(--pending===0 && finished) done('Đã đọc xong.',true)};
        if(!task.mcScheduled && window.mcVoice){
          task.mcScheduled=true;
          setTimeout(()=>{if(current===task)window.mcVoice(true,speed)},Math.max(0,(end-ctx.currentTime)*1000));
        }
        src.start(end); end+=buf.duration/speed;
        status.textContent='Đang phát · '+source+' · '+voice.selectedOptions[0].text;
      }
      if(!end || carry!==null) throw Error();
      if(key && current===task){
        const blob=new Blob(chunks);
        remember(key,blob);
        audioStore('put',key,blob).catch(()=>{if($('cacheNote')) $('cacheNote').textContent='Chỉ lưu được trong RAM.'});
      }
      finished=true;
      if(!pending) done('Đã đọc xong.',true);
    }catch{done('Không phát được âm thanh. Kiểm tra kết nối và thử lại.')}
  }
  $('clearAudio').onclick=async()=>{
    if(!confirm('Xóa âm thanh VieNeu đã lưu trên trình duyệt này?'))return;
    stopVoice();
    audioMemory.clear();
    try{await audioStore('clear');$('cacheNote').textContent='Đã xóa âm thanh đã lưu.'}
    catch{$('cacheNote').textContent='Đã xóa RAM. Không truy cập được IndexedDB.'}
  };
  $('connect').onclick=connect;
  voice.onchange=()=>{stopVoice();localStorage.aoiVoice=voice.value};
  rate.oninput=()=>$('rateLabel').value=rate.value+'×';
  $('play').onclick=()=>play($('script').value);
  function read(i,back=null){
    const stages=items[index].stages;
    if(!stages[i]?.text.trim()){
      stopVoice();
      status.textContent='Thiếu lời dẫn ở sản phẩm '+(index+1)+', đoạn '+(i+1)+'.';
      return;
    }
    const product=index;
    showStages(i);
    play(stages[i].text,()=>{
      if(i+1<stages.length)return read(i+1,back);
      if(!$('loopCatalog').checked)return;
      select(back ? back.product : (product+1)%items.length);
      const active=$('list').children[index];
      if(!active.hidden)$('list').scrollTop=active.offsetTop-$('list').children[0].offsetTop;
      read(back?.stage??0);
    },back||{product,stage:i});
    if(current)$('loopProgress').textContent=(product+1)+' / '+items.length+
      (back?' · Quay lại mục '+(back.product+1):'');
  }
  $('playAll').onclick=()=>read(0);
  playProduct=target=>{
    // Repeated requests retain the original loop position, not the previous request.
    const cursor=$('loopCatalog').checked?current?.cursor:null;
    select(target);
    read(0,cursor?.product===target?null:cursor);
  };
  if(typeof setupReplies==='function') setupReplies(text=>{
    const resume=current?.resume;
    play(text,resume,current?.cursor);
  });
  $('sample').onclick=()=>play('Chào cả nhà đến với À Ơi Concept. Hôm nay mình cùng chọn bộ chăn ga thật ưng ý nhé!');
  $('stop').onclick=stopVoice;
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost') connect();
  else status.textContent='Chạy voice/start.cmd trên laptop rồi bấm Kết nối VieNeu.';
}

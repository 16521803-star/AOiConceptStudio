const api='http://127.0.0.1:8765';
let current;
function stopVoice(){
  const old=current;
  current=null;
  old?.abort();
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
  async function play(text){
    stopVoice();
    if(!text.trim()){status.textContent='Nhập lời dẫn trước khi phát.';return}
    const task=current=new AbortController();
    const speed=Number(rate.value);
    function done(msg){
      if(current!==task) return;
      stopVoice();
      status.textContent=msg;
    }
    try{
      if(!voice.value){
        const u=new SpeechSynthesisUtterance(text);
        u.lang='vi-VN'; u.rate=speed;
        u.onend=()=>done('Đã đọc xong.');
        u.onerror=()=>done('Không phát được giọng trình duyệt.');
        speechSynthesis.speak(u);
        return;
      }
      if(text.length>3000) return done('Mỗi lượt đọc tối đa 3.000 ký tự.');
      const ctx=new AudioContext();
      task.signal.onabort=()=>ctx.close();
      await ctx.resume();
      status.textContent='Đang tạo giọng VieNeu…';
      const res=await fetch(api+'/speech',{method:'POST',signal:task.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice:voice.value})});
      if(res.status===409) return done('VieNeu đang bận. Thử lại sau vài giây.');
      if(!res.ok) throw Error();
      const reader=res.body.getReader();
      let carry=null, end=0, pending=0, finished=false;
      while(true){
        const part=await reader.read();
        if(part.done) break;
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
        src.onended=()=>{if(--pending===0 && finished) done('Đã đọc xong.')};
        src.start(end); end+=buf.duration/speed;
        status.textContent='Đang phát · '+voice.selectedOptions[0].text;
      }
      if(!end || carry!==null) throw Error();
      finished=true;
      if(!pending) done('Đã đọc xong.');
    }catch{done('Không phát được âm thanh. Kiểm tra kết nối và thử lại.')}
  }
  $('connect').onclick=connect;
  voice.onchange=()=>{stopVoice();localStorage.aoiVoice=voice.value};
  rate.oninput=()=>$('rateLabel').value=rate.value+'×';
  $('play').onclick=()=>play($('script').value);
  $('sample').onclick=()=>play('Chào cả nhà đến với À Ơi Concept. Hôm nay mình cùng chọn bộ chăn ga thật ưng ý nhé!');
  $('stop').onclick=stopVoice;
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost') connect();
  else status.textContent='Chạy voice/start.cmd trên laptop rồi bấm Kết nối VieNeu.';
}

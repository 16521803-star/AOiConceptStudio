(()=>{
  const salt='a18d99acc2be60bca53b944f92ee1d84';
  const expected='a222a60502c9e61e1397b9e9f33a9b17c282fc3c242be0b4b8f5ca128e19d243';
  const key='aoi:login:'+location.pathname;
  const form=document.getElementById('login');
  const error=document.getElementById('loginError');
  const channel=new BroadcastChannel(key);
  function logout(){
    sessionStorage.removeItem(key);
    location.reload();
  }
  async function enter(){
    const template=document.getElementById('studioTemplate');
    form.replaceWith(template.content);
    document.getElementById('logout').onclick=()=>{
      channel.postMessage('logout');
      logout();
    };
    channel.onmessage=e=>{if(e.data==='logout')logout()};
    for(const tag of document.querySelectorAll('script[data-src]')){
      const script=document.createElement('script');
      script.src=tag.dataset.src;
      await new Promise((resolve,reject)=>{
        script.onload=resolve;
        script.onerror=reject;
        tag.replaceWith(script);
      });
    }
  }
  function launch(){
    enter().catch(()=>alert('Không tải được Studio. Hãy tải lại trang.'));
  }
  form.elements.submitLogin.disabled=false;
  form.onsubmit=async event=>{
    event.preventDefault();
    const {userName,password,submitLogin}=form.elements;
    submitLogin.disabled=true;
    error.textContent='';
    try{
      const encoder=new TextEncoder();
      const material=await crypto.subtle.importKey('raw',encoder.encode(userName.value.trim()+'\0'+password.value),'PBKDF2',false,['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:600000,hash:'SHA-256'},material,256);
      const actual=Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
      password.value='';
      if(actual!==expected){
        error.textContent='Tên đăng nhập hoặc mật khẩu chưa đúng.';
        password.focus();
        return;
      }
      sessionStorage.setItem(key,salt);
      launch();
    }catch{
      error.textContent='Cần HTTPS hoặc localhost và quyền lưu phiên đăng nhập.';
    }finally{submitLogin.disabled=false}
  };
  if(sessionStorage.getItem(key)===salt)launch();
})();

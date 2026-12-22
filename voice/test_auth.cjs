const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('site/auth.js','utf8');
const storage=new Map();
const password=process.env.TEST_LOGIN||'test-only';
const salt=source.match(/const salt='(.*?)'/)[1];
const digest=require('node:crypto').pbkdf2Sync('aoiconcept\0'+password,salt,600000,32,'sha256').toString('hex');
const code=process.env.TEST_LOGIN?source:source.replace(/const expected='.*?'/,"const expected='"+digest+"'");
function load(search=''){
  const elements={password:{focus(){}},userName:{value:'aoiconcept'},submitLogin:{}};
  const login={elements,replaceWith(){login.open=true}}, logout={},loginError={};
  const nodes={login,loginError,logout,studioTemplate:{}};
  vm.runInNewContext(code,{crypto:require('node:crypto').webcrypto,TextEncoder,
    BroadcastChannel:class{postMessage(){}},location:{pathname:'/',search,reload(){}},
    document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  return {login,logout,loginError,submit(value){
    elements.password.value=value;
    return login.onsubmit({preventDefault(){}});
  }};
}
(async()=>{
  const page=load();
  await page.submit('wrong');
  assert.ok(page.loginError.textContent&&!page.login.open&&!load('?screen').login.open);
  await page.submit(password);
  assert.ok(page.login.open&&load('?screen').login.open);
  page.logout.onclick();
  assert.ok(!load().login.open);
  console.log('PASS login, OBS session, logout');
})();

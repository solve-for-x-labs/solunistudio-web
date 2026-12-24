(function(){
var f=document.getElementById('sf'); if(!f) return;
var D=JSON.parse(document.getElementById('sfdata').textContent), msg=document.getElementById('sfmsg'), go=document.getElementById('sfgo');
var t0=null, rid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('sx-'+Date.now()+'-'+Math.random().toString(36).slice(2));
f.addEventListener('input',function(){if(t0===null)t0=performance.now()},{once:true});
function v(n){return (f.elements[n].value||'').trim()}
/* the note goes right under the field to fix; under the button it stays off screen on a phone. Other notes go back to their own place */
var home=msg.previousElementSibling, up=msg.parentElement;
function put(){if(home) home.after(msg); else up.prepend(msg)}
function fail(t,el){var b=el.closest('label')||el; b.after(msg); msg.textContent=t; el.focus({preventScroll:true}); b.scrollIntoView({block:'center'})}
function where(){return [].map.call(f.querySelectorAll('input[name=where]:checked'),function(i){return i.value}).join(', ')}
function text(){
  var L=[D.k[0]+':\n'+v('what')];
  if(where()) L.push(D.k[1]+': '+where());
  if(v('when')) L.push(D.k[2]+': '+v('when'));
  if(v('name')) L.push(D.k[3]+': '+v('name'));
  if(v('mail')) L.push(D.k[4]+': '+v('mail'));
  return L.join('\n\n');
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(!v('what')){return fail(D.need,f.elements.what)}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,63}$/.test(v('mail'))){return fail(v('mail')?D.bad_mail:D.need_mail,f.elements.mail)}
  if(!f.elements.consent.checked){return fail(D.need_consent,f.elements.consent)}
  put(); msg.textContent=''; go.disabled=true; go.textContent=D.sending;
  var extra=[]; if(where()) extra.push(D.k[1]+': '+where()); if(v('when')) extra.push(D.k[2]+': '+v('when'));
  /* no answer in 20 seconds: stop waiting and say so. The same id is sent again, so a second press is not a second inquiry */
  var ctl=self.AbortController?new AbortController():null, wait=ctl&&setTimeout(function(){ctl.abort()},20000);
  fetch(D.api,{method:'POST',signal:ctl?ctl.signal:undefined,credentials:'omit',headers:{'Accept':'application/json','Content-Type':'application/json','Idempotency-Key':rid},
    body:JSON.stringify({requestId:rid,name:v('name'),email:v('mail'),problemType:'\uC544\uC9C1 \uBAA8\uB974\uACA0\uC74C',problem:v('what'),
      currentFlow:'',desiredOutcome:extra.join(' / ')||v('what'),consent:true,hpToken:f.elements.hp.value,
      startedAt:new Date(Date.now()-5000).toISOString(),formActiveMs:t0===null?undefined:Math.round(performance.now()-t0),
      timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone||''),locale:D.locale,source:D.source})})
  .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
  .then(function(x){
    if(!x.ok||!x.j.success) throw new Error('fail');
    document.getElementById('sfh').textContent=D.done_h;
    document.getElementById('sflead').innerHTML=esc(D.done_p).replace('{m}','<b>'+esc(x.j.maskedEmail||v('mail'))+'</b>').replace('{id}','<b>'+esc(x.j.intakeId||'')+'</b>');
    f.hidden=true; window.scrollTo(0,0);
  })
  .catch(function(){var a=document.createElement('a'); a.href='mailto:'+D.to+'?subject='+encodeURIComponent(D.subject); a.textContent=D.to; msg.textContent=D.fail+' '; msg.append(a); go.disabled=false; go.textContent=D.submit})
  .then(function(){clearTimeout(wait)});
});
f.addEventListener('click',function(e){
  var b=e.target.closest('[data-send]'); if(!b) return;
  if(!v('what')){return fail(D.need,f.elements.what)}
  put(); msg.textContent='';
  var t=text(), s=D.subject, q=encodeURIComponent, k=b.getAttribute('data-send');
  if(k==='gmail') window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+q(D.to)+'&su='+q(s)+'&body='+q(t),'_blank','noopener');
  else if(k==='outlook') window.open('https://outlook.live.com/mail/0/deeplink/compose?to='+q(D.to)+'&subject='+q(s)+'&body='+q(t),'_blank','noopener');
  else if(k==='app') location.href='mailto:'+D.to+'?subject='+q(s)+'&body='+q(t);
  else {var all='To: '+D.to+'\n\n'+t; (navigator.clipboard?navigator.clipboard.writeText(all):Promise.reject()).then(function(){msg.textContent=D.copied},function(){
    var a=document.createElement('textarea'); a.value=all; document.body.appendChild(a); a.select(); try{document.execCommand('copy'); msg.textContent=D.copied}catch(_){} a.remove()})}
});
})();

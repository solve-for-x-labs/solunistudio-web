/* One request id per wording (WEB-138). Pressing send again with nothing changed keeps the id, so it stays one request.
   Any change gets a new id: the intake server returns the first record for a known id and drops the new text.
   The server also drops a new id for 15 minutes when email, problem, wanted result and current way are all the same,
   so a change elsewhere (a name, a budget) adds a short line that makes the new request arrive.
   Same rules as src/lib/intake-resend.ts; src/lib/intake-resend.test.mjs runs both. build.py puts this in front of start.js, try.js and launch.js. */
(function(root){
var SKIP={requestId:1,startedAt:1,formActiveMs:1,attribution:1,timezone:1}, MAX=5000;
function uid(){return root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():'intake-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
function clean(v){return String(v||'').trim()}
root.Resend=function(note){
  var last=null, id='', n=0, mark='', seen={};
  return function(body){
    var said=JSON.stringify(body,function(k,v){return SKIP[k]?undefined:typeof v==='string'?v.trim():v});
    if(said!==last){
      var core='='+JSON.stringify([clean(body.email).toLowerCase(),clean(body.problem),clean(body.desiredOutcome),clean(body.currentFlow)]);
      last=said; id=uid(); n++; mark=seen[core]?'['+note+' '+n+']':''; seen[core]=1;
    }
    var out={}, k; for(k in body) out[k]=body[k];
    out.requestId=id;
    if(mark){
      var at=['currentFlow','desiredOutcome','problem'].filter(function(f){return clean(body[f]).length+mark.length+1<=MAX})[0];
      if(at) out[at]=(clean(body[at])+'\n'+mark).trim();
    }
    return out;
  };
};
})(typeof self!=='undefined'?self:globalThis);
/* Launch check self-check (owner 12-22, brandweb-12-22-5). Grading mirrors src/lib/launch-check.ts (Korean company site).
   Pure part first (self.LaunchCheck, tested by test_launch.mjs), page wiring after. */
(function(root){
function grade(D, ans){
  var must=[], tidy=[], answered=0, unknown=0;
  D.q.forEach(function(q){
    var a=ans[q.id]; if(!a) return; answered++;
    if(a==='na' && !q.na) a='unknown';
    if(a==='yes'||a==='na') return;
    if(a==='unknown') unknown++;
    (q.crit?must:tidy).push(q);
  });
  var g=must.length?'high':(tidy.length>=D.medium?'medium':'low');
  var areas=D.areas.map(function(ar){
    var qs=D.q.filter(function(q){return q.area===ar[0]}), open=must.concat(tidy).filter(function(q){return q.area===ar[0]});
    return {id:ar[0],label:ar[1],open:open.length,crit:open.some(function(q){return q.crit}),
      na:qs.every(function(q){return q.na&&ans[q.id]==='na'})};
  });
  return {grade:g,answered:answered,total:D.q.length,must:must,tidy:tidy,unknown:unknown,areas:areas};
}
/* The intake server marks a request high-risk on words like "password", "token", "diagnosis", "contract", "will":
   send question ids and short fixed labels only, never the question text. */
/* MARK is fixed: the intake server knows an English launch check only by these first characters (launch-check-mail.ts ENGLISH_MARK).
   Change it here alone and applicants get the email for app-building inquiries instead. */
var MARK='[Launch check self-check]';
function payload(D, r, ans, f){
  var L={yes:'Yes',no:'No',unknown:'Not sure',na:'No payments'};
  var lines=[MARK+' '+D.grades[r.grade][0]+' · answered '+r.answered+'/'+r.total+' · not sure '+r.unknown,
    'Block first: '+(r.must.map(function(q){return q.id}).join(', ')||'none'),
    'Then tidy up: '+(r.tidy.map(function(q){return q.id}).join(', ')||'none'), 'Answers:'];
  D.q.forEach(function(q,i){lines.push((i+1)+'. '+q.id+' → '+(ans[q.id]?L[ans[q.id]]:'no answer'))});
  return {name:f.name,email:f.email,problemType:'\uC544\uC9C1 \uBAA8\uB974\uACA0\uC74C',problem:lines.join('\n'),
    currentFlow:[f.url&&('Service: '+f.url),f.built&&('Built with: '+f.built)].filter(Boolean).join('\n'),
    desiredOutcome:['Launch check report request ($'+D.price+' USD) · self-check: '+D.grades[r.grade][0],
      f.start&&'Agreed: cancelling is limited once the work starts',f.note].filter(Boolean).join('\n'),
    consent:!!f.consent,hpToken:f.hp||'',locale:D.locale,source:D.source,attribution:f.from||undefined};
}
root.LaunchCheck={grade:grade,payload:payload};
})(typeof self!=='undefined'?self:globalThis);

(function(){
if(typeof document==='undefined') return;
var el=document.getElementById('lcdata'); if(!el) return;
var D=JSON.parse(el.textContent), LC=self.LaunchCheck, ans={}, PAY=D.q.filter(function(q){return q.na}).map(function(q){return q.id});
var quiz=document.getElementById('lcq'), cnt=document.getElementById('lccount'), go=document.getElementById('lcgo'), miss=document.getElementById('lcmiss');
var res=document.getElementById('lcres'), form=document.getElementById('lcf'), msg=document.getElementById('lcmsg'), sub=document.getElementById('lcsub');
var t0=null, resend=self.Resend(/^ko/.test(D.locale)?'\uACE0\uCCD0 \uB2E4\uC2DC \uBCF4\uB0B4\uC2E0 \uC2E0\uCCAD':'Edited and sent again'), last=null;
function E(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function sync(){
  quiz.querySelectorAll('input[type=radio]').forEach(function(i){i.checked=ans[i.name]===i.value});
  var n=Object.keys(ans).length; cnt.textContent=D.t.count.replace('{n}',n);
  quiz.querySelectorAll('.lc-q').forEach(function(x){if(ans[x.dataset.id]) x.classList.remove('lc-miss')});
}
quiz.addEventListener('change',function(e){
  var i=e.target; if(i.type!=='radio') return;
  if(PAY.indexOf(i.name)>=0){
    if(i.value==='na') PAY.forEach(function(id){ans[id]='na'});
    else if(ans[i.name]==='na') PAY.forEach(function(id){if(id!==i.name&&ans[id]==='na') delete ans[id]});
  }
  ans[i.name]=i.value; sync();
});
go.addEventListener('click',function(){
  var left=D.q.filter(function(q){return !ans[q.id]});
  if(left.length){
    miss.textContent=D.t.missing.replace('{n}',left.length);
    left.forEach(function(q){document.querySelector('.lc-q[data-id="'+q.id+'"]').classList.add('lc-miss')});
    var first=document.querySelector('.lc-q[data-id="'+left[0].id+'"]'); first.scrollIntoView({block:'center'}); first.querySelector('input').focus({preventScroll:true}); return;
  }
  miss.textContent=''; last=LC.grade(D,ans); show(last);
});
function li(qs){return qs.length?'<ul>'+qs.map(function(q){return '<li>'+E(q.fix)+'</li>'}).join('')+'</ul>':'<p class="lc-none">'+E(D.t.none)+'</p>'}
function show(r){
  var g=D.grades[r.grade];
  var tiles=r.areas.map(function(a){var s=a.na?D.t.area_na:(a.open?D.t.area_open.replace('{n}',a.open):D.t.area_ok);
    return '<div class="lc-tile '+(a.na?'na':a.crit?'hi':a.open?'mid':'ok')+'"><b>'+E(a.label)+'</b><span>'+E(s)+'</span></div>'}).join('');
  res.innerHTML='<p class="lb">'+E(D.t.result_lb)+'</p><p class="lc-badge g-'+r.grade+'">'+E(g[0])+'</p><h2 id="lcresh" tabindex="-1">'+E(g[1])+'</h2><p class="lc-body">'+E(g[2])+'</p>'
    +'<div class="lc-tiles">'+tiles+'</div><div class="lc-lists"><div><h3>'+E(D.t.block)+'</h3>'+li(r.must)+'</div><div><h3>'+E(D.t.tidy)+'</h3>'+li(r.tidy)+'</div></div>'
    +'<div class="sf-btns"><button class="btn big" type="button" id="lcask">'+E(D.t.ask)+'</button><button class="btn ghost" type="button" id="lcedit">'+E(D.t.edit)+'</button></div>';
  res.hidden=false; document.getElementById('lcreq').hidden=false;
  res.scrollIntoView({block:'start'}); document.getElementById('lcresh').focus({preventScroll:true});
  document.getElementById('lcask').onclick=function(){var u=form.elements.url; u.scrollIntoView({block:'center'}); u.focus({preventScroll:true})};
  document.getElementById('lcedit').onclick=function(){document.getElementById('lcqh').scrollIntoView({block:'start'}); quiz.querySelector('input').focus({preventScroll:true})};
}
form.addEventListener('input',function(){if(t0===null)t0=performance.now()},{once:true});
form.addEventListener('submit',function(e){
  e.preventDefault();
  var v=function(n){return (form.elements[n].value||'').trim()};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,63}$/.test(v('mail'))){msg.textContent=D.f.need_mail; form.elements.mail.focus(); return}
  if(!form.elements.consent.checked){msg.textContent=D.f.need_consent; form.elements.consent.focus(); return}
  if(!form.elements.start.checked){msg.textContent=D.f.need_start; form.elements.start.focus(); return}
  if(!last) last=LC.grade(D,ans);
  msg.textContent=''; sub.disabled=true; sub.textContent=D.f.sending;
  var body=LC.payload(D,last,ans,{name:v('name'),email:v('mail'),url:v('url'),built:v('built'),note:v('note'),consent:true,start:true,hp:form.elements.hp.value,
    from:self.CameFrom&&self.CameFrom.get()});
  body.startedAt=new Date(Date.now()-5000).toISOString(); body.formActiveMs=t0===null?undefined:Math.round(performance.now()-t0);
  body.timezone=(Intl.DateTimeFormat().resolvedOptions().timeZone||''); body=resend(body);
  /* no answer in 20 seconds: stop waiting and say so. Pressed again unchanged it is the same request; changed, it is a new one (resend.js) */
  var ctl=self.AbortController?new AbortController():null, wait=ctl&&setTimeout(function(){ctl.abort()},20000);
  fetch(D.api,{method:'POST',signal:ctl?ctl.signal:undefined,credentials:'omit',headers:{'Accept':'application/json','Content-Type':'application/json','Idempotency-Key':body.requestId},body:JSON.stringify(body)})
  .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
  .then(function(x){
    if(!x.ok||!x.j.success) throw new Error('fail');
    var box=document.getElementById('lcreq');
    box.innerHTML='<h2 tabindex="-1" id="lcdone">'+E(D.f.done_h)+'</h2><p class="lead">'+E(D.f.done_p).replace('{m}','<b>'+E(x.j.maskedEmail||v('mail'))+'</b>').replace('{id}','<b>'+E(x.j.intakeId||'')+'</b>')+'</p>';
    box.scrollIntoView({block:'start'}); document.getElementById('lcdone').focus({preventScroll:true});
  })
  .catch(function(){msg.textContent=D.f.fail+' '; if(D.mail){var a=document.createElement('a'); a.href='mailto:'+D.mail; a.textContent=D.mail; msg.append(a)} sub.disabled=false; sub.textContent=D.f.submit})
  .then(function(){clearTimeout(wait)});
});
sync();
})();

(function(){
var d=document.getElementById('vdata'); if(!d) return;
var D=JSON.parse(d.textContent), h=document.getElementById('vh'), p=document.getElementById('vp'), again=document.getElementById('vagain');
var tok=new URLSearchParams(location.hash.slice(1)).get('token');
function bad(){h.textContent=D.bad_h; p.textContent=D.bad_p; again.hidden=false}
if(!tok){bad(); return}
history.replaceState(null,'',location.pathname);
fetch(D.api,{method:'POST',credentials:'omit',headers:{'Accept':'application/json','Content-Type':'application/json'},body:JSON.stringify({token:tok})})
 .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
 .then(function(x){ if(!x.ok||!x.j.success) return bad(); h.textContent=D.ok_h; p.textContent=D.ok_p.replace('{id}',x.j.intakeId||'') })
 .catch(bad);
})();

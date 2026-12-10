(function(){
var f=document.getElementById('sf'); if(!f) return;
var D=JSON.parse(document.getElementById('sfdata').textContent), msg=document.getElementById('sfmsg');
function text(){
  var w=[].map.call(f.querySelectorAll('input[name=where]:checked'),function(i){return i.value}).join(', ');
  var v=function(n){return (f.elements[n].value||'').trim()};
  var L=[D.k[0]+':\n'+v('what')];
  if(w) L.push(D.k[1]+': '+w);
  if(v('when')) L.push(D.k[2]+': '+v('when'));
  if(v('name')) L.push(D.k[3]+': '+v('name'));
  if(v('mail')) L.push(D.k[4]+': '+v('mail'));
  return L.join('\n\n');
}
f.addEventListener('click',function(e){
  var b=e.target.closest('[data-send]'); if(!b) return;
  if(!f.elements.what.value.trim()){msg.textContent=D.need; f.elements.what.focus(); return}
  msg.textContent='';
  var t=text(), s=D.subject, q=encodeURIComponent;
  var k=b.getAttribute('data-send');
  if(k==='gmail') window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+q(D.to)+'&su='+q(s)+'&body='+q(t),'_blank','noopener');
  else if(k==='outlook') window.open('https://outlook.live.com/mail/0/deeplink/compose?to='+q(D.to)+'&subject='+q(s)+'&body='+q(t),'_blank','noopener');
  else if(k==='app') location.href='mailto:'+D.to+'?subject='+q(s)+'&body='+q(t);
  else {var all='To: '+D.to+'\n\n'+t; (navigator.clipboard?navigator.clipboard.writeText(all):Promise.reject()).then(function(){msg.textContent=D.copied},function(){
    var a=document.createElement('textarea'); a.value=all; document.body.appendChild(a); a.select(); try{document.execCommand('copy'); msg.textContent=D.copied}catch(_){} a.remove()})}
});
})();

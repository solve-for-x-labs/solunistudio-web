(function(){
document.querySelectorAll('[data-tm]').forEach(function(root){
  var D=JSON.parse(root.querySelector('.tm-data').textContent), T=D.T, L=D.L, by={}, ag={};
  D.N.forEach(function(n){by[n.id]=n}); D.A.forEach(function(a){ag[a.id]=a});
  var st={sel:'git',grp:'all'}, timer=null, card=root.querySelector('.tm-card');
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function f(s,o){return s.replace(/\{(\w+)\}/g,function(_,k){return o[k]})}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function q(s){return root.querySelectorAll(s)}
  function set(k,v,h){var e=card.querySelector('[data-f="'+k+'"]'); if(h)e.innerHTML=v; else e.textContent=v}
  function lk(id,label){return '<button type="button" class="tm-lk" data-go="'+id+'">'+esc(label)+'</button>'}
  function draw(){
    var a=ag[st.sel], n=by[st.sel];
    q('[data-dim]').forEach(function(e){var id=e.getAttribute('data-dim'), lit=a?a.uses.indexOf(id)>=0:(st.grp==='all'||by[id].g===st.grp); e.classList.toggle('on',!lit)});
    q('[data-ring]').forEach(function(e){e.classList.toggle('on',e.getAttribute('data-ring')===st.sel)});
    q('.tm-hs').forEach(function(e){e.setAttribute('aria-pressed',e.getAttribute('data-go')===st.sel?'true':'false')});
    q('.tm-ag').forEach(function(e){e.setAttribute('aria-pressed',e.getAttribute('data-go')===st.sel?'true':'false')});
    q('.tm-ch').forEach(function(e){e.setAttribute('aria-pressed',(!a&&e.getAttribute('data-grp')===st.grp)?'true':'false')});
    if(a){
      set('tag',T.agent_tag); set('name',a.name); set('role',f(T.agent_role,{r:a.role})); set('what',a.sv.join(' · '));
      set('linkHead',T.stops);
      set('links',a.uses.filter(function(u){return L.indexOf(u)>=0}).map(function(u){return lk(u,by[u].step||T.middle)}).join(''),1);
      set('feed',f(T.feed,{f:esc(T.agent_feed)}),1);
    } else {
      set('tag',n.step?f(T.step_tag,{s:n.step}):T.tags[n.g]); set('name',n.name); set('role',n.role); set('what',n.what);
      set('linkHead',T.wired); set('links',n.links.map(function(u){return lk(u,by[u].name)}).join(''),1);
      set('feed',f(T.feed,{f:esc(n.feed)}),1);
    }
    var i=L.indexOf(st.sel);
    root.querySelector('[data-steptext]').textContent=i>=0?(n&&n.step?f(T.step_tag,{s:n.step}):T.tags.mid):(a?T.agent_view:T.off_line);
    root.querySelector('[data-play-label]').textContent=timer?T.pause:T.play;
    root.classList.toggle('playing',!!timer);
  }
  function stop(){if(timer){clearInterval(timer);timer=null}}
  function pick(id){stop(); st.sel=id; if(by[id]&&st.grp!=='all'&&by[id].g!==st.grp)st.grp='all'; draw()}
  root.addEventListener('click',function(ev){
    var b=ev.target.closest('button'); if(!b||!root.contains(b))return;
    if(b.hasAttribute('data-go')) return pick(b.getAttribute('data-go'));
    if(b.hasAttribute('data-grp')){stop(); var g=b.getAttribute('data-grp'); st.grp=g;
      if(ag[st.sel]||(g!=='all'&&by[st.sel].g!==g)){var first=D.N.filter(function(n){return g==='all'||n.g===g})[0]; st.sel=first?first.id:'git'}
      return draw()}
    if(b.hasAttribute('data-step')){stop(); var d=+b.getAttribute('data-step'), k=L.indexOf(st.sel);
      st.sel=L[k<0?0:Math.min(L.length-1,Math.max(0,k+d))]; st.grp='all'; return draw()}
    if(b.hasAttribute('data-play')){
      if(timer){stop(); return draw()}
      var s=L.indexOf(st.sel); st.sel=(s>=0&&s<L.length-1)?st.sel:L[0]; st.grp='all';
      timer=setInterval(function(){var k=L.indexOf(st.sel); if(k<0||k>=L.length-1){stop()} else st.sel=L[k+1]; draw()},reduce?2600:1700);
      draw();
    }
  });
  draw();
});
})();
/* How a visitor reached the launch check (brandweb-12-22-7). Read once, when the request is sent (launch.js), after the first box is ticked.
   Nothing is written to the browser: EU and UK rules (ePrivacy Art. 5(3), PECR reg. 6) ask for consent before a site stores something like this,
   and session storage counts. Only /launch-check/ loads this file. Cost of that: a visitor who came from a search to one of our pages first
   is recorded with that page, not with the search.
   Kept: four utm labels, the referring host, one path. Never read: search words (utm_term, q), full addresses, click IDs.
   Same fields as the company site and the intake server (attribution.ts). What is recorded is described in content_launch.PRIVACY. */
(function(root){
var MAX=120;
/* A label is a short plain word. Emails, phone numbers and long IDs that someone put in a link are dropped. */
function label(v){
  v=String(v||'').replace(/\s+/g,' ').trim();
  if(!v||v.length>MAX||!/^[\p{L}\p{N} ._+:|\/-]+$/u.test(v)) return '';
  return /\d{10,}/.test(v.replace(/[ ._+-]/g,''))||/[0-9a-f-]{20,}/i.test(v)?'':v;
}
function host(referrer,own){
  try{var h=new URL(referrer).hostname.toLowerCase(); return h!==own&&/^[a-z0-9.-]+$/.test(h)?h.slice(0,MAX):''}catch(_){return ''}
}
/* The page of ours that led here, or null. Its address still carries the utm labels of the link that opened it. */
function ours(referrer,loc){
  try{var u=new URL(referrer); return u.hostname===loc.hostname&&u.pathname!==loc.pathname?u:null}catch(_){return null}
}
function read(loc,referrer,now){
  var before=ours(referrer,loc), at=/[?&]utm_/.test(loc.search)||!before?loc:before, q=new URLSearchParams(at.search), h=host(referrer,loc.hostname);
  return {source:label(q.get('utm_source'))||h||(before?'site':'direct'), medium:label(q.get('utm_medium'))||(h?'referral':before?'internal':'direct'),
    campaign:label(q.get('utm_campaign')), content:label(q.get('utm_content')), referrerHost:h, landingPath:at.pathname.slice(0,MAX), capturedAt:now};
}
function get(){return read(location,document.referrer,new Date().toISOString())}
root.CameFrom={read:read,get:get};
})(typeof self!=='undefined'?self:globalThis);

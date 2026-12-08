
(function(){
document.querySelectorAll('.yr').forEach(function(e){e.textContent=new Date().getFullYear()});
var hints={'Get a quote':'Anything else we should know, like your current copier, paper sizes or stapling.','Service or toner':'Which machine, what is going on, and any error code on the screen. For toner, which colors.','Question':'What would you like to know?'};
document.querySelectorAll('.cform').forEach(function(f){
  var m=f.querySelector('textarea'),qx=f.querySelector('.qx');
  function upd(v){if(m)m.placeholder=hints[v]||'';if(qx)qx.hidden=(v!=='Get a quote');}
  f._set=function(v){f.querySelectorAll('input[name=type]').forEach(function(r){r.checked=(r.value===v)});upd(v);};
  var c=f.querySelector('input[name=type]:checked');if(c)upd(c.value);
  f.querySelectorAll('input[name=type]').forEach(function(r){r.addEventListener('change',function(){upd(r.value)})});
  f.addEventListener('submit',function(e){e.preventDefault();var msg=f.querySelector('.fmsg'),btn=f.querySelector('button[type=submit]');
    if(!f.name.value.trim()||!f.email.value.trim()){msg.textContent='Add your name and email so we can reply.';return;}
    if(f.company&&!f.company.value.trim()){msg.textContent='Add your company or school so we know who we are helping.';return;}
    var ty=f.querySelector('input[name=type]:checked');if(ty&&ty.value==='Get a quote'&&f.city&&!f.city.value.trim()){msg.textContent='Add the city so we know where the copier is going.';return;}
    if(f.botcheck&&f.botcheck.value){return;}
    var data={access_key:'338dfda2-6706-4f9b-9720-7b8fad07832e',from_name:'BAOS website'};
    new FormData(f).forEach(function(v,k){if(k!=='botcheck'&&v!=='')data[k]=v;});
    data.subject=(data.type||'Website message')+' from '+(data.company||data.name)+' (website)';
    btn.disabled=true;msg.textContent='Sending...';
    fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
     .then(function(r){return r.json()}).then(function(j){
       if(j.success){f.reset();var c=f.querySelector('input[name=type]:checked');if(f._set)f._set('Get a quote');msg.textContent='Thanks, we got your message. We will reply by email, usually the same business day.';}
       else{msg.textContent='Something went wrong. Please email us at info@bayareaofficesystems.com.';}
     }).catch(function(){msg.textContent='Something went wrong. Please email us at info@bayareaofficesystems.com.';})
     .finally(function(){btn.disabled=false;});});
});
function root(){return document;}
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-type]'); if(!el)return;
  var f=root().querySelector('.cform'); if(!f)return;
  e.preventDefault(); f._set(el.getAttribute('data-type'));
  var c=root().querySelector('#contact'); if(c)c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});
var tabs=document.querySelectorAll('.tabs a[data-sec]');
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){var id=en.target.id;tabs.forEach(function(a){a.classList.toggle('on',a.dataset.sec===id)})}})},{rootMargin:'-45% 0px -50% 0px'});
  window._spy=function(){io.disconnect();tabs.forEach(function(a){a.classList.remove('on')});root().querySelectorAll('section[id]').forEach(function(s){io.observe(s)})};
  window._spy();
}
})();

if(location.hash){var h=document.getElementById(location.hash.slice(1));if(h)setTimeout(function(){h.scrollIntoView()},0);}

/* contact: chat-style questions. The regular form stays as the fallback when scripts are off. */
(function(){
var box=document.querySelector('.chatbox'),form=document.querySelector('.cform');if(!box||!form)return;
var log=box.querySelector('.chatlog'),row=box.querySelector('.chatrow'),inp=box.querySelector('.chatin'),btn=box.querySelector('.chatsend'),back=box.querySelector('.chatback'),count=box.querySelector('.chatcount'),alt=box.querySelector('.chatalt'),oldSet=form._set;
var d={},cur=null,idx=-1,hist=[],opts=null,t0=0,nudge=0,MAIL='info@bayareaofficesystems.com';
var steps=[
 {k:'type',q:'Hi. How can we help you?',chips:['Get a quote','Service or toner','Something else'],map:{'Something else':'Question'},pick:true,lead:true},
 {k:'name',q:"What's your name?",req:'Add your name so we can reply.',ac:'name'},
 {k:'email',q:function(){return 'Thanks, '+d.name.split(' ')[0]+'. What email should we reply to?'},req:'Add an email address so we can reply.',email:true,ac:'email'},
 {k:'company',q:'What company or school are you with?',req:'Add your company or school so we know who we are helping.',ac:'organization'},
 {k:'city',q:'What city is the copier for?',req:'Add the city so we know where the copier is going.',ac:'address-level2',only:'Get a quote'},
 {k:'volume',q:'Roughly how many pages do you print a month?',chips:['Under 1,000','1,000 to 3,000','3,000 to 10,000','Over 10,000','Not sure'],map:{'Not sure':''},pick:true,only:'Get a quote'},
 {k:'color',q:'Mostly color or black and white?',chips:['Mostly black and white','A mix','Mostly color','Not sure'],map:{'Not sure':''},pick:true,only:'Get a quote'},
 {k:'timeline',q:'When do you need it?',chips:['As soon as possible','In 1 to 3 months','When our lease ends','Just comparing','Not sure'],map:{'When our lease ends':'When our current lease ends','Just comparing':'Just comparing options','Not sure':''},pick:true,only:'Get a quote'},
 {k:'message',q:function(){return d.type==='Get a quote'?'Tell us more about what you are looking for.':d.type==='Service or toner'?'Which machine, what is going on, and any error code on the screen? For toner, which colors?':'What would you like to know?'},
  chips:function(){return d.type==='Get a quote'?['Skip this']:[]},map:{'Skip this':''},quiet:true,req:function(){return d.type==='Get a quote'?'':'Add a line or two so we know how to help.'}}
];
function val(v){return typeof v==='function'?v():v}
function bottom(){log.scrollTop=log.scrollHeight}
function say(cls,txt){var p=document.createElement('p');p.className=cls;p.textContent=txt;log.appendChild(p);bottom();return p}
function options(list,lead,fn){
  if(opts){opts.remove();opts=null}if(!list||!list.length)return;
  opts=document.createElement('div');opts.className='chatopts'+(lead===true?' lead':lead?' '+lead:'');
  list.forEach(function(c){var b=document.createElement('button');b.type='button';b.textContent=c;b.addEventListener('click',function(){fn(c)});opts.appendChild(b)});
  log.appendChild(opts);bottom();
}
function ask(focus){
  do{idx++}while(steps[idx]&&steps[idx].only&&steps[idx].only!==d.type);
  cur=steps[idx];if(!cur){confirmSend();return}
  log.classList.toggle('start',idx===0);
  cur.mark=log.children.length;say('cb',val(cur.q));
  options(val(cur.chips),cur.lead?true:cur.quiet?'quiet':false,function(c){answer(c,true)});
  row.hidden=!!cur.pick;inp.value='';inp.type=cur.email?'email':'text';inp.setAttribute('autocomplete',cur.ac||'off');
  back.hidden=!hist.length;
  var tot=steps.filter(function(s){return !s.only||s.only===d.type}).length,n=steps.slice(0,idx+1).filter(function(s){return !s.only||s.only===d.type}).length;count.textContent=idx>0?n+' of '+tot:'';
  if(focus&&!cur.pick)inp.focus({preventScroll:true});
  bottom();
}
function answer(v,chip){
  if(!cur)return;v=(v||'').trim();var need=val(cur.req);
  if(!chip){if(!v&&need){say('cb',need);return}if(!v&&!need){v='Skip this';chip=true}if(cur.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){say('cb','That email does not look right. Please check it.');return}}
  if(!t0)t0=Date.now();options(null);say('cu',v);
  d[cur.k]=chip?((cur.map&&v in cur.map)?cur.map[v]:(v==='Skip'?'':v)):v;
  hist.push(idx);cur=null;setTimeout(function(){ask(true)},260);
}
function confirmSend(){
  row.hidden=true;count.textContent='Last step';back.hidden=!hist.length;
  say('cb','One last step. Tap Send message and we will reply to '+d.email+'.');
  options(['Send message'],'go',function(){send()});
  var n=nudge=Date.now();setTimeout(function(){if(nudge===n&&opts&&opts.className.indexOf('go')>-1){var p=document.createElement('p');p.className='cb';p.textContent='Not sent yet. Tap Send message to finish.';log.insertBefore(p,opts);bottom()}},20000);
}
function goBack(){
  if(!hist.length)return;nudge=0;var i=hist.pop(),s=steps[i];options(null);
  while(log.children.length>s.mark)log.lastChild.remove();
  delete d[s.k];idx=i-1;ask(true);
}
function send(){
  nudge=0;cur=null;row.hidden=true;back.hidden=true;count.textContent='';options(null);var p=say('cb','Sending...');
  if(Date.now()-t0<3000){p.textContent='Something went wrong. Please email us at '+MAIL+'.';return}
  var data={access_key:'338dfda2-6706-4f9b-9720-7b8fad07832e',from_name:'BAOS website'};
  for(var k in d){if(d[k])data[k]=d[k]}
  data.subject=(data.type||'Website message')+' from '+(data.company||data.name)+' (website)';
  fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
   .then(function(r){return r.json()}).then(function(j){p.textContent=j.success?"Message sent! We'll reply by email, usually the same business day.":'Something went wrong. Please email us at '+MAIL+'.';done(j.success)})
   .catch(function(){p.textContent='Something went wrong. Please email us at '+MAIL+'.';done(false)});
}
function done(ok){options([ok?'Send another message':'Try again'],false,function(){if(ok){d={};hist=[];log.innerHTML='';opts=null;idx=-1;ask(true)}else{send()}})}
btn.addEventListener('click',function(){answer(inp.value)});
back.addEventListener('click',goBack);
var fa=form.querySelector('.formalt');
alt.addEventListener('click',function(){box.hidden=true;form.hidden=false;form._set=oldSet;if(fa)fa.hidden=false;var f1=form.querySelector('input[name=name]');if(f1)f1.focus({preventScroll:true})});
if(fa)fa.addEventListener('click',function(){form.hidden=true;box.hidden=false;form._set=chatSet});
inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();answer(inp.value)}});
form.hidden=true;box.hidden=false;ask(false);
function chatSet(t){if(idx===0&&cur){answer(t==='Question'?'Something else':t,true)}}
form._set=chatSet;
})();

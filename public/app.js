
(function(){
var $=function(i){return document.getElementById(i)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var KEY='';try{KEY=sessionStorage.getItem('sdbrim-admin')||''}catch(e){}
function hdr(extra){var h=extra||{};if(KEY)h['x-admin-key']=KEY;return h}
function api(p,b){return fetch(p,b===undefined?{headers:hdr()}:{method:'POST',headers:hdr({'content-type':'application/json'}),body:JSON.stringify(b)}).then(function(r){return r.json().catch(function(){return{error:'The server did not answer (HTTP '+r.status+').'}}).then(function(j){if(r.status===401&&KEY){signOut();toast('Admin session ended. Sign in again.')}return j})})}
function toast(t){var e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(function(){e.hidden=true},4000)}
var ST=null,msgs=[],busy=false;
var SUGG=['What does this knowledge base cover?','Summarise the key points of the latest document','Which risks are mentioned and how are they mitigated?','Explain the main process step by step'];
$('sugg').innerHTML=SUGG.map(function(s,i){return '<button type="button" data-i="'+i+'">'+esc(s)+'</button>'}).join('');
/* tabs */
var tabs=document.querySelectorAll('.tabs button');
function show(v){tabs.forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-v')===v)});['chat','kb','board','stats','setup'].forEach(function(x){$('v-'+x).hidden=x!==v});
 if(v==='board'||v==='stats')loadLog();if(v==='kb'||v==='setup')loadState()}
tabs.forEach(function(b){b.onclick=function(){show(b.getAttribute('data-v'))}});
/* markdown */
function inline(s,c){s=esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 if(c){s=s.replace(/\[web:\s*([^\]]{1,80})\]/gi,function(m,w){return '<span class="wchip">web: '+w+'</span>'});
  s=s.replace(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g,function(m,g){return g.split(',').map(function(n){n=n.trim();return '<button type="button" class="cite" data-n="'+n+'" title="Open passage '+n+'">'+n+'</button>'}).join('')})}return s}
function md(t,c){var L=String(t||'').split('\n'),h='',i=0,it,l;function cells(x){return x.trim().replace(/^\||\|$/g,'').split('|').map(function(y){return y.trim()})}
 while(i<L.length){l=L[i];
  if(/^\s*\|.*\|\s*$/.test(l)){var r=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))r.push(L[i++]);h+='<div class="scroll"><table>'+r.filter(function(x){return!/^\s*\|[\s:\-|]+\|\s*$/.test(x)}).map(function(x,j){return '<tr>'+cells(x).map(function(y){return j?'<td>'+inline(y,c)+'</td>':'<th>'+inline(y,c)+'</th>'}).join('')+'</tr>'}).join('')+'</table></div>';continue}
  if(/^\s*[-*•]\s+/.test(l)){it='';while(i<L.length&&/^\s*[-*•]\s+/.test(L[i]))it+='<li>'+inline(L[i++].replace(/^\s*[-*•]\s+/,''),c)+'</li>';h+='<ul>'+it+'</ul>';continue}
  if(/^\s*\d+[.)]\s+/.test(l)){it='';while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i]))it+='<li>'+inline(L[i++].replace(/^\s*\d+[.)]\s+/,''),c)+'</li>';h+='<ol>'+it+'</ol>';continue}
  var hm=l.match(/^#{1,6}\s+(.*)/);if(hm){h+='<p><strong>'+inline(hm[1],c)+'</strong></p>';i++;continue}
  if(!l.trim()){i++;continue}var p=[];while(i<L.length&&L[i].trim()&&!/^\s*(\||[-*•]\s|\d+[.)]\s|#{1,6}\s)/.test(L[i]))p.push(L[i++]);if(!p.length)p.push(L[i++]);h+='<p>'+p.map(function(x){return inline(x,c)}).join('<br>')+'</p>'}return h}
/* chat */
function row(me,html){var d=document.createElement('div');d.className='row'+(me?' me':'');d.innerHTML=(me?'':'<svg class="ava"><use href="#bot"/></svg>')+'<div class="bub">'+html+'</div>';$('log').appendChild(d);d.scrollIntoView({block:'end'});return d}
function flow(ids){['n-ask','n-faq','n-docs','n-web','n-cite','n-wrap','n-welcome'].forEach(function(x){$(x).classList.toggle('on',ids.indexOf(x)>=0)})}
function welcome(){$('log').querySelectorAll('.row').forEach(function(x){x.remove()});$('hero').hidden=false;row(false,md(CFG.welcome||''));flow(['n-welcome'])}
var LABEL={documents:['b-doc','📄 Answered from your knowledge documents'],web:['b-web','🌐 Not in the documents · answered from websites'],faq:['b-faq','⭐ Saved answer from the Q&A board'],none:['b-none','✖ Not found']};
function drawAnswer(el,r){var b=el.querySelector('.bub'),lab=LABEL[r.source]||LABEL.none,h='<span class="badge '+lab[0]+'">'+lab[1]+'</span>'+md(r.answer,true);
 var nums={};(r.answer.match(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g)||[]).forEach(function(m){m.replace(/\d+/g,function(n){nums[n]=1})});
 var used=(r.docs||[]).filter(function(d){return nums[d.n]});if(!used.length&&r.source==='documents')used=(r.docs||[]).slice(0,1);
 var srcs='';if(used.length)srcs+='<b>Documents referred</b><ol>'+used.map(function(d){return '<li value="'+d.n+'"><button type="button" class="link" data-n="'+d.n+'">'+esc(d.title)+(d.head&&d.head!==d.title?' — '+esc(d.head):'')+'</button> <span class="hint">('+esc(d.type)+')</span></li>'}).join('')+'</ol>';
 if(r.sites&&r.sites.length)srcs+='<b>Websites referred</b><ol>'+r.sites.map(function(s){var host='';try{host=new URL(s.url).hostname}catch(e){}return '<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.title||s.url)+'</a> <span class="hint">('+esc(host)+')</span></li>'}).join('')+'</ol>';
 h+='<div class="src">'+(srcs||'<span class="hint">No document or website was used.</span>')+'<div class="hint">'+[r.how,r.note,(r.ms/1000).toFixed(1)+' s'].filter(Boolean).map(esc).join(' · ')+'</div></div>';
 h+='<div class="acts"><button type="button" data-rate="1">👍 Helpful</button><button type="button" data-rate="-1">👎 Not helpful</button>'+(KEY?'<button type="button" data-faq>⭐ Save as standard answer</button>':'')+'<button type="button" data-copy>Copy</button></div>';
 b.innerHTML=h;el._r=r}
function ask(q){q=(q||$('q').value).trim();if(!q||busy)return;busy=true;$('send').disabled=true;$('q').value='';$('hero').hidden=true;
 row(true,esc(q));var el=row(false,'<span class="thinking"><i></i><i></i><i></i></span> <span class="hint">Checking saved answers and documents…</span>');flow(['n-ask','n-faq','n-docs']);
 var t=setTimeout(function(){var h=el.querySelector('.hint');if(h)h.textContent='Not found in the documents yet, searching websites…';flow(['n-ask','n-web'])},2500);
 api('/api/ask',{q:q,history:msgs}).then(function(r){clearTimeout(t);if(r.error){el.querySelector('.bub').textContent=r.error;flow([]);return}
  msgs.push({role:'user',content:q},{role:'assistant',content:r.answer});drawAnswer(el,r);el._q=q;
  flow(r.source==='documents'?['n-docs','n-cite']:r.source==='web'?['n-docs','n-web','n-cite']:r.source==='faq'?['n-faq','n-cite']:['n-docs','n-web'])})
 .catch(function(){clearTimeout(t);el.querySelector('.bub').innerHTML='SDBRIM could not be reached. Check your internet connection and try again.'})
 .then(function(){busy=false;$('send').disabled=false;$('q').focus()})}
$('form').onsubmit=function(e){e.preventDefault();ask()};
$('q').onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask()}};
$('clear').onclick=function(){if(msgs.length)row(false,md(CFG.wrapup||'')),flow(['n-wrap']);msgs=[];setTimeout(welcome,msgs.length?0:900)};
$('log').onclick=function(e){var s=e.target.closest('[data-i]');if(s){ask(SUGG[+s.getAttribute('data-i')]);return}
 var rw=e.target.closest('.row');if(!rw||!rw._r)return;var r=rw._r;
 var c=e.target.closest('[data-n]');if(c){var d=(r.docs||[]).filter(function(x){return String(x.n)===c.getAttribute('data-n')})[0];if(d)openDoc(d.doc,d.text);return}
 var rt=e.target.closest('[data-rate]');if(rt){api('/api/rate',{id:r.log_id,rating:+rt.getAttribute('data-rate')});toast('Thanks for the rating.');return}
 if(e.target.closest('[data-faq]')){if(!KEY){toast('Only an admin can save standard answers.');return}$('fq').value=rw._q||'';$('fa').value=r.answer.replace(/\s*\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g,'').replace(/\s*\[web:[^\]]*\]/g,'');$('fid').value='';show('board');toast('Check the answer, then Save answer.');return}
 if(e.target.closest('[data-copy]')){navigator.clipboard&&navigator.clipboard.writeText(r.answer).then(function(){toast('Copied.')},function(){toast('Copy is blocked in this browser.')})}};
/* viewer */
function openDoc(id,hl){if(!KEY){$('vt').textContent='Passage';$('vm').textContent='Sign in as admin to open the full document.';$('vbody').innerHTML=md(hl||'',false);$('viewer').showModal();return}api('/api/admin/doc?id='+encodeURIComponent(id)).then(function(d){if(!d||!d.id)return;$('vt').textContent=d.name||d.title;
 $('vm').textContent=d.type+' · added '+d.added+(d.caption?' · description: '+d.caption:''); $('vbody').innerHTML=md(d.text||'(no text extracted)',false);$('viewer').showModal();
 if(hl){var key=hl.replace(/[#*|`]/g,' ').replace(/^\s*[-\d.]+\s/,'').replace(/\s+/g,' ').trim().slice(0,30);var els=$('vbody').querySelectorAll('p,li,td,th');for(var i=0;i<els.length;i++)if(els[i].textContent.replace(/\s+/g,' ').indexOf(key)>=0){els[i].scrollIntoView({block:'center'});els[i].style.background='#fff3b0';break}}})}
$('vx').onclick=function(){$('viewer').close()};
/* knowledge */
var COLORS={'.docx':'#2b579a','.xlsx':'#217346','.xlsm':'#217346','.pptx':'#d24726','.pdf':'#c62828'};
function ft(ext){var img=/png|jpe?g|gif|webp|bmp/.test(ext);return '<div class="ft" style="background:'+(COLORS[ext]||(img?'#8a3ffc':'#5d6b76'))+'">'+(img?'IMG':esc(ext.replace('.','').toUpperCase().slice(0,4)))+'</div>'}
function kb(){var f=$('kbfind').value.toLowerCase(),docs=ST.docs.filter(function(d){return!f||(d.name+' '+d.type).toLowerCase().indexOf(f)>=0});
 $('kbcount').textContent=ST.docs.length+' document'+(ST.docs.length===1?'':'s')+' · '+ST.passages+' passages';
 $('dlist').innerHTML=docs.slice().reverse().map(function(d){return '<div class="ditem">'+ft(d.ext)+'<div><b>'+esc(d.name)+'</b><small>'+esc(d.type)+' · '+(d.size<1024?d.size+' bytes':Math.round(d.size/1024).toLocaleString()+' KB')+' · '+d.chars.toLocaleString()+' characters read · '+esc(d.added.replace('T',' '))+'</small>'+(d.chars?'':'<small style="color:#b42318">No text read yet. '+(/png|jpe?g|gif|webp|bmp/.test(d.ext)?'Add a description and click Read again.':'')+'</small>')+'</div><div class="btns"><button type="button" data-open="'+d.id+'">View</button>'+(/png|jpe?g|gif|webp|bmp/.test(d.ext)?'<button type="button" data-re="'+d.id+'">Save description</button>':'')+'<button type="button" data-del="'+d.id+'">Remove</button></div></div>'}).join('')||'<p class="hint">No documents yet. Upload your first knowledge document on the left.</p>'}
$('kbfind').oninput=kb;
$('dlist').onclick=function(e){var o=e.target.closest('[data-open]');if(o){openDoc(o.getAttribute('data-open'));return}
 var r=e.target.closest('[data-re]');if(r){(function(){var c=$('caption').value.trim();if(!c){toast('Type the description in the Description box first, then click Save description.');return Promise.resolve({message:''})}return api('/api/admin/caption',{id:r.getAttribute('data-re'),caption:c})})().then(function(x){toast(x.message||x.error);loadState()});return}
 var d=e.target.closest('[data-del]');if(d){if(d.getAttribute('data-sure')!=='1'){d.setAttribute('data-sure','1');d.textContent='Click again to remove';return}api('/api/admin/delete',{id:d.getAttribute('data-del')}).then(loadState)}};
function upload(files){if(!files.length)return;var fd=new FormData();for(var i=0;i<files.length;i++)fd.append('file',files[i],files[i].name);fd.append('caption',$('caption').value.trim());
 $('upmsg').textContent='Reading '+files.length+' file'+(files.length===1?'':'s')+'… images and large files can take a minute.';
 fetch('/api/admin/upload',{method:'POST',headers:hdr(),body:fd}).then(function(r){return r.json()}).then(function(r){$('upmsg').innerHTML=(r.results||[]).map(function(x){return '<span style="color:'+(x.ok?'#128c4a':'#b42318')+'">'+esc(x.message||x.error)+'</span>'}).join('<br>')||esc(r.error||'Upload failed');$('caption').value='';$('files').value='';loadState()})
 .catch(function(){$('upmsg').textContent='Upload failed. Is SDBRIM still running?'})}
$('files').onchange=function(){upload(this.files)};
var dz=$('drop');['dragenter','dragover'].forEach(function(t){dz.addEventListener(t,function(e){e.preventDefault();dz.classList.add('over')})});
['dragleave','drop'].forEach(function(t){dz.addEventListener(t,function(e){e.preventDefault();dz.classList.remove('over')})});dz.addEventListener('drop',function(e){upload(e.dataTransfer.files)});
/* board + analytics */
var LOG=[],FAQ=[];var SRC={documents:'Documents',web:'Websites',faq:'Saved answer',none:'Not found'};var SCOL={documents:'#2f6fec',web:'#f0a92e',faq:'#8a3ffc',none:'#e5484d'};
function loadLog(){api('/api/admin/log').then(function(r){LOG=r.log||[];FAQ=r.faq||[];board();stats()})}
function board(){var f=$('bfilter').value,s=$('bfind').value.toLowerCase();
 $('btable').innerHTML=LOG.slice().reverse().filter(function(e){return(!f||e.source===f)&&(!s||e.q.toLowerCase().indexOf(s)>=0)}).slice(0,300).map(function(e){
  return '<tr><td>'+esc(e.at.replace('T',' ').slice(0,16))+'</td><td><b>'+esc(e.q)+'</b><div class="hint">'+esc(e.answer.replace(/\[[^\]]*\]/g,'').slice(0,160))+'…</div></td><td><span class="badge '+(LABEL[e.source]||LABEL.none)[0]+'">'+SRC[e.source]+'</span><div class="hint">'+esc((e.docs||[]).join(', ')||(e.sites||[]).map(function(u){try{return new URL(u).hostname}catch(x){return u}}).join(', '))+'</div></td><td>'+(e.rating>0?'👍':e.rating<0?'👎':'')+'</td><td><button type="button" data-ask="'+esc(e.q)+'" style="min-height:28px;font-size:12px">Ask again</button></td></tr>'}).join('')||'<tr><td colspan="5" class="hint">No questions yet.</td></tr>';
 $('flist').innerHTML=FAQ.map(function(f){return '<div style="border-top:1px solid var(--line);padding:8px 0"><b>'+esc(f.q)+'</b><div class="hint">'+esc(f.a.slice(0,140))+'</div><button type="button" class="link" data-fe="'+f.id+'">Edit</button> · <button type="button" class="link" data-fd="'+f.id+'">Delete</button></div>'}).join('')||'<p class="hint">No saved answers yet. Use ⭐ under any chat answer.</p>'}
$('bfilter').onchange=board;$('bfind').oninput=board;
$('btable').onclick=function(e){var a=e.target.closest('[data-ask]');if(a){show('chat');ask(a.getAttribute('data-ask'))}};
$('bclear').onclick=function(){if(this.getAttribute('data-sure')!=='1'){this.setAttribute('data-sure','1');this.textContent='Click again to clear';return}this.removeAttribute('data-sure');this.textContent='Clear history';api('/api/admin/clear-log',{}).then(loadLog)};
$('fsave').onclick=function(){var q=$('fq').value.trim(),a=$('fa').value.trim();if(!q||!a){toast('Enter a question and an answer.');return}api('/api/admin/faq',{id:$('fid').value||undefined,q:q,a:a}).then(function(){$('fq').value=$('fa').value=$('fid').value='';toast('Saved answer stored.');loadLog()})};
$('fnew').onclick=function(){$('fq').value=$('fa').value=$('fid').value=''};
$('flist').onclick=function(e){var ed=e.target.closest('[data-fe]'),dl=e.target.closest('[data-fd]');if(ed){var f=FAQ.filter(function(x){return x.id===ed.getAttribute('data-fe')})[0];$('fq').value=f.q;$('fa').value=f.a;$('fid').value=f.id}
 if(dl)api('/api/admin/faq',{delete:dl.getAttribute('data-fd')}).then(loadLog)};
function stats(){var n=LOG.length,c={documents:0,web:0,faq:0,none:0};LOG.forEach(function(e){c[e.source]=(c[e.source]||0)+1});
 var pct=function(x){return n?Math.round(100*x/n)+'%':'–'};
 $('kpis').innerHTML=[['Questions asked',n],['From documents',pct(c.documents+c.faq)],['From websites',pct(c.web)],['Not found',pct(c.none)]].map(function(k){return '<div class="kpi"><b>'+k[1]+'</b><span>'+k[0]+'</span></div>'}).join('');
 var keys=['documents','faq','web','none'],tot=n||1,a0=-Math.PI/2,svg='';keys.forEach(function(k){var v=c[k]||0;if(!v)return;var a1=a0+2*Math.PI*v/tot;var lg=a1-a0>Math.PI?1:0;
  if(v===n){svg+='<circle cx="110" cy="110" r="90" fill="'+SCOL[k]+'"/>'}else{svg+='<path d="M110 110L'+(110+90*Math.cos(a0))+' '+(110+90*Math.sin(a0))+'A90 90 0 '+lg+' 1 '+(110+90*Math.cos(a1))+' '+(110+90*Math.sin(a1))+'Z" fill="'+SCOL[k]+'"/>'}a0=a1});
 $('pie').innerHTML=n?svg+'<circle cx="110" cy="110" r="48" fill="#fff"/><text x="110" y="116" text-anchor="middle" font-size="20" font-weight="700">'+n+'</text>':'<text x="110" y="115" text-anchor="middle" fill="#5d6b76" font-size="13">No questions yet</text>';
 $('pieLeg').innerHTML=keys.map(function(k){return '<li><i style="background:'+SCOL[k]+'"></i>'+SRC[k]+': '+(c[k]||0)+' ('+pct(c[k]||0)+')</li>'}).join('');
 var b=[['0-3',0],['4-7',0],['8-11',0],['12-15',0],['16-19',0],['20-23',0]];LOG.forEach(function(e){var h=+e.at.slice(11,13);b[Math.min(5,Math.floor(h/4))][1]++});
 var mx=Math.max(1,Math.max.apply(null,b.map(function(x){return x[1]}))),g='';for(var i=0;i<=4;i++){var y=220-i*45;g+='<line x1="40" x2="510" y1="'+y+'" y2="'+y+'" stroke="#e3e9ee"/><text x="34" y="'+(y+4)+'" text-anchor="end" font-size="11" fill="#5d6b76">'+Math.round(mx*i/4)+'</text>'}
 b.forEach(function(x,i){var h=180*x[1]/mx,X=55+i*76;g+='<rect x="'+X+'" y="'+(220-h)+'" width="48" height="'+h+'" fill="#25b864" rx="3"><title>'+x[1]+' chats</title></rect><text x="'+(X+24)+'" y="240" text-anchor="middle" font-size="12" fill="#5d6b76">'+x[0]+'</text>'+(x[1]?'<text x="'+(X+24)+'" y="'+(214-h)+'" text-anchor="middle" font-size="11" font-weight="700">'+x[1]+'</text>':'')});
 g+='<text x="275" y="258" text-anchor="middle" font-size="11" fill="#5d6b76">Time (24 hours)</text>';$('bars').innerHTML=g;
 var dc={};LOG.forEach(function(e){(e.docs||[]).forEach(function(d){dc[d]=(dc[d]||0)+1})});var top=Object.keys(dc).sort(function(x,y){return dc[y]-dc[x]}).slice(0,8),m2=top.length?dc[top[0]]:1;
 $('topdocs').innerHTML=top.map(function(d){return '<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>'+esc(d)+'</span><b>'+dc[d]+'</b></div><div style="height:8px;background:#eef3f6;border-radius:4px"><div style="height:8px;border-radius:4px;background:#2f6fec;width:'+(100*dc[d]/m2)+'%"></div></div></div>'}).join('')||'<p class="hint">No documents cited yet.</p>';
 var gaps=LOG.filter(function(e){return e.source==='web'||e.source==='none'}).slice(-10).reverse();
 $('gaps').innerHTML=gaps.map(function(e){return '<div style="border-top:1px solid var(--line);padding:6px 0;font-size:13px"><b>'+esc(e.q)+'</b> <span class="badge '+LABEL[e.source][0]+'" style="margin:0">'+SRC[e.source]+'</span></div>'}).join('')||'<p class="hint">None so far.</p>'}
/* settings */
var FIELDS=['name','priority','description','audience','match','web_provider','preferred_sites','welcome','wrapup','memory_turns','public_limit'];
function engines(){var cur=ST.settings.engine;$('engines').innerHTML=Object.keys(ST.engines).map(function(k){var e=ST.engines[k];return '<label class="'+(k===cur?'sel':'')+'"><input type="radio" name="eng" value="'+k+'" '+(k===cur?'checked':'')+'><span><b>'+e.label+(k==='pro'?' (recommended)':'')+'</b><small>'+esc(e.note)+(e.model?' · '+esc(e.model):'')+'</small></span></label>'}).join('');
 $('engines').querySelectorAll('input').forEach(function(r){r.onchange=function(){$('engines').querySelectorAll('label').forEach(function(l){l.classList.toggle('sel',l.contains(r)&&r.checked)})}})}
function fill(){var s=ST.settings;FIELDS.forEach(function(f){var el=$('s-'+f);if(el)el.value=s[f]});$('s-rag').checked=!!s.rag;$('s-web_fallback').checked=!!s.web_fallback;engines();
 $('keyState').textContent=ST.has_key?'Set as the Cloudflare secret ANTHROPIC_API_KEY. Smart to Max are available.':'Not set. Add ANTHROPIC_API_KEY as a secret in the Cloudflare dashboard to use Smart to Max, image reading and Claude web search. Lite and free web search work without it.';
 $('ocrState').textContent=ST.has_key?'Claude reads text in images':'description only (needs ANTHROPIC_API_KEY)';
 $('imgHint').textContent='Images: '+$('ocrState').textContent+'.';
 $('docState').textContent=ST.docs.length+' documents, '+ST.passages+' passages in the knowledge base.';
 $('bname').textContent=s.name||'SDBRIM';document.title=s.name||'SDBRIM';$('welcomeTxt').textContent=s.welcome;$('wrapTxt').textContent=s.wrapup;
 $('engpill').textContent='Engine: '+(ST.engines[s.engine]||{label:'Lite'}).label+(ST.engines[s.engine]&&ST.engines[s.engine].model&&!ST.has_key?' (needs key, using Lite)':'');CFG.welcome=s.welcome;CFG.wrapup=s.wrapup}
function loadState(){if(!KEY)return Promise.resolve();return api('/api/admin/state').then(function(r){if(r.error){toast(r.error);return}ST=r;fill();kb()})}
var CFG={welcome:'',wrapup:''};
function loadConfig(){return api('/api/config').then(function(c){CFG=c;$('bname').textContent=c.name;document.title=c.name;$('welcomeTxt').textContent=c.welcome;$('wrapTxt').textContent=c.wrapup;$('engpill').textContent='Engine: '+c.engine+(c.ai?'':c.engine!=='Lite'?' (using Lite)':'')})}
function setAdmin(on){document.querySelectorAll('.adm').forEach(function(b){b.hidden=!on});$('adminBtn').textContent=on?'Sign out':'Admin sign-in';if(!on)show('chat')}
function signOut(){KEY='';try{sessionStorage.removeItem('sdbrim-admin')}catch(e){}setAdmin(false)}
$('adminBtn').onclick=function(){if(KEY){signOut();toast('Signed out.');return}$('lmsg').textContent='';$('lpass').value='';$('login').showModal()};
$('lx').onclick=function(){$('login').close()};
$('loginf').onsubmit=function(e){e.preventDefault();var k=$('lpass').value;fetch('/api/admin/check',{headers:{'x-admin-key':k}}).then(function(r){return r.json().then(function(j){
 if(r.ok){KEY=k;try{sessionStorage.setItem('sdbrim-admin',k)}catch(x){}$('login').close();setAdmin(true);loadState();toast('Signed in as admin.')}else $('lmsg').textContent=j.error||'Sign-in failed.'})}).catch(function(){$('lmsg').textContent='The server could not be reached.'})};
$('padd').onclick=function(){var t=$('ptext').value.trim();if(!t){toast('Paste some text first.');return}api('/api/admin/text',{title:$('ptitle').value.trim()||'Pasted text',text:t}).then(function(r){toast(r.message||r.error);$('ptext').value='';$('ptitle').value='';loadState()})};
$('save').onclick=function(){var b={};FIELDS.forEach(function(f){b[f]=$('s-'+f).value});b.memory_turns=+b.memory_turns;b.rag=$('s-rag').checked;b.web_fallback=$('s-web_fallback').checked;
 var e=document.querySelector('input[name=eng]:checked');if(e)b.engine=e.value;b.public_limit=+b.public_limit;
 api('/api/admin/settings',b).then(function(){$('saveMsg').textContent='Saved.';toast('Settings saved.');loadState()})};
$('test').onclick=function(){$('testOut').textContent='Testing…';api('/api/admin/test',{}).then(function(r){$('testOut').innerHTML=Object.keys(r).map(function(k){return '• '+esc(r[k])}).join('<br>')})};
loadConfig().then(function(){welcome();if(KEY){setAdmin(true);loadState()}});
})();

/* Profile add-ons extracted from the Telegram shell to keep the main bundle smaller. */
window.ABTGProfileFactory = function(api) {
  'use strict';
  var $=api.$, E=api.E, U=api.U, av=api.av, cu=api.cu, route=api.route;
  var push=api.push, persist=api.persist, toastx=api.toast, ago=api.ago;
/* ---------- profile sections (mood, blurbs, interests, friend space, links, relationship) ---------- */
var RELS=['In a relationship','Close bond','Best friend','Crush','Family'];
/* ---------- profile widgets: record player ---------- */
function ytId(v){v=String(v||'').trim();var m=v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);if(m)return m[1];return /^[\w-]{11}$/.test(v)?v:''}
var PLAYER_STYLES=[
 {id:'record',name:'Vinyl record',hint:'Classic rotating record'},
 {id:'crystal',name:'Luminous crystal',hint:'Faceted light core'},
 {id:'holo',name:'Holographic sphere',hint:'Orbiting sound rings'},
 {id:'moon',name:'Mini moon',hint:'Animated lunar phase'},
 {id:'capsule',name:'Glass capsule',hint:'Moving light waves'},
 {id:'globe',name:'Snow globe',hint:'Winter scene and flakes'},
 {id:'tape',name:'Magnetic tape',hint:'Twin reel motion'},
 {id:'medallion',name:'Apple Book medallion',hint:'Pulse with the rhythm'},
 {id:'cube',name:'Floating music cube',hint:'Reactive prism faces'}
];
function playerVisual(style){
 if(style==='crystal')return '<div class="d-player-visual d-player-crystal"><span class="player-gem"></span><i class="player-play">▶</i></div>';
 if(style==='holo')return '<div class="d-player-visual d-player-holo"><span class="holo-ring r1"></span><span class="holo-ring r2"></span><span class="holo-orb"></span><i class="player-play">▶</i></div>';
 if(style==='moon')return '<div class="d-player-visual d-player-moon"><span class="moon-disc"></span><span class="moon-glow"></span><i class="player-play">▶</i></div>';
 if(style==='capsule')return '<div class="d-player-visual d-player-capsule"><span class="capsule-core"></span><span class="wave-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><i class="player-play">▶</i></div>';
 if(style==='globe')return '<div class="d-player-visual d-player-globe"><span class="globe-scene">✦<b>☃</b>✦</span><span class="globe-base"></span><i class="player-play">▶</i></div>';
 if(style==='tape')return '<div class="d-player-visual d-player-tape"><span class="tape-reel left"></span><span class="tape-reel right"></span><span class="tape-window"></span><i class="player-play">▶</i></div>';
 if(style==='medallion')return '<div class="d-player-visual d-player-medallion"><span class="medallion-mark">✦</span><span class="medallion-ring"></span><i class="player-play">▶</i></div>';
 if(style==='cube')return '<div class="d-player-visual d-player-cube"><span class="cube-shape"><i></i><i></i><i></i></span><i class="player-play">▶</i></div>';
 return '<div class="d-player-visual d-player-record"><span class="record-grooves"></span><i class="player-play">▶</i></div>';
}
function audioReactive(audio,visual){
 var ctx=null,analyser=null,source=null,raf=0,data=null;
 function frame(){if(!analyser)return;analyser.getByteFrequencyData(data);var sum=0,bass=0,treble=0;for(var i=0;i<data.length;i++){sum+=data[i];if(i<data.length*.2)bass+=data[i];if(i>data.length*.62)treble+=data[i]}var level=sum/(data.length*255),b=bass/(Math.max(1,data.length*.2)*255),hi=treble/(Math.max(1,data.length*.38)*255);visual.style.setProperty('--audio-level',level.toFixed(3));visual.style.setProperty('--audio-bass',b.toFixed(3));visual.style.setProperty('--audio-treble',hi.toFixed(3));if(!audio.paused)raf=requestAnimationFrame(frame)}
 audio.addEventListener('play',function(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(!source){analyser=ctx.createAnalyser();analyser.fftSize=128;source=ctx.createMediaElementSource(audio);source.connect(analyser);analyser.connect(ctx.destination);data=new Uint8Array(analyser.frequencyBinCount)}if(ctx.state==='suspended')ctx.resume();cancelAnimationFrame(raf);frame()}catch(e){visual.classList.add('audio-fallback')}});
 audio.addEventListener('pause',function(){cancelAnimationFrame(raf);visual.classList.remove('spin')});audio.addEventListener('ended',function(){cancelAnimationFrame(raf);visual.classList.remove('spin')});
}
function youtubeReactive(visual){
 var raf=0,playing=false,started=0,phase=0;
 function frame(now){if(!playing)return;var t=(now-started)/1000;phase=t;var beat=(Math.sin(t*7.2)+Math.sin(t*3.61)*.45+1.45)/2.9;var bass=(Math.sin(t*2.4)+1)/2;var hi=(Math.sin(t*11.3+1.2)+1)/2;visual.style.setProperty('--audio-level',Math.min(1,beat).toFixed(3));visual.style.setProperty('--audio-bass',bass.toFixed(3));visual.style.setProperty('--audio-treble',hi.toFixed(3));raf=requestAnimationFrame(frame)}
 return {start:function(){if(playing)return;playing=true;started=performance.now()-phase*1000;visual.classList.add('spin');cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)},stop:function(){playing=false;cancelAnimationFrame(raf);visual.classList.remove('spin');visual.style.setProperty('--audio-level','0')}};
}
function recordCard(id,mk,style,audioUrl){style=PLAYER_STYLES.some(function(x){return x.id===style})?style:'record';var isAudio=!!audioUrl;var media=isAudio?'<audio class="profile-audio" controls preload="metadata"'+(audioUrl!=='pending'?' src="'+E(audioUrl)+'"':'')+'></audio>':'<iframe class="profile-player" title="Music player" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; picture-in-picture" src="https://www.youtube-nocookie.com/embed/'+id+'?enablejsapi=1&playsinline=1&controls=0&modestbranding=1&rel=0&loop=1&playsinline=1&playlist='+id+'"></iframe>';
 var c=mk('d-record-player '+style,'<div class="d-record-title">✦ NOW PLAYING ✦</div><div class="d-record-stage">'+media+playerVisual(style)+'</div><div class="d-record-hint">✦ TAP TO PLAY / PAUSE ✦</div>');
 var rec=c.querySelector('.d-player-visual'),audio=c.querySelector('.profile-audio'),playing=false,youtubeFx=audio?null:youtubeReactive(rec);
 if(audio)audioReactive(audio,rec);
 rec.onclick=function(){if(audio){if(audio.paused)audio.play().catch(function(){});else audio.pause();return}var f=c.querySelector('iframe');playing=!playing;try{f.contentWindow.postMessage(JSON.stringify({event:'command',func:playing?'playVideo':'pauseVideo',args:[]}),'https://www.youtube-nocookie.com')}catch(e){}if(playing)youtubeFx.start();else youtubeFx.stop();c.classList.toggle('is-playing',playing)};return c}

function safeProfileGifUrl(value){
 var raw=String(value||'').trim();if(!raw||raw.length>2048)return '';
 try{
  var u=new URL(raw);
  if(u.protocol!=='https:'||!u.hostname||u.username||u.password||!/^https:/i.test(raw)||!(/\.gif$/i.test(u.pathname)))return '';
  var h=u.hostname.toLowerCase().replace(/^\[|\]$/g,'');
  if(h==='localhost'||h.endsWith('.localhost')||h.endsWith('.local')||h.endsWith('.internal')||h==='0.0.0.0'||h==='::1'||h==='::')return '';
  if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)){
   var a=h.split('.').map(Number);
   if(a.some(function(n){return n<0||n>255})||a[0]===10||a[0]===127||a[0]===0||a[0]===169&&a[1]===254||a[0]===192&&a[1]===168||a[0]===172&&a[1]>=16&&a[1]<=31)return '';
  }
  if(/^f[cd][0-9a-f:]*$/i.test(h)||/^fe[89ab][0-9a-f:]*$/i.test(h))return '';
  return u.href;
 }catch(e){return ''}
}

function sectionsPanel(){push('Profile sections',function(b,r){var u=cu();u.blurbs=u.blurbs||{};u.ints=u.ints||{};u.plinks=u.plinks||[];u.rel=u.rel||{};u.songStyle=u.songStyle||'record';
 var fld=function(id,ph,v,ml,ta){return '<div class="tgfield">'+(ta?'<textarea id="'+id+'" rows="2" maxlength="'+ml+'" placeholder="'+ph+'">'+E(v||'')+'</textarea>':'<input id="'+id+'" maxlength="'+ml+'" placeholder="'+ph+'" value="'+E(v||'')+'">')+'</div>'};
 var fr=(u.friends||[]).map(U).filter(Boolean);
 b.innerHTML='<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:6px">Mood</div>'+fld('sx-mood','How are you feeling? e.g. 😌 chill',u.mood,60)
 +'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Blurbs</div>'+fld('sx-about','About me',u.blurbs.about,500,1)+fld('sx-meet','Who I’d like to meet',u.blurbs.meet,300,1)
 +'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Interests</div>'+[['general','General'],['music','Music'],['movies','Movies'],['tv','Television'],['books','Books'],['heroes','Heroes']].map(function(x){return fld('sx-i-'+x[0],x[1],u.ints[x[0]],200)}).join('')
 +'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Links (https only)</div>'+[0,1,2].map(function(i){var l=u.plinks[i]||{};return '<div style="display:flex;gap:8px"><div class="tgfield" style="flex:1"><input id="sx-lt'+i+'" maxlength="30" placeholder="Title" value="'+E(l.t||'')+'"></div><div class="tgfield" style="flex:2"><input id="sx-lu'+i+'" maxlength="200" placeholder="https://" value="'+E(l.u||'')+'"></div></div>'}).join('')
 +'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Profile media</div>'+fld('sx-song','YouTube link or music video ID',u.song?'https://youtu.be/'+u.song:'',120)+'<div class="tgfield ab-audio-upload"><label for="sx-audio">Or upload your own audio</label><input id="sx-audio" type="file" accept="audio/*"><small id="sx-audio-status">Up to 25 MB · MP3, M4A, WAV, OGG or WebM</small></div>'+'<div class="ab-player-picker"><div class="tgcap">Music visualizer</div><div class="ab-player-choice-grid">'+PLAYER_STYLES.map(function(x){return '<button type="button" class="ab-player-choice" data-player-style="'+x.id+'"><span class="ab-player-choice-icon '+x.id+'">'+(x.id==='record'?'◉':x.id==='crystal'?'◇':x.id==='holo'?'◎':x.id==='moon'?'◐':x.id==='capsule'?'≋':x.id==='globe'?'❄':x.id==='tape'?'◌':x.id==='medallion'?'✦':'⬡')+'</span><b>'+x.name+'</b><small>'+x.hint+'</small></button>'}).join('')+'</div></div><div class="tgfield"><label for="sx-gif-url">Direct HTTPS GIF URL (.gif)</label><input id="sx-gif-url" maxlength="2048" inputmode="url" autocomplete="url" placeholder="https://…/animation.gif" value="'+E(u.profileGifUrl||'')+'"></div><div class="tgfield"><label for="sx-gif-style">Display style</label><select id="sx-gif-style" style="width:100%;background:none;border:0;color:var(--tgt);font:inherit;font-size:16px;padding:15px 0;outline:0"><option value="card">Card</option><option value="banner">Wide banner</option><option value="sticker">Sticker</option><option value="inline">Compact animation</option></select></div><div class="ab-profile-gif-preview-wrap"><div class="tgcap">Live preview</div><div id="sx-gif-preview" class="ab-profile-gif-preview"></div></div>'
 +'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Small profile details</div>'+fld('sx-status','Currently… e.g. building something',u.status,120)+fld('sx-quote','Favorite quote',u.quote,240,1)+'<div class="tgcap" style="text-transform:uppercase;letter-spacing:.06em;margin-top:18px">Relationship</div><div style="display:flex;gap:8px"><div class="tgfield" style="flex:1"><select id="sx-rt" style="width:100%;background:none;border:0;color:var(--tgt);font:inherit;font-size:16px;padding:15px 0;outline:0"><option value="">None</option>'+RELS.map(function(x){return '<option'+(u.rel.type===x?' selected':'')+'>'+x+'</option>'}).join('')+'</select></div><div class="tgfield" style="flex:1"><select id="sx-rf" style="width:100%;background:none;border:0;color:var(--tgt);font:inherit;font-size:16px;padding:15px 0;outline:0"><option value="">Pick a friend</option>'+fr.map(function(f){return '<option value="'+f.id+'"'+(u.rel.id===f.id?' selected':'')+'>'+E(f.name)+'</option>'}).join('')+'</select></div></div><div class="tgfoot">Everything saves automatically and appears on your profile.</div>';
 var q=function(i){return $('#'+i,b)};
 q('sx-mood').onchange=function(){u.mood=this.value.trim();persist()};
 q('sx-about').onchange=function(){u.blurbs.about=this.value.trim();persist()};q('sx-meet').onchange=function(){u.blurbs.meet=this.value.trim();persist()};
 ['general','music','movies','tv','books','heroes'].forEach(function(k){q('sx-i-'+k).onchange=function(){u.ints[k]=this.value.trim();persist()}});
 function links(){u.plinks=[0,1,2].map(function(i){var t=q('sx-lt'+i).value.trim(),l=q('sx-lu'+i).value.trim();return /^https:\/\//i.test(l)?{t:t.slice(0,30),u:l.slice(0,200)}:null}).filter(Boolean);persist()}
 [0,1,2].forEach(function(i){q('sx-lt'+i).onchange=links;q('sx-lu'+i).onchange=function(){if(this.value&&!/^https:\/\//i.test(this.value.trim())){toastx('Links must start with https://');this.value=''}links()}});
 q('sx-song').onchange=function(){var v=this.value.trim();if(!v){u.song='';persist();return}var id=ytId(v);if(!id){toastx('Paste a YouTube link or an 11-character video ID.');this.value=u.song?'https://youtu.be/'+u.song:'';return}u.song=id;this.value='https://youtu.be/'+id;persist();toastx('Song saved')};
 q('sx-audio').onchange=async function(){var file=this.files&&this.files[0],status=q('sx-audio-status');if(!file)return;if(!/^audio\//i.test(file.type)||file.size>25*1024*1024){toastx('Choose an audio file up to 25 MB.');this.value='';return}if(typeof window.appleBookUploadProfileAudio!=='function'){toastx('Audio upload is unavailable right now.');return}status.textContent='Uploading '+file.name+'…';try{var path=await window.appleBookUploadProfileAudio(file,u.audioPath);u.audioPath=path;u.audioName=file.name.slice(0,120);u.song='';persist();status.textContent='Saved: '+u.audioName;toastx('Audio saved to your profile')}catch(e){status.textContent='Upload failed';toastx(e.message||'Could not upload audio')}};q('sx-status').onchange=function(){u.status=this.value.trim();persist()};q('sx-quote').onchange=function(){u.quote=this.value.trim();persist()};
 var playerButtons=b.querySelectorAll('[data-player-style]');playerButtons.forEach(function(btn){btn.classList.toggle('active',btn.dataset.playerStyle===u.songStyle);btn.onclick=function(){u.songStyle=btn.dataset.playerStyle;playerButtons.forEach(function(x){x.classList.toggle('active',x===btn)});persist();toastx('Music visual saved')}});
 q('sx-gif-style').value=['card','banner','sticker','inline'].indexOf(u.profileGifStyle)>-1?u.profileGifStyle:'card';
 function paintGifPreview(){var host=q('sx-gif-preview');if(!host)return;host.className='ab-profile-gif-preview '+q('sx-gif-style').value;host.replaceChildren();var url=safeProfileGifUrl(q('sx-gif-url').value);if(!url){host.textContent='Choose a GIF file or enter a direct HTTPS .gif URL';return}var im=document.createElement('img');im.alt='GIF preview';im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.src=url;im.onerror=function(){host.textContent='Could not load the GIF. Check the direct file URL.'};host.appendChild(im)}
 q('sx-gif-url').oninput=paintGifPreview;q('sx-gif-url').onchange=function(){var raw=this.value.trim(),safe=safeProfileGifUrl(raw);if(raw&&!safe){toastx('Use a direct HTTPS link to a .gif file. Local addresses are not allowed.');this.value=u.profileGifUrl||'';paintGifPreview();return}u.profileGifUrl=safe;persist();paintGifPreview()};q('sx-gif-style').onchange=function(){u.profileGifStyle=this.value;persist();paintGifPreview()};paintGifPreview();
 function rel(){u.rel={type:q('sx-rt').value,id:q('sx-rf').value};if(!u.rel.type||!u.rel.id)u.rel={};persist()}q('sx-rt').onchange=rel;q('sx-rf').onchange=rel})}

function profileGifMarkup(user){
 var url=safeProfileGifUrl(user&&user.profileGifUrl);if(!url)return '';
 var style=['card','banner','sticker','inline'].indexOf(user.profileGifStyle)>-1?user.profileGifStyle:'card';
 return '<div class="c tgx ab-profile-gif '+style+'"><h3>Profile animation</h3><div class="ab-profile-gif-frame"><img src="'+E(url)+'" alt="Profile animation" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div></div>';
}
function profileExtras(){var route=api.route(),ct=$('#ct');if(!ct||route.p!=='prof'||$('.tgx',ct))return;var a=U(route.a);if(!a)return;var cards=ct.querySelectorAll(':scope>.c');if(cards.length<2||cards[1].classList.contains('mu'))return;
 var mk=function(cls,h){var d=document.createElement('div');d.className='c tgx '+cls;d.innerHTML=h;return d};
 var list=[];
 if(a.mood){cards[0].parentNode.insertBefore(mk('mood','<div class="ab-profile-mood"><span class="ab-profile-mood-label">Current mood</span><strong class="ab-profile-mood-value">'+E(a.mood)+'</strong></div>'),cards[1])}
 var gifCard=profileGifMarkup(a);if(gifCard){var gifNode=document.createElement('div');gifNode.innerHTML=gifCard;var gifElement=gifNode.firstChild,gifImage=gifElement&&gifElement.querySelector('img');if(gifImage)gifImage.onerror=function(){gifElement.remove()};cards[0].parentNode.insertBefore(gifElement,cards[1])}
 var sid=ytId(a.song);if(a.audioPath){var audioCard=recordCard('',mk,a.songStyle||'record','pending');cards[0].parentNode.insertBefore(audioCard,cards[1]);if(typeof window.appleBookProfileAudioUrl==='function')window.appleBookProfileAudioUrl(a.audioPath).then(function(url){var au=audioCard.querySelector('.profile-audio');if(au&&url){au.src=url;au.load()}})}else if(sid){cards[0].parentNode.insertBefore(recordCard(sid,mk,a.songStyle||'record'),cards[1])}
 var b=a.blurbs||{};if(a.status||a.quote)list.push(mk('profile-details','<h3>Little details</h3><div class="inner">'+(a.status?'<div class="section"><h4>Currently</h4><p>'+E(a.status)+'</p></div>':'')+(a.quote?'<div class="section"><h4>Favorite quote</h4><p style="white-space:pre-wrap">'+E(a.quote)+'</p></div>':'')+'</div>'));if(b.about||b.meet)list.push(mk('blurbs','<h3>Blurbs</h3><div class="inner">'+(b.about?'<div class="section"><h4>About me:</h4><p style="margin:2px 0 10px;white-space:pre-wrap">'+E(b.about)+'</p></div>':'')+(b.meet?'<div class="section"><h4>Who I’d like to meet:</h4><p style="margin:2px 0;white-space:pre-wrap">'+E(b.meet)+'</p></div>':'')+'</div>'));
 var it=a.ints||{},rows=[['General','general'],['Music','music'],['Movies','movies'],['Television','tv'],['Books','books'],['Heroes','heroes']].filter(function(r){return it[r[1]]});
 if(rows.length)list.push(mk('table-section','<h3>Interests</h3><div class="inner"><table class="details-table">'+rows.map(function(r){return '<tr><td class="mu" style="width:34%">'+r[0]+'</td><td>'+E(it[r[1]])+'</td></tr>'}).join('')+'</table></div>'));
 var fr=(a.friends||[]).map(U).filter(function(f){return f&&f.state==='ok'});
 if(fr.length)list.push(mk('friends','<h3>'+E(a.name.split(' ')[0])+'’s Friend Space</h3><div class="inner"><p class="count" style="margin:0 0 10px">'+a.friends.length+' friend'+(a.friends.length===1?'':'s')+'</p><div class="tgfs friends-grid">'+fr.slice(0,8).map(function(f){return '<a class="tgfa person" onclick="A(\'go\',\'prof\',\''+f.id+'\')">'+av(f,64)+'<p>'+E(f.name.split(' ')[0])+'</p></a>'}).join('')+'</div></div>'));
 var ls=(a.plinks||[]).filter(function(l){return l&&/^https:\/\//i.test(l.u||'')});
 if(ls.length)list.push(mk('links','<h3>Links</h3><div class="inner">'+ls.map(function(l){return '<div style="margin:5px 0"><a href="'+E(l.u)+'" target="_blank" rel="noopener noreferrer nofollow">'+E(l.t||l.u)+'</a></div>'}).join('')+'</div>'));
 if(a.rel&&a.rel.id&&U(a.rel.id)){var rf=U(a.rel.id);list.push(mk('','<h3>Relationship</h3><div class="inner" style="display:flex;align-items:center;gap:10px">'+av(rf,34)+'<span>'+E(a.rel.type||'Close bond')+': <a onclick="A(\'go\',\'prof\',\''+rf.id+'\')">'+E(rf.name)+'</a></span></div>'))}
 var me=cu(),bl=(a.blogs||[]).filter(function(x){var v=x.v||'public';return a.id===me.id||v==='public'||(v==='friends'&&((a.friends||[]).indexOf(me.id)>-1||(me.friends||[]).indexOf(a.id)>-1))}).sort(function(x,y){return y.t-x.t}).slice(0,3);
 if(bl.length){var cb=mk('blog-preview','<h3>Latest Blog Entries</h3><div class="inner">'+bl.map(function(x,i){return '<p data-bi="'+i+'" style="margin:4px 0;cursor:pointer">'+(x.m?E(x.m)+' ':'')+'<a>'+E(x.title)+'</a> <small class="mu">'+ago(x.t)+'</small></p>'}).join('')+'</div>');list.push(cb);cb.querySelectorAll('[data-bi]').forEach(function(p){p.onclick=function(){api.blogs() && api.blogs().blogRead({e:bl[+p.dataset.bi],a:a})}})}
 var ref=cards[1];list.forEach(function(c){ref.parentNode.insertBefore(c,ref.nextSibling);ref=c})}
  return Object.freeze({ profileExtras: profileExtras, sectionsPanel: sectionsPanel, safeProfileGifUrl: safeProfileGifUrl, ytId: ytId, recordCard: recordCard });
};

import {glassDefs} from './glass-defs.mjs';
import {schemaTag} from './search-schema.mjs';
import {eventPath,eventRecords,detailSchema} from './event-details.mjs';
// Cloudflare Workers Builds deploys pushes to main.
import events from './oracle-events.json' with {type:'json'};

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Site traffic figures from Cloudflare analytics for jamaaltreasures.com,
// shown by the small counter at the foot of the Event Radar hero. Refreshed
// on the same cadence as the board updates.
const trafficStats={pageViews:'66,688',typicalDay:'About 1,900 unique visitors on a typical day.',peakDay:'Biggest day in the window: 4,217 page views and about 3,000 unique visitors.',eventViews:'Event pages pulled about 12,600 views in the last 8 days.',source:'Source: Cloudflare traffic data for jamaaltreasures.com, pulled December 8, 2026.'};
const sections=['FEATURED EVENT','THIS WEEK','NEXT WEEK','LATER IN OCTOBER','HALLOWEEN','NOVEMBER','MAJOR ANNUALS'];
const categories=['All','Music','Nightlife','Festivals','Latin','Hip-Hop','Arts','Business','Halloween','R&B','EDM','Wellness','Community','Culture'];
function topicsFor(event){
 const haystack=((event.title||'')+' '+(event.headliners||'')+' '+(event.section||'')).toLowerCase();
 const topics=new Set(event.categories||[]);
 const has=re=>re.test(haystack);
 if(has(/festival|carnival|cruise|parade|basel|\bfair\b|fête|\bfest\b|wyn\b/))topics.add('Festivals');
 if(has(/karol|arc[aá]ngel|anuel|myers|miko|kreyol|cafecito|reggaeton|\blatin\b|tropi|millo/))topics.add('Latin');
 if(has(/fetty|offset|\blogic\b|g eazy|juicy|suicideboy|rod wave|yung miami|cash money|no limit|master p|birdman|juvenile|mannie|raptober|hip.hop|\brap\b|\blil\b/))topics.add('Hip-Hop');
 if(has(/r&b|usher|chris brown|tiller|teddy swims|trapsoul/))topics.add('R&B');
 if(has(/\bedc\b|ultra|iii points|alchemy/))topics.add('EDM');
 if((event.section||'')==='HALLOWEEN'||has(/halloween|hallowyn|thriller|alien|nightmare|\bmask\b|majik|costume/))topics.add('Halloween');
 return [...topics];
}
function areaFor(event){
 const text=((event.venue||'')+' '+(event.title||'')).toLowerCase();
 if(/jacksonville/.test(text))return 'Jacksonville';
 if(/fort lauderdale|lauderhill|tamarac/.test(text))return 'Fort Lauderdale';
 if(/tampa|ybor/.test(text))return 'Tampa';
 if(/orlando|sanford/.test(text))return 'Orlando';
 if(/st\.? petersburg/.test(text))return 'St. Petersburg';
 if(/sarasota/.test(text))return 'Sarasota';
 if(/miami/.test(text))return 'Miami';
 return 'More Florida';
}
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const activeEvents=events.map(event=>eventRecords.find(record=>record.title===event.title&&record.date===event.date&&record.venue===event.venue)||event).filter(event=>event.endDate>=today);
function card(event,index){
 const tags=event.categories.map(category=>`<span class="tag">${esc(category)}</span>`).join('');
 const headliners=event.headliners?`<p class="headliners"><b>Headliners:</b> ${esc(event.headliners)}</p>`:'';
 const featured=index===0?'<span class="flag">FEATURED</span>':'';
 return `<article class="card" data-categories="${esc(event.categories.join('|'))}" data-topics="${esc(topicsFor(event).join('|'))}" data-area="${esc(areaFor(event))}" data-search="${esc(((event.title||'')+' '+(event.headliners||'')+' '+(event.venue||'')).toLowerCase())}">${featured}<img class="flyer" src="${esc(event.image)}" alt="${esc(event.alt)}" ${index?'loading="lazy"':''} decoding="async"><div class="cbody"><div class="cdateline">${esc(event.verifiedDetails?.timeLabel||event.date)}</div><h3><a href="${eventPath(event)}">${esc(event.title)}</a></h3>${headliners}<p class="venue">${esc(event.venue)}</p><div class="tags">${tags}</div><p><a class="mini flyerbtn" href="${eventPath(event)}">Event details</a></p><div class="actions"><a class="mini tix" href="${esc(event.detailsUrl)}" target="_blank" rel="noopener noreferrer">${esc(event.detailsLabel)}</a><a class="mini flyerbtn" href="${esc(event.flyerUrl)}" target="_blank" rel="noopener noreferrer">Flyer</a></div></div></article>`;
}
function novemberGroups(cards){
 const buckets=[['Early November','november-early',[]],['Mid November','november-mid',[]],['Late November','november-late',[]]];
 cards.forEach(event=>{const match=String(event.date||'').toUpperCase().match(/NOVEMBER\s+(\d{1,2})/);const day=match?parseInt(match[1],10):99;buckets[day<=10?0:day<=20?1:2][2].push(event);});
 const live=buckets.filter(bucket=>bucket[2].length);
 const chips=`<nav class="nov-jump" aria-label="Jump to a part of November">${live.map(bucket=>`<a class="nov-chip" href="#${bucket[1]}">${bucket[0]}</a>`).join('')}</nav>`;
 const subs=live.map(bucket=>`<h3 class="sec subsec" id="${bucket[1]}"><span class="dot"></span>${bucket[0]}</h3><div class="grid">${bucket[2].map(event=>card(event,1)).join('')}</div>`).join('');
 return chips+subs;
}
export async function eventsPage(){
 const featured=activeEvents.filter(event=>event.section===sections[0]);
 const groups=sections.slice(1).map(section=>{
  const cards=activeEvents.filter(event=>event.section===section);
  if(!cards.length)return '';
  if(section==='NOVEMBER')return `<h2 class="sec"><span class="dot"></span>${section}</h2>${novemberGroups(cards)}`;
  return `<h2 class="sec"><span class="dot"></span>${section}</h2><div class="grid">${cards.map(event=>card(event,1)).join('')}</div>`;
 }).join('');
 const chipSet=hidden=>`<div class="cartrack"${hidden?' aria-hidden="true"':''}>${categories.map((category,index)=>`<button class="chip${index===0?' on':''}" type="button" data-filter="${category}" aria-pressed="${index===0}"${hidden?' tabindex="-1"':''}>${category}</button>`).join('')}</div>`;
 const areaCounts={};
 activeEvents.forEach(event=>{const area=areaFor(event);areaCounts[area]=(areaCounts[area]||0)+1;});
 const areaNames=['Tampa','Orlando','Miami','Fort Lauderdale','St. Petersburg','Sarasota','Jacksonville','More Florida'].filter(area=>areaCounts[area]);
 const areaRow=`<div class="arearow" id="arearow" role="region" aria-label="Filter events by area"><span class="arealabel">AREA</span>${['All Areas',...areaNames].map((area,index)=>`<button class="achip${index===0?' on':''}" type="button" data-areafilter="${esc(area)}" aria-pressed="${index===0}">${esc(area)} (${area==='All Areas'?activeEvents.length:areaCounts[area]})</button>`).join('')}</div>`;
 const body=`<header class="site-header"><div class="bar"><a class="brand jt-brand-dark" href="/"><img class="jt-brand-logo" src="/assets/jamaal-logo-animated.svg" width="184" height="61" alt="Jamaal Treasures"></a><nav class="nav" aria-label="Main navigation"><a href="/">Home</a><a href="/events" class="active">Events</a><a href="/contact">Book</a></nav></div></header>
 <main class="wrap"><section class="bookcard organizer-banner"><h2>Is your event on the Radar?</h2><p>Organizers: your event is already getting seen here. Want it to sell out? We capture it and turn your recap into the promo for your next date.</p><a class="btn primary" href="#book-coverage">Get my event covered</a></section><section class="hero"><div class="radar-stage"><div class="radar-copy"><h1 class="radar-title"><span class="rt-ink">EVENT</span><span class="rt-red">RADAR</span></h1><p class="radar-sub">FLORIDA AND BEYOND</p><p class="radar-engine">REAL TIME EVENT DISCOVERY ENGINE</p><p class="radar-discover">DISCOVER<br>REAL EVENTS<br>NEAR YOU</p><p class="radar-italic">GOOD TIMES<br>ARE CLOSER<br>THAN YOU THINK.</p></div><button type="button" class="radar-btn" id="radar-jump" aria-label="Scroll down to the event search menu"><img class="radar-device" src="/assets/event-radar-still.webp" width="1125" height="1500" alt="" aria-hidden="true" decoding="async"></button><span class="radar-badge"><span class="radar-dot" aria-hidden="true"></span>ALWAYS SWEEPING</span></div><p class="radar-cats"><span>MUSIC</span><i aria-hidden="true"></i><span>FOOD</span><i aria-hidden="true"></i><span>ART</span><i aria-hidden="true"></i><span>CULTURE</span><i aria-hidden="true"></i><span>SPORTS</span><i aria-hidden="true"></i><span>COMMUNITY</span></p>
    <div class="install-row"><button class="install-badge" id="install-badge" type="button" aria-label="Add Jamaal Treasures to your home screen"><svg class="install-apple" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg><span class="install-label">Add to Home Screen</span></button></div>
    <div class="install-card" id="install-card" hidden role="dialog" aria-label="Add Jamaal Treasures to your home screen">
      <button class="install-x" id="install-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <img class="install-icon" src="/assets/icon-192.png" alt="" width="56" height="56">
      <p class="install-card-title">Add Jamaal Treasures to your home screen</p>
      <p class="install-step"><svg class="install-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.5V3.6"/><path d="M7.6 6.4L12 2l4.4 4.4"/><path d="M5.5 11.5v7a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-7"/></svg><span id="install-step-1">Tap the Share button</span></p>
      <p class="install-step"><svg class="install-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.6 10.4L12 13.8l3.4-3.4"/></svg><span id="install-step-2">Tap View More</span></p>
      <p class="install-step"><svg class="install-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg><span id="install-step-3">Then tap Add to Home Screen</span></p>
    </div>
    <div class="traffic-card" id="traffic-card" hidden role="dialog" aria-label="Site traffic details">
      <button class="install-x" id="traffic-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <p class="traffic-kicker">SITE TRAFFIC</p>
      <p class="traffic-big">${trafficStats.pageViews}</p>
      <p class="traffic-biglabel">page views in the last 30 days</p>
      <p class="traffic-line">${trafficStats.typicalDay}</p>
      <p class="traffic-line">${trafficStats.peakDay}</p>
      <p class="traffic-line">${trafficStats.eventViews}</p>
      <p class="traffic-source">${trafficStats.source}</p>
    </div>
    <div class="popwrap" id="radar-pop" hidden>
      <div class="popcard" role="dialog" aria-modal="true" aria-label="Event Radar welcome">
        <button class="install-x" id="pop-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="popstep" id="pop-step-start">
          <p class="traffic-kicker">EVENT RADAR</p>
          <p class="pop-title">Quick question before you dive in</p>
          <p class="pop-copy">Are you here to find events, or do you promote or organize them?</p>
          <button class="btn primary pop-btn" id="pop-visitor" type="button">I am here to find events</button>
          <button class="btn pop-btn pop-alt" id="pop-organizer" type="button">I promote or organize events</button>
          <button class="pop-dismiss" id="pop-dismiss" type="button">Not now</button>
        </div>
        <div class="popstep" id="pop-step-visitor" hidden>
          <p class="traffic-kicker">STAY IN THE LOOP</p>
          <p class="pop-title">Get the latest events in your area</p>
          <p class="pop-copy">Pick your area and we will email you the newest events near you.</p>
          <form id="pop-signup-form" method="post" action="https://app.loops.so/api/newsletter-form/cmuzcnskv0huu0j4ftw81nab4">
            <label class="pop-label">Email address<input class="pop-input" name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="320"></label>
            <label class="pop-label">Your area<select class="pop-input" name="userGroup" required><option value="" selected>Choose your area</option><option>Tampa</option><option>Orlando</option><option>Miami</option><option>Fort Lauderdale</option><option>Jacksonville</option><option>West Palm Beach</option><option>St. Petersburg</option><option>Sarasota</option><option>Clearwater</option><option>More Florida</option></select></label>
            <input type="hidden" name="mailingLists" value="">
            <button class="btn primary pop-btn" type="submit" id="pop-signup-submit">Subscribe</button>
            <p class="pop-status" id="pop-signup-status" role="status" aria-live="polite"></p>
          </form>
          <button class="pop-dismiss" data-pop-back type="button">Back</button>
        </div>
        <div class="popstep" id="pop-step-organizer" hidden>
          <p class="traffic-kicker">FOR ORGANIZERS</p>
          <p class="pop-title">Two ways to grow your event</p>
          <div class="pop-offer">
            <p class="pop-offer-title">Get featured on the Radar</p>
            <p class="pop-copy">Put your event in the featured spot above the board, in front of everyone browsing the Radar.</p>
            <button class="btn primary pop-btn" id="pop-featured" type="button">Ask about the featured spot</button>
          </div>
          <div class="pop-offer">
            <p class="pop-offer-title">Book coverage for your event</p>
            <p class="pop-copy">Jamaal Treasures shoots photo and video coverage of your event. Event Coverage is $2,000.</p>
            <button class="btn pop-btn pop-alt" id="pop-coverage" type="button">Book event coverage</button>
          </div>
          <button class="pop-dismiss" data-pop-back type="button">Back</button>
        </div>
        <div class="popstep" id="pop-step-featured" hidden>
          <p class="traffic-kicker">FEATURED SPOT</p>
          <p class="pop-title">Tell us about your event</p>
          <p class="pop-copy">Send a few details and we will reach out about featuring your event on the Radar.</p>
          <form id="pop-featured-form" method="post" action="https://formsubmit.co/ajax/jamaaltreasures@gmail.com">
            <input type="hidden" name="_subject" value="Featured spot inquiry from the Event Radar">
            <input type="hidden" name="_template" value="table">
            <label class="pop-label">Your name<input class="pop-input" name="name" type="text" autocomplete="name" required maxlength="120"></label>
            <label class="pop-label">Event name<input class="pop-input" name="event" type="text" required maxlength="160"></label>
            <label class="pop-label">Email or phone<input class="pop-input" name="contact" type="text" required maxlength="160"></label>
            <button class="btn primary pop-btn" type="submit" id="pop-featured-submit">Send inquiry</button>
            <p class="pop-status" id="pop-featured-status" role="status" aria-live="polite"></p>
          </form>
          <button class="pop-dismiss" data-pop-back-organizer type="button">Back</button>
        </div>
      </div>
    </div><div class="searchwrap" id="search-menu"><div class="searchrow"><input id="eventsearch" type="search" placeholder="Search events, artists, venues..." aria-label="Search events" autocomplete="off"></div><p class="searchhint">Organizer? Type your event name to find your flyer instantly.</p><button class="btn primary bookbtn" type="button" id="book-toggle" aria-expanded="false" aria-controls="book-coverage">Book for event coverage</button></div><div class="carousel" role="region" aria-label="Browse event topics"><div class="carviewport" id="carviewport">${chipSet(false)}${chipSet(true)}</div><div class="carfade left"></div><div class="carfade right"></div></div>${areaRow}<div class="trafficrow"><button class="traffic-chip" id="traffic-chip" type="button" aria-expanded="false" aria-controls="traffic-card"><span class="dot" aria-hidden="true"></span><span><b>${trafficStats.pageViews}</b> page views in the last 30 days</span></button></div></section>
 <section class="bookcard" id="book-coverage" aria-labelledby="book-title" hidden><div class="kicker">BOOKING</div><h2 id="book-title">Book event coverage</h2><p class="bookemail">Email <a href="mailto:media@jamaaltreasures.com">media@jamaaltreasures.com</a></p><form id="booking-form" action="https://formsubmit.co/jamaaltreasures@gmail.com" method="post"><input type="hidden" name="_template" value="table"><input type="hidden" name="_url" value="https://jamaaltreasures.com/events"><input type="text" name="_honey" class="honeypot" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="bookgrid"><label>Your email<span class="bookfield"><input name="email" type="email" autocomplete="email" required maxlength="254"></span></label><label>Subject<span class="bookfield"><select name="_subject" required><option selected>Book event coverage</option><option>Media pass inquiry</option><option>List my event</option><option>Other</option></select></span></label><label class="bookdesc">Description<span class="bookfield"><textarea name="description" rows="4" maxlength="2000" placeholder="What is the event, when is it, and where?"></textarea></span></label></div><p class="form-privacy">Your details are sent through FormSubmit to Jamaal Treasures. <a href="/privacy">Privacy</a></p><button class="btn primary" type="submit">Send booking request</button><p id="booking-form-status" role="status" aria-live="polite"></p></form><p class="bookbuy">Ready to lock in your date? <a href="https://square.link/u/6gybp049">Buy the Event Package, $2,000</a>, <a href="https://square.link/u/jfh3fGsU">add Expedited Delivery, $1,000</a> for the recap the same night or the next day, or <a href="/event-coverage">see coverage details</a>.</p></section><noscript><style>#book-coverage{display:block!important}</style></noscript>
<section class="bookcard featured-article"><a href="/dessert-wars-orlando"><img class="featured-article-img" src="/assets/dessert-wars/dessert-wars-orlando-judges-winners.webp" width="1600" height="1067" alt="The Dessert Wars Orlando judges and the top three winners" decoding="async"></a><div class="kicker">FEATURED ARTICLE</div><h2><a href="/dessert-wars-orlando">Sweet Victory: Inside Dessert Wars Orlando</a></h2><p>A home baker who almost talked herself out of entering walked away with $5,000 and the title of Dessert Wars champion in Orlando.</p><a class="btn primary" href="/dessert-wars-orlando">Read the story</a></section> <h2 class="sec"><span class="dot"></span>FEATURED EVENT</h2><div class="grid featured-grid">${featured.map((event,index)=>card(event,index)).join('')}</div>${groups}
 <div id="noresults" hidden><p>No events match your search. Try a different event name, artist, or venue.</p></div>
 <footer><p><strong>Jamaal Treasures</strong>, Tampa, Florida<br><a href="https://instagram.com/jamaaltreasures" target="_blank" rel="noopener noreferrer">@jamaaltreasures</a>, <a href="tel:+19412949274">941 294 9274</a></p><p>Listings are curated. Confirm details with the official event source before attending.</p></footer></main>
 <script>
try{if(navigator.userAgentData)document.documentElement.classList.add('lg-refract');}catch(err){}
const searchInput=document.getElementById('eventsearch');
const viewport=document.getElementById('carviewport');
let activeCat='All';
let activeArea='All Areas';
function applyFilters(){
 const q=searchInput.value.trim().toLowerCase();
 let visible=0;
 document.querySelectorAll('.card').forEach(card=>{
  const topics=(card.dataset.topics||card.dataset.categories||'').split('|');
  const catOk=activeCat==='All'||topics.includes(activeCat);
  const areaOk=activeArea==='All Areas'||(card.dataset.area||'')===activeArea;
  const qOk=!q||(card.dataset.search||'').includes(q);
  const show=catOk&&areaOk&&qOk;
  card.hidden=!show;
  if(show)visible++;
 });
 document.querySelectorAll('.sec').forEach(heading=>{
  const grid=heading.nextElementSibling;
  if(grid&&grid.classList.contains('grid')){heading.hidden=grid.querySelectorAll('.card:not([hidden])').length===0;return;}
  let el=heading.nextElementSibling,any=false;
  while(el&&!(el.classList&&el.classList.contains('sec')&&!el.classList.contains('subsec'))){
   if(el.classList&&el.classList.contains('grid')&&el.querySelectorAll('.card:not([hidden])').length)any=true;
   el=el.nextElementSibling;
  }
  heading.hidden=!any;
  const jump=heading.nextElementSibling;
  if(jump&&jump.classList&&jump.classList.contains('nov-jump'))jump.hidden=!any;
 });
 document.querySelectorAll('.nov-chip').forEach(chip=>{
  const target=document.getElementById((chip.getAttribute('href')||'').slice(1));
  chip.hidden=!target||target.hidden;
 });
 document.getElementById('noresults').hidden=visible!==0;
}
function setActiveFilter(category){
 activeCat=category;
 document.querySelectorAll('[data-filter]').forEach(item=>{const active=item.dataset.filter===category;item.classList.toggle('on',active);item.setAttribute('aria-pressed',String(active))});
 applyFilters();
}
viewport.addEventListener('click',event=>{
 const button=event.target.closest('[data-filter]');
 if(button)setActiveFilter(button.dataset.filter);
});
function setActiveArea(area){
 activeArea=area;
 document.querySelectorAll('[data-areafilter]').forEach(item=>{const active=item.dataset.areafilter===area;item.classList.toggle('on',active);item.setAttribute('aria-pressed',String(active))});
 applyFilters();
}
document.getElementById('arearow').addEventListener('click',event=>{
 const button=event.target.closest('[data-areafilter]');
 if(button)setActiveArea(button.dataset.areafilter);
});
searchInput.addEventListener('input',applyFilters);
const initParams=new URLSearchParams(location.search);
const initQ=initParams.get('q');
if(initQ){searchInput.value=initQ;}
const initArea=initParams.get('area');
if(initArea){
 const areaMatch=[...document.querySelectorAll('[data-areafilter]')].find(item=>item.dataset.areafilter.toLowerCase()===initArea.trim().toLowerCase());
 if(areaMatch&&areaMatch.dataset.areafilter!=='All Areas')setActiveArea(areaMatch.dataset.areafilter);
}
applyFilters();
(function(){
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduceMotion||!viewport)return;
 const tracks=viewport.querySelectorAll('.cartrack');
 if(tracks.length<2)return;
 const speed=26;
 let last=performance.now(),paused=false,resumeTimer=null;
 function half(){return tracks[0].offsetWidth;}
 function step(now){
  const dt=Math.min((now-last)/1000,0.1);
  last=now;
  if(!paused&&!document.hidden){
   viewport.scrollLeft+=speed*dt;
   const h=half();
   if(h>0&&viewport.scrollLeft>=h)viewport.scrollLeft-=h;
  }
  requestAnimationFrame(step);
 }
 function pause(){paused=true;if(resumeTimer)clearTimeout(resumeTimer);}
 function scheduleResume(){if(resumeTimer)clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{paused=false;},3500);}
 ['pointerdown','touchstart','wheel','focusin'].forEach(name=>viewport.addEventListener(name,pause,{passive:true}));
 ['pointerup','touchend','focusout'].forEach(name=>viewport.addEventListener(name,scheduleResume,{passive:true}));
 document.addEventListener('visibilitychange',()=>{last=performance.now();});
 requestAnimationFrame(step);
})();
const bookingForm=document.getElementById('booking-form');
if(bookingForm){const bookingStatus=document.getElementById('booking-form-status');bookingForm.addEventListener('submit',()=>{bookingStatus.textContent='Opening the secure form service…';});window.addEventListener('pageshow',()=>{bookingStatus.textContent='';});}
const bookCard=document.getElementById('book-coverage');
const bookToggle=document.getElementById('book-toggle');
const bookReduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let bookOpen=false;
function setBook(open,scroll){
 bookOpen=open;
 if(!bookCard)return;
 if(open){
  bookCard.hidden=false;
  if(!bookReduceMotion){bookCard.classList.remove('reveal');void bookCard.offsetWidth;bookCard.classList.add('reveal');}
  if(bookToggle)bookToggle.setAttribute('aria-expanded','true');
  if(scroll)window.setTimeout(()=>{bookCard.scrollIntoView({behavior:bookReduceMotion?'auto':'smooth',block:'start'});},bookReduceMotion?0:80);
 }else{
  bookCard.hidden=true;
  bookCard.classList.remove('reveal');
  if(bookToggle)bookToggle.setAttribute('aria-expanded','false');
 }
}
if(bookToggle)bookToggle.addEventListener('click',()=>{setBook(!bookOpen,true);});
const bookSubjectParam=new URLSearchParams(location.search).get('subject');
if(bookCard&&bookSubjectParam){
 const subjectSelect=bookCard.querySelector('select[name="_subject"]');
 if(subjectSelect){const wanted=bookSubjectParam.trim().toLowerCase();[...subjectSelect.options].forEach(option=>{if(option.text.toLowerCase()===wanted)subjectSelect.value=option.value;});}
}
if(bookCard&&(location.hash==='#book-coverage'||bookSubjectParam))setBook(true,true);
(function(){
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const target=document.getElementById('search-menu');
 if(!target)return;
 function timedScroll(){
  const offset=92;
  const y=Math.max(0,target.getBoundingClientRect().top+window.scrollY-offset);
  if(reduce){window.scrollTo(0,y);return;}
  const start=window.scrollY,dist=y-start,dur=1050,t0=performance.now();
  const root=document.documentElement,prev=root.style.scrollBehavior;
  root.style.scrollBehavior='auto';
  function frame(now){
   const t=Math.min(1,(now-t0)/dur);
   const e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   window.scrollTo(0,start+dist*e);
   if(t<1)requestAnimationFrame(frame);
   else root.style.scrollBehavior=prev;
  }
  requestAnimationFrame(frame);
 }
 const radarBtn=document.getElementById('radar-jump');
 if(radarBtn)radarBtn.addEventListener('click',timedScroll);
 const exploreBtn=document.getElementById('explore-events');
 if(exploreBtn)exploreBtn.addEventListener('click',timedScroll);
})();
(function(){
 var badge=document.getElementById('install-badge');
 if(!badge)return;
 var standalone=false;
 try{standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;}catch(e){}
 if(standalone){var row=badge.parentNode;if(row)row.remove();var c0=document.getElementById('install-card');if(c0)c0.remove();return;}
 var card=document.getElementById('install-card');
 var ua=navigator.userAgent||'';
 var isIOS=/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1);
 if(!isIOS){
  var s1=document.getElementById('install-step-1');
  var s2=document.getElementById('install-step-2');
  var s3=document.getElementById('install-step-3');
  if(s1)s1.textContent='Tap your browser menu';
  if(s2){var vmRow=s2.parentNode;if(vmRow)vmRow.remove();}
  if(s3)s3.textContent='Then tap Install app or Add to Home Screen';
 }
 var deferred=null;
 window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e;});
 function openCard(){if(card)card.hidden=false;}
 function closeCard(){if(card)card.hidden=true;try{sessionStorage.setItem('jtInstallCardDismissed','1');}catch(e){}}
 badge.addEventListener('click',function(){
  if(deferred){var p=deferred;deferred=null;p.prompt();if(p.userChoice)p.userChoice.then(function(){},function(){});return;}
  openCard();
 });
 var x=document.getElementById('install-x');
 if(x)x.addEventListener('click',closeCard);
})();
(function(){
 var chip=document.getElementById('traffic-chip');
 var card=document.getElementById('traffic-card');
 if(!chip||!card)return;
 chip.addEventListener('click',function(){
  var open=card.hidden;
  card.hidden=!open;
  chip.setAttribute('aria-expanded',String(open));
 });
 var x=document.getElementById('traffic-x');
 if(x)x.addEventListener('click',function(){card.hidden=true;chip.setAttribute('aria-expanded','false');});
})();
(function(){
 var wrap=document.getElementById('radar-pop');
 if(!wrap)return;
 var seen=false;
 try{seen=sessionStorage.getItem('jtRadarPopupV1')==='1';}catch(e){}
 if(seen)return;
 var shown=false;
 function show(){
  if(shown)return;
  shown=true;
  try{sessionStorage.setItem('jtRadarPopupV1','1');}catch(e){}
  wrap.hidden=false;
 }
 function hide(){wrap.hidden=true;}
 window.setTimeout(show,30000);
 var steps={
  start:document.getElementById('pop-step-start'),
  visitor:document.getElementById('pop-step-visitor'),
  organizer:document.getElementById('pop-step-organizer'),
  featured:document.getElementById('pop-step-featured')
 };
 function go(name){Object.keys(steps).forEach(function(key){if(steps[key])steps[key].hidden=key!==name;});}
 document.getElementById('pop-x').addEventListener('click',hide);
 document.getElementById('pop-dismiss').addEventListener('click',hide);
 wrap.addEventListener('click',function(event){if(event.target===wrap)hide();});
 document.addEventListener('keydown',function(event){if(event.key==='Escape'&&!wrap.hidden)hide();});
 document.getElementById('pop-visitor').addEventListener('click',function(){go('visitor');});
 document.getElementById('pop-organizer').addEventListener('click',function(){go('organizer');});
 document.getElementById('pop-featured').addEventListener('click',function(){go('featured');});
 document.getElementById('pop-coverage').addEventListener('click',function(){
  hide();
  var toggle=document.getElementById('book-toggle');
  if(toggle)toggle.click();
 });
 wrap.querySelectorAll('[data-pop-back]').forEach(function(button){button.addEventListener('click',function(){go('start');});});
 wrap.querySelectorAll('[data-pop-back-organizer]').forEach(function(button){button.addEventListener('click',function(){go('organizer');});});
 async function submitForm(form,statusId,buttonId,successText){
  var status=document.getElementById(statusId);
  var button=document.getElementById(buttonId);
  var label=button.textContent;
  button.disabled=true;
  button.textContent='Sending...';
  status.textContent='';
  try{
   const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form))});
   let result={};
   try{result=await response.json();}catch(e){}
   if(!response.ok||result.success===false||String(result.success)==='false')throw Error(result.message||'Something went wrong. Please try again.');
   status.textContent=successText;
   form.reset();
   window.setTimeout(hide,2600);
  }catch(error){
   status.textContent=error.message==='Failed to fetch'?'Unable to connect. Please try again later.':error.message;
  }finally{
   button.disabled=false;
   button.textContent=label;
  }
 }
 var signupForm=document.getElementById('pop-signup-form');
 signupForm.addEventListener('submit',function(event){
  event.preventDefault();
  var area=signupForm.querySelector('[name="userGroup"]').value;
  submitForm(signupForm,'pop-signup-status','pop-signup-submit','Thank you. You are on the list for '+area+'.');
 });
 var featuredForm=document.getElementById('pop-featured-form');
 featuredForm.addEventListener('submit',function(event){
  event.preventDefault();
  submitForm(featuredForm,'pop-featured-status','pop-featured-submit','Thank you. We will reach out about the featured spot.');
 });
})();
</script>
 <style>
 :root{color-scheme:light;--black:#FAF7F2;--panel:#ffffff;--panel2:#F1EDE6;--red:#A7192F;--silver:#111114;--muted:#6E6A63;--line:rgba(17,17,20,.09);--radius:18px}html{overflow-x:clip}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--black);color:var(--silver);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5}a{color:inherit;text-decoration:none}.site-header{position:sticky;top:0;z-index:50;background:rgba(244,240,232,.9);backdrop-filter:blur(18px) saturate(1.06);-webkit-backdrop-filter:blur(18px) saturate(1.06);border-bottom:1px solid rgba(17,17,20,.18);box-shadow:inset 0 -1px 0 rgba(255,255,255,.35),0 8px 30px rgba(17,17,20,.06)}
@media(prefers-reduced-transparency:reduce){.site-header{background:#F4F0E8;backdrop-filter:none;-webkit-backdrop-filter:none}}.bar{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;max-width:640px;margin:0 auto}.brand{font-weight:800;letter-spacing:.06em;font-size:15px}.brand span{color:var(--red)}.nav{display:flex;gap:18px;font-size:14px;color:var(--silver);font-weight:600}.nav a.active{color:var(--silver);font-weight:800}.wrap{max-width:640px;margin:0 auto;padding:0 16px 80px}.hero{padding:34px 0 10px}.kicker{font-size:12px;letter-spacing:.18em;color:var(--red);font-weight:700;margin-bottom:8px}.radarline{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);font-weight:700;margin:0 0 12px}.radarline span{color:var(--red)}.hero h1{font-size:32px;line-height:1.15;margin:0 0 10px;font-weight:800}.grad{color:var(--red)}.sub{color:var(--muted);font-size:15px;margin:0 0 18px}.carousel{position:relative;margin:10px -16px 0}
.carviewport{display:flex;overflow-x:auto;padding:6px 16px 22px;scrollbar-width:none;-webkit-overflow-scrolling:touch;cursor:grab}
.carviewport::-webkit-scrollbar{display:none}
.carviewport:active{cursor:grabbing}
.cartrack{display:flex;gap:12px;flex:0 0 auto;padding-right:12px}
.carfade{position:absolute;top:0;bottom:0;width:44px;pointer-events:none;z-index:2}
.carfade.left{left:0;background:linear-gradient(90deg,var(--black),transparent)}
.carfade.right{right:0;background:linear-gradient(-90deg,var(--black),transparent)}
.chip{flex:0 0 auto;white-space:nowrap;appearance:none;-webkit-appearance:none;min-height:58px;padding:14px 22px;border-radius:999px;font-size:16px;font-weight:700;line-height:1.2;color:var(--silver);border:1px solid var(--line);background:rgba(255,255,255,.62);backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px) saturate(1.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 8px 30px rgba(17,17,20,.08);cursor:pointer;touch-action:pan-x pan-y;transition:background .18s,transform .18s,border-color .18s}
.chip.on{border-color:#A7192F;background:#A7192F;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 8px 30px rgba(17,17,20,.16)}
.chip:active{transform:scale(.96)}
.chip:focus-visible{outline:3px solid var(--red);outline-offset:4px}
@media(prefers-reduced-motion:reduce){.chip{transition:none}}.sec{font-size:13px;letter-spacing:.16em;color:var(--muted);font-weight:700;margin:26px 0 12px;display:flex;align-items:center;gap:8px}.dot{width:7px;height:7px;border-radius:50%;background:var(--red)}.grid{display:grid;grid-template-columns:1fr;gap:14px}.card{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;position:relative;box-shadow:0 8px 30px rgba(17,17,20,.06);content-visibility:auto;contain-intrinsic-size:auto 520px}.card[hidden]{display:none}.flyer{width:100%;height:auto;display:block;background:#EDEAE3;object-fit:unset}.cbody{padding:14px 14px 16px}.cdateline{font-size:12px;font-weight:800;letter-spacing:.12em;color:var(--red);margin-bottom:4px}.card h3{margin:0 0 2px;font-size:18px;font-weight:800}.headliners{font-size:13.5px;color:var(--silver);margin:0 0 2px}.headliners b{color:var(--red);font-weight:700}.venue{color:var(--muted);font-size:13.5px;margin:0 0 10px}.tag{display:inline-block;font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(167,25,47,.08);color:var(--red);margin:0 6px 10px 0}.actions{display:flex;gap:8px}.mini{flex:1;min-height:48px;border-radius:12px;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center}.mini.tix{background:var(--red);color:#fff}.mini.flyerbtn{background:var(--panel2);border:1px solid var(--line)}.flag{position:absolute;top:14px;left:14px;z-index:2;display:inline-block;font-size:11px;font-weight:800;letter-spacing:.14em;background:var(--red);color:#fff;padding:6px 12px;border-radius:999px}.btn{display:block;min-height:52px;border-radius:14px;font-weight:800;font-size:16px;text-align:center;padding:14px}.btn.primary{background:var(--red);color:#fff;box-shadow:0 8px 30px rgba(167,25,47,.28)}footer{margin-top:34px;padding-top:20px;border-top:1px solid var(--line);color:var(--muted);font-size:13px;text-align:center}footer strong{color:var(--silver)}footer a{color:var(--silver);font-weight:700}
 
/* Liquid glass chips ride inside the floating topic carousel above. */

.searchwrap{margin:2px auto 4px;max-width:640px}
#eventsearch{display:block;width:100%;min-height:58px;border-radius:14px;border:1px solid var(--line);background:#fff;color:var(--silver);font-family:BarlowCondensed,ManropeB,"Arial Narrow",sans-serif;font-size:20px;font-weight:600;letter-spacing:.01em;padding:14px 18px;outline:none;-webkit-appearance:none;appearance:none}
#eventsearch::placeholder{color:var(--muted);font-weight:500}
#eventsearch:focus{border-color:var(--red);box-shadow:0 0 0 3px rgba(167,25,47,.18)}
.searchhint{font-size:13px;color:var(--muted);margin:8px 2px 0}
.searchrow{display:block}
.bookbtn{display:flex;align-items:center;justify-content:center;width:100%;margin-top:10px;min-height:58px;padding:14px 18px;font-size:21px;font-weight:600;letter-spacing:.05em;text-transform:uppercase}


@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
.bookcard{margin:22px 0 6px;border-radius:var(--radius);padding:22px 20px;background:rgba(255,255,255,.62);backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px) saturate(1.1);border:1px solid rgba(17,17,20,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 8px 30px rgba(17,17,20,.08);scroll-margin-top:96px}.organizer-banner p{color:var(--muted);margin:0 0 16px}.featured-article p{color:var(--muted);margin:0 0 16px}.featured-article-img{width:100%;height:auto;border-radius:12px;margin:0 0 16px;display:block}
.bookcard h2{margin:0 0 6px;font-size:23px;font-weight:800}
.bookemail{font-size:15px;color:var(--muted);margin:0 0 16px}
.bookemail a{color:var(--red);font-weight:800}
.bookgrid{display:grid;gap:12px}
.bookcard label{display:block;font-size:14px;font-weight:700}
.bookfield{display:block;margin-top:6px}
.bookfield input,.bookfield select,.bookfield textarea{width:100%;min-height:52px;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--silver);font-size:16px;font-weight:600;padding:12px 14px;outline:none;font-family:inherit}
.bookfield textarea{min-height:96px;resize:vertical;font-weight:500}
.bookfield input:focus,.bookfield select:focus,.bookfield textarea:focus{border-color:var(--red);box-shadow:0 0 0 3px rgba(167,25,47,.18)}
.bookcard form .btn{margin-top:14px;width:100%;border:none;cursor:pointer;font-family:inherit}
.bookcard .form-privacy{font-size:13px;color:var(--muted);margin:12px 0 0}
.bookcard .form-privacy a{color:var(--silver);font-weight:700;text-decoration:underline}
#booking-form-status{font-size:14px;color:var(--muted);margin:10px 0 0;min-height:20px}
.bookcard[hidden]{display:none}
@keyframes bookreveal{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
.bookcard.reveal{animation:bookreveal .45s ease}
@media(prefers-reduced-motion:reduce){.bookcard.reveal{animation:none}}
#book-toggle{font-family:BarlowCondensed,ManropeB,"Arial Narrow",sans-serif;-webkit-appearance:none;appearance:none;border:none;cursor:pointer}
.bookbuy{font-size:14.5px;color:var(--muted);margin:16px 0 0}
.bookbuy a{color:var(--red);font-weight:800}
.honeypot{position:absolute!important;left:-9999px!important;top:auto;width:1px;height:1px;opacity:0;overflow:hidden}
@media(min-width:760px){.bookgrid{grid-template-columns:1fr 1fr}.bookdesc{grid-column:1/-1}}
@media(prefers-reduced-transparency:reduce){.bookcard{background:#fff;backdrop-filter:none;-webkit-backdrop-filter:none}}
#noresults{padding:30px 20px;text-align:center;color:var(--muted);font-size:15px}
#noresults[hidden]{display:none}
.arearow{display:flex;flex-wrap:nowrap;gap:8px;align-items:center;margin:16px 0 2px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;padding:4px 2px}.arearow::-webkit-scrollbar{display:none}
.arealabel{font-size:12px;font-weight:800;letter-spacing:.16em;color:var(--muted);margin-right:2px;flex:0 0 auto}
.achip{flex:0 0 auto;white-space:nowrap;appearance:none;-webkit-appearance:none;min-height:44px;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:700;line-height:1.2;color:var(--silver);border:1px solid var(--line);background:rgba(255,255,255,.62);backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px) saturate(1.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 8px 30px rgba(17,17,20,.08);cursor:pointer;transition:background .18s,transform .18s,border-color .18s}
.achip.on{border-color:#A7192F;background:#A7192F;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 8px 30px rgba(17,17,20,.16)}
.achip:active{transform:scale(.96)}
.achip:focus-visible{outline:3px solid var(--red);outline-offset:4px}
@media(prefers-reduced-motion:reduce){.achip{transition:none}}

/* Desktop presentation preserves the original, uncropped event flyers. */
@media(min-width:760px){
 .bar{max-width:1280px;padding:18px 32px;min-height:108px}
 .wrap{max-width:1280px;padding:0 32px 80px}
 .hero{padding:44px 0 18px}.hero h1{font-size:48px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:start}
 .featured-grid{grid-template-columns:1fr}
 .featured-grid .card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}
 .featured-grid .cbody{padding:32px}.featured-grid h3{font-size:30px}
 .featured-grid .headliners,.featured-grid .venue{font-size:16px}
 .nav{gap:28px;font-size:16px}
}
@media(min-width:1100px){.grid:not(.featured-grid){grid-template-columns:repeat(3,minmax(0,1fr))}}
/* Phase 3 glass chips on the Phase 1 base (Jamaal exception: no marble
   on this page, the white threw it off). Stronger gray definition, frosted
   base, live displacement in Chromium. Non displacement engines stay on
   the frost with the gray border system: the baked frames are marble
   baked, so they are deliberately not used here. The header carries
   Jamaal's 2026-10-12 cream liquid glass: a translucent bar tinted to
   the wordmark chip (#F4F0E8) with blur and a defined bottom border, so
   scrolled content passes under it without clashing; nav rides in
   sharp ink. */
.chip,.achip{border-color:rgba(17,17,20,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 2px rgba(17,17,20,.08),0 2px 8px rgba(60,58,52,.10)}
.chip:active,.achip:active{background:#A7192F!important;color:#fff!important}.chip.on,.achip.on{border-color:#A7192F;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 2px 8px rgba(17,17,20,.16)}
@media(prefers-reduced-motion:no-preference) and (prefers-reduced-transparency:no-preference){
html.lg-refract .chip:not(.on),html.lg-refract .achip:not(.on){backdrop-filter:url(#lg-chip)}
}
@media(prefers-reduced-transparency:reduce){.chip,.achip{background:#fff;backdrop-filter:none;-webkit-backdrop-filter:none}}
.subsec{font-size:12px;margin:22px 0 10px;scroll-margin-top:96px}
.nov-jump{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 6px}
.nov-jump[hidden]{display:none}
.nov-chip{flex:0 0 auto;min-height:44px;display:inline-flex;align-items:center;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:700;color:var(--silver);border:1px solid rgba(17,17,20,.22);background:rgba(255,255,255,.62);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 8px rgba(60,58,52,.10)}
.nov-chip[hidden]{display:none}
@font-face{font-family:BarlowCondensed;src:url(/assets/barlow-condensed.woff2) format('woff2');font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:Instrument;src:url(/assets/instrument-serif-italic.woff2) format('woff2');font-weight:400;font-style:italic;font-display:swap}
body{overflow-x:clip}
.hero{padding-top:6px}
.radar-stage{position:relative}
.radar-copy{position:relative;z-index:2;pointer-events:none;padding-top:25vw}
.radar-copy>*{width:max-content;max-width:100%}
.hero h1.radar-title{font-family:BarlowCondensed,Impact,sans-serif;font-weight:600;font-size:22vw;line-height:.82;letter-spacing:-.015em;text-transform:uppercase;margin:0;color:var(--silver)}
.radar-title span{display:block}
.radar-title .rt-red{color:var(--red)}
.radar-sub{margin:4px 0 0;font-size:12px;font-weight:800;letter-spacing:.22em;line-height:1.3;color:var(--red)}
.radar-engine{margin:4px 0 0;font-size:2.2vw;font-weight:700;letter-spacing:.15em;line-height:1.3;color:var(--muted)}
.radar-discover{margin:3px 0 0;font-family:BarlowCondensed,Impact,sans-serif;font-weight:600;font-size:11vw;line-height:.9;letter-spacing:-.01em;color:var(--silver);text-transform:uppercase}
.radar-italic{margin:5px 0 0;font-family:Instrument,Georgia,serif;font-style:italic;font-weight:400;font-size:12.6vw;line-height:.94;color:var(--red)}
.radar-btn{position:absolute;top:9.4vw;left:50%;transform:translateX(-50%);width:100vw;padding:0;border:none;background:none;cursor:pointer;-webkit-appearance:none;appearance:none;font-family:inherit}
.radar-device{position:relative;z-index:1;display:block;width:100%;height:auto;transition:transform .18s}
.radar-btn:active .radar-device{transform:scale(.985)}

.radar-badge{position:absolute;z-index:3;line-height:normal;left:80.9%;top:calc(111.67vw + 2px);transform:translateX(-50%);display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:999px;background:rgba(255,255,255,.62);backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px) saturate(1.1);border:1px solid rgba(17,17,20,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 8px rgba(60,58,52,.10);font-size:8.5px;font-weight:800;letter-spacing:.14em;color:var(--silver);white-space:nowrap}
.radar-dot{width:6px;height:6px;border-radius:50%;background:#2fdc5f;flex:0 0 auto;box-shadow:0 0 6px 2px rgba(47,220,95,.55)}
.radar-badge::before{content:"";position:absolute;inset:-10px -14px;border-radius:999px;background:radial-gradient(closest-side,rgba(64,230,110,.55),rgba(64,230,110,0) 72%);filter:blur(6px);opacity:.45;z-index:-1;pointer-events:none}
@media(prefers-reduced-motion:no-preference){.radar-dot{animation:radarpulse 2.4s ease-in-out infinite}.radar-badge::before{animation:badgebreathe 2.4s ease-in-out infinite}}
@keyframes badgebreathe{0%,100%{opacity:.35;transform:scale(.98)}50%{opacity:.85;transform:scale(1.04)}}
@keyframes radarpulse{0%,100%{opacity:1}50%{opacity:.35}}
.radar-btn:focus-visible{outline:3px solid var(--red);outline-offset:4px;border-radius:24px}
.radar-cats{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:1.2vw;flex-wrap:nowrap;margin:8px 0 0;font-size:2.5vw;font-weight:800;letter-spacing:.05em;line-height:1.3}
.radar-cats span{flex:none;white-space:nowrap;color:var(--silver)}
.radar-cats i{width:1.3vw;height:1.3vw;border-radius:50%;background:var(--red);flex:0 0 auto}





#search-menu{scroll-margin-top:92px}
@media(min-width:760px){
 .hero h1.radar-title{font-size:120px}
 .radar-copy{padding-top:150px}
 .radar-discover{font-size:76px}
 .radar-italic{font-size:72px}
 .radar-sub{font-size:16px}
 .radar-engine{font-size:11.5px}
 .radar-btn{width:557.7px;right:-70px;left:auto;transform:none;top:-3.04px} .radar-badge{left:calc(100% - 165px);top:695px}
 
 .radar-cats{font-size:12.5px;gap:12px}
}
@media(prefers-reduced-motion:reduce){.radar-device{transition:none}}

.install-row{display:flex;justify-content:center;margin-top:7px}
.install-badge{display:inline-flex;align-items:center;gap:9px;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(14px) saturate(1.1);backdrop-filter:blur(14px) saturate(1.1);border:1px solid rgba(17,17,20,.22);border-radius:999px;padding:11px 18px;cursor:pointer;color:var(--ink);font-family:BarlowCondensed,ManropeB,"Arial Narrow",sans-serif;-webkit-tap-highlight-color:transparent;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 8px rgba(60,58,52,.10)}
.install-apple{width:19px;height:19px;fill:var(--ink);flex:none}
.install-label{display:block;font-size:19px;font-weight:600;letter-spacing:.04em;line-height:1;white-space:nowrap}
/* Desktop: the three opening controls read as one matched system with the
   search field and the Book button: same 640 column edges, same 58px
   height, same 14px radius language, one Barlow Condensed voice at
   21px/600, on a 12px spacing beat. Mobile (below 760px) is untouched. */
@media(min-width:760px){
 .install-row{max-width:640px;margin:12px auto 0}
 .install-badge{width:100%;justify-content:center;height:58px;min-height:58px;border-radius:14px;padding:14px 18px}
 .install-apple{width:21px;height:21px}
 .install-label{font-size:21px;letter-spacing:.05em}
 .searchwrap{margin-top:12px}
 #eventsearch{font-size:21px}
}
.install-card{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(342px,calc(100vw - 28px));z-index:95;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%);border:1px solid rgba(255,255,255,.7);border-radius:22px;padding:20px 20px 16px;text-align:center;color:#111114;box-shadow:0 18px 44px rgba(17,17,20,.22)}
.install-card[hidden]{display:none}
.install-x{position:absolute;top:8px;right:8px;width:30px;height:30px;border:0;border-radius:999px;background:rgba(17,17,20,.06);color:#111114;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.install-x svg{width:14px;height:14px}
.install-icon{width:56px;height:56px;border-radius:13px}
.install-card-title{font-size:16.5px;font-weight:700;line-height:1.3;margin:10px 0 12px}
.install-step{display:flex;align-items:center;gap:10px;text-align:left;font-size:15px;font-weight:550;margin:9px 0;color:#111114}
.install-glyph{width:22px;height:22px;flex:none;color:#A7192F}
.trafficrow{display:flex;justify-content:center;margin:14px 0 2px}
.traffic-chip{display:inline-flex;align-items:center;gap:8px;appearance:none;-webkit-appearance:none;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(14px) saturate(1.1);backdrop-filter:blur(14px) saturate(1.1);border:1px solid rgba(17,17,20,.22);border-radius:999px;padding:9px 16px;cursor:pointer;color:var(--muted);font-family:inherit;font-size:12.5px;font-weight:700;letter-spacing:.06em;line-height:1.3;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 8px rgba(60,58,52,.10);transition:background .18s,transform .18s,border-color .18s}
.traffic-chip b{color:var(--silver);font-weight:800}
.traffic-chip:active{transform:scale(.97)}
.traffic-chip:focus-visible{outline:3px solid var(--red);outline-offset:4px}
@media(prefers-reduced-motion:reduce){.traffic-chip{transition:none}}
@media(prefers-reduced-transparency:reduce){.traffic-chip{background:#fff;backdrop-filter:none;-webkit-backdrop-filter:none}}
.traffic-card{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(342px,calc(100vw - 28px));z-index:95;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%);border:1px solid rgba(255,255,255,.7);border-radius:22px;padding:20px 20px 16px;text-align:center;color:#111114;box-shadow:0 18px 44px rgba(17,17,20,.22)}
.traffic-card[hidden]{display:none}
.traffic-kicker{font-size:11px;letter-spacing:.18em;color:var(--red);font-weight:800;margin:2px 0 6px}
.traffic-big{font-family:BarlowCondensed,Impact,sans-serif;font-size:46px;font-weight:600;line-height:1;margin:0}
.traffic-biglabel{font-size:14px;color:var(--muted);font-weight:600;margin:5px 0 12px}
.traffic-line{font-size:14.5px;line-height:1.45;margin:9px 0;color:#111114;text-align:left}
.traffic-source{font-size:12px;color:var(--muted);line-height:1.45;margin:14px 0 2px;text-align:left}
.popwrap{position:fixed;inset:0;z-index:120;background:rgba(17,17,20,.38);display:flex;align-items:center;justify-content:center;padding:16px}
.popwrap[hidden]{display:none}
.popcard{position:relative;width:min(380px,100%);max-height:calc(100vh - 40px);overflow-y:auto;background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%);border:1px solid rgba(255,255,255,.7);border-radius:22px;padding:24px 22px 18px;color:#111114;box-shadow:0 18px 44px rgba(17,17,20,.25);text-align:center}
@media(prefers-reduced-transparency:reduce){.popcard{background:#fff;backdrop-filter:none;-webkit-backdrop-filter:none}}
.popstep[hidden]{display:none}
.pop-title{font-size:21px;font-weight:800;line-height:1.25;margin:0 0 8px}
.pop-copy{font-size:14.5px;color:var(--muted);line-height:1.5;margin:0 0 14px}
.pop-btn{width:100%;margin:6px 0;border:none;cursor:pointer;font-family:inherit}
.pop-alt{background:var(--panel2);border:1px solid var(--line);color:var(--silver)}
.pop-dismiss{display:block;margin:12px auto 2px;background:none;border:none;color:var(--muted);font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit;text-decoration:underline;padding:4px 8px}
.pop-label{display:block;text-align:left;font-size:13.5px;font-weight:700;margin:10px 0 0}
.pop-input{display:block;width:100%;margin-top:6px;min-height:50px;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--silver);font-size:16px;font-weight:600;padding:12px 14px;outline:none;font-family:inherit}
.pop-input:focus{border-color:var(--red);box-shadow:0 0 0 3px rgba(167,25,47,.18)}
.pop-status{font-size:14px;color:var(--muted);margin:10px 0 0;min-height:20px}
.pop-status:empty{min-height:0;margin:0}
.pop-offer{border-top:1px solid var(--line);padding:14px 0 4px;margin-top:8px}
.pop-offer-title{font-size:16.5px;font-weight:800;margin:0 0 4px}
</style>`;
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#FAF7F2"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Jamaal Treasures"><title>Florida Events, Concerts &amp; Nightlife | Event Radar</title><meta name="description" content="Find your next night out. Concerts, festivals, mixers and cultural events across Florida, curated by Jamaal Treasures."><link rel="canonical" href="https://jamaaltreasures.com/events"><meta property="og:title" content="Florida Events, Concerts &amp; Nightlife | Event Radar"><meta name="twitter:title" content="Florida Events, Concerts &amp; Nightlife | Event Radar"><meta property="og:description" content="Find your next night out. Florida concerts, festivals, nightlife and cultural events."><link rel="icon" href="/assets/jamaal-key.svg">${schemaTag(activeEvents.map(detailSchema).filter(Boolean))}<link rel="stylesheet" href="/brand.css?v=20261009key"></head><body>${glassDefs}${body}</body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=60'}});

}


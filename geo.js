/* Real geography only; incident information is always local simulation data. */
const publicPlaces=[
 ['LS28 5DH','Farsley community hub and library, Old Road, Farsley, Leeds'],
 ['LS28 7TY','Pudsey community hub and library, Church Lane, Pudsey, Leeds'],
 ['LS13 3ND','Bramley community hub and library, Hough Lane, Bramley, Leeds'],
 ['LS12 1UQ','Armley community hub, 2 Stocks Hill, Leeds'],
 ['LS18 5BL','Horsforth community hub and library, Town Street, Horsforth, Leeds'],
 ['LS16 7RX','Holt Park Library, Holt Dale Approach, Cookridge, Leeds'],
 ['LS5 3PR','Hawksworth community hub, 6 Broadway, Hawksworth Wood, Leeds'],
 ['LS1 3AB','Leeds City Library, Municipal Buildings, Calverley Street, Leeds'],
 ['LS15 8DT','Crossgates Library, Crossgates Shopping Centre, Leeds']
];
const geoCache=new Map(), addressCache=new Map(), geoPending=new Map(), addressPending=new Map();
let activeMap=null, savedMapView=null;
async function geoFetch(url){const controller=new AbortController();const t=setTimeout(()=>controller.abort(),8500);try{const res=await fetch(url,{signal:controller.signal});if(res.status===404)return null;if(!res.ok)throw Error('Lookup unavailable');return await res.json()}finally{clearTimeout(t)}}
function postcodeGeo(pc){if(geoCache.has(pc))return Promise.resolve(geoCache.get(pc));if(geoPending.has(pc))return geoPending.get(pc);const path=pc.includes(' ')?'postcodes/':'outcodes/';const job=geoFetch('https://api.postcodes.io/'+path+encodeURIComponent(pc)).then(d=>{const x=d?.result;const result=x&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)?{lat:x.latitude,lon:x.longitude,area:[x.admin_district,x.parish].flat().filter(v=>v&&v!=='Unparished').filter((v,i,a)=>a.indexOf(v)===i).join(' / ')}:null;geoCache.set(pc,result);return result}).finally(()=>geoPending.delete(pc));geoPending.set(pc,job);return job}
function placeMatch(postcode,pc){const n=normalPC(postcode);return !!n&&(pc.includes(' ')?n===pc:district(n)===pc)}
function builtInAddresses(pc){return publicPlaces.filter(([p])=>placeMatch(p,pc)).map(([p,a])=>a+', '+p)}
function addressResults(pc){return [...new Set([...builtInAddresses(pc),...(addressCache.get(pc)||[])])]}
// Nearby road names are suggestions, not a postcode-to-property register.
const addressSort=(a,b)=>a.localeCompare(b,'en-GB',{numeric:true,sensitivity:'base'});
const streetCache=new Map(), streetPending=new Map();
async function nearbyRoads(g){
 const q=`[out:json][timeout:7];way(around:450,${g.lat},${g.lon})["highway"~"^(residential|living_street|unclassified|tertiary|secondary|primary|service|pedestrian|road)$"]["name"];out tags;`;
 const d=await geoFetch('https://overpass.private.coffee/api/interpreter?'+new URLSearchParams({data:q}));
 if(!Array.isArray(d?.elements)||d.remark)throw Error('Street lookup unavailable');
 return d.elements.map(e=>e.tags?.name).filter(Boolean);
}
async function nearbyPhoton(g){
 const params=new URLSearchParams({lat:g.lat,lon:g.lon,radius:'0.45',limit:'20',lang:'en',layer:'street'});
 const d=await geoFetch('https://photon.komoot.io/reverse?'+params);
 if(!Array.isArray(d?.features))throw Error('Street lookup unavailable');
 return d.features.flatMap(f=>{const p=f.properties||{};if(p.countrycode&&p.countrycode.toUpperCase()!=='GB')return [];return [p.street||((p.type==='street'||p.osm_key==='highway')?p.name:'')].filter(Boolean)});
}
function loadNearbyStreets(pc){
 if(streetCache.has(pc))return Promise.resolve(streetCache.get(pc));
 if(streetPending.has(pc))return streetPending.get(pc);
 const job=(async()=>{
  if(!pc.includes(' '))return {streets:[],message:'Enter a full postcode to find nearby streets.'};
  let g;try{g=await postcodeGeo(pc)}catch{return {streets:[],message:'Postcode service unavailable. You can still enter a street and select a house number.'}};
  if(!g)return {streets:[],message:'Postcode not found. Check it, or use an assigned training address.'};
  let roads=[];try{roads=await nearbyRoads(g)}catch{};
  if(!roads.length){try{roads=await nearbyPhoton(g)}catch{}};
  const streets=[...new Set(roads.map(x=>String(x).trim()).filter(Boolean))].sort(addressSort);
  const result={streets,message:streets.length?'Select your street from the nearby suggestions. Check that it matches your postcode.':'No street suggestions available. Enter just your street name and choose a house number.'};
  if(streets.length)streetCache.set(pc,result);return result;
 })().finally(()=>streetPending.delete(pc));streetPending.set(pc,job);return job;
}
function addressPicker(pc,mode,current=''){
 const id=mode==='map'?'mapaddress':'address';
 const places=builtInAddresses(pc);const carried=current&&current!=='other'&&!places.includes(current)?current:'';
 const direct=[...new Set([...places,...(carried?[carried]:[])])];
 return `<div data-address-picker="${mode}" data-pc="${esc(pc)}" class="field" style="margin-top:16px">
 <input type="hidden" id="${id}" ${mode==='report'?'name="address"':''} value="${esc(current==='other'?'':current)}">
 <p><strong>Find your address</strong></p>
 <p class="muted">Choose your street and house number. Use your own address only with staff permission, or use an assigned practice address.</p>
 ${direct.length?`<div class="field"><label for="${mode}known">Previously selected or mapped public address (optional)</label><select id="${mode}known" data-picker-field="known"><option value="">Choose street and house number instead</option>${direct.map(a=>`<option value="${esc(a)}" ${a===current?'selected':''}>${esc(a)}${a===carried?' (not verified)':''}</option>`).join('')}</select></div>`:''}
 <div data-picker-builder class="${current&&direct.includes(current)?'hidden':''}">
 <div class="field"><label for="${mode}street">Select your street</label><select id="${mode}street" data-picker-field="street"><option value="">Choose a street</option><option value="__manual__">My street is not listed / enter street name</option></select></div>
 <p class="muted" data-picker-status role="status">${pc.includes(' ')?'Finding nearby streets…':'Enter a full postcode for street suggestions.'}</p>
 <button type="button" class="btn secondary" data-picker-retry>Try street search again</button>
 <div class="field hidden" data-picker-manual><label for="${mode}manual">Enter your street name</label><input id="${mode}manual" data-picker-field="manual" autocomplete="off" placeholder="Street name"></div>
 <div class="field" style="margin-top:12px"><label for="${mode}number">Select your house number</label><select id="${mode}number" data-picker-field="number"><option value="">Choose a house number</option>${Array.from({length:200},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}<option value="__manual__">Other number, flat or house name</option><option value="__none__">No house number / street location</option></select></div>
 <div class="field hidden" data-picker-extra><label for="${mode}extra">House number, flat or house name</label><input id="${mode}extra" data-picker-field="extra" autocomplete="off" placeholder="e.g. 12A or Flat 2"></div>
 </div><p data-picker-preview role="status" class="muted">${current&&current!=='other'?'Selected: '+esc(current):'Your selected address will appear here.'}</p>
 <p class="muted">Street names are nearby suggestions from © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. House numbers are not verified. Exact addresses are not saved in practice reports.</p></div>`;
}
function pickerValue(host,field){return host.querySelector('[data-picker-field="'+field+'"]')?.value||''}
function syncPicker(host){
 const known=pickerValue(host,'known'), streetChoice=pickerValue(host,'street'), numberChoice=pickerValue(host,'number');
 host.querySelector('[data-picker-builder]').classList.toggle('hidden',!!known);
 host.querySelector('[data-picker-manual]').classList.toggle('hidden',streetChoice!=='__manual__');
 host.querySelector('[data-picker-extra]').classList.toggle('hidden',numberChoice!=='__manual__');
 const street=streetChoice==='__manual__'?pickerValue(host,'manual').trim():streetChoice;
 const number=numberChoice==='__manual__'?pickerValue(host,'extra').trim():numberChoice==='__none__'?'':numberChoice;
 const complete=!!street&&!!numberChoice&&(numberChoice!=='__manual__'||!!number);
 const address=known||(complete?[number,street].filter(Boolean).join(' ')+', '+host.dataset.pc:'');
 host.querySelector('input[type="hidden"]').value=address;
 host.querySelector('[data-picker-preview]').textContent=address?'Selected: '+address+(known?'':' (not verified)'):'Your selected address will appear here.';
 if(host.dataset.addressPicker==='map'){state.chosenAddress=address;state.addressPC=host.dataset.pc;}
 else if(state.report){state.report.address=address;state.report.other='';}
}
async function refreshPicker(host){
 const pc=host.dataset.pc, select=host.querySelector('[data-picker-field="street"]'), status=host.querySelector('[data-picker-status]');
 const retry=host.querySelector('[data-picker-retry]');retry.disabled=true;status.textContent='Finding nearby streets…';
 const result=await loadNearbyStreets(pc);
 if(!host.isConnected)return;
 const previous=select.value;const streets=[...result.streets];if(previous&&previous!=='__manual__'&&!streets.includes(previous))streets.push(previous);
 select.innerHTML='<option value="">Choose a street</option>'+streets.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')+'<option value="__manual__">My street is not listed / enter street name</option>';
 select.value=previous||(!streets.length?'__manual__':'');status.textContent=result.message;retry.disabled=false;syncPicker(host);
}
function mountAddressPicker(){const host=document.querySelector('[data-address-picker]');if(!host)return;host.addEventListener('change',e=>{if(e.target.matches('[data-picker-field]'))syncPicker(host)});host.addEventListener('input',e=>{if(e.target.matches('input[data-picker-field]'))syncPicker(host)});host.querySelector('[data-picker-retry]').addEventListener('click',()=>refreshPicker(host));syncPicker(host);refreshPicker(host)}
function removeRealMap(){if(activeMap){activeMap.remove();activeMap=null}}
async function mountRealMap(){const host=$('#realmap');if(!host)return;const pc=state.postcode,k=state.service;const note=$('#geomessage');const list=db.incidents.filter(i=>i.service===k&&matches(i,pc));try{const g=await postcodeGeo(pc);if($('#realmap')!==host)return;if(!g){note.textContent='Postcode not found or has no map coordinates. Check the postcode. Any incident results below are training data only.';host.textContent='No real map available for this postcode.';return}if(location.protocol==='file:'){showMapUnavailable(host,g,'Open this app through a local web server or your Render website to display the street map.');note.textContent='Real postcode location'+(g.area?' · '+g.area:'')+'. Map preview requires a web address; incident results are simulated.';return}if(!window.L)throw Error('Map library unavailable');host.textContent='';note.textContent='Real postcode location'+(g.area?' · '+g.area:'')+'. Incident markers are illustrative only, not actual fault locations.';const initialZoom=pc.includes(' ')?16:13;const key=k+'|'+pc;const view=savedMapView?.key===key?savedMapView:null;const map=L.map(host,{scrollWheelZoom:false}).setView(view?.center||[g.lat,g.lon],view?.zoom||initialZoom);activeMap=map;let loaded=false;L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'}).on('tileload',()=>{loaded=true}).on('tileerror',()=>{if(!loaded&&$('#realmap')===host){note.textContent='Map tiles are currently unavailable. Postcode location verified; incident results remain fictional.';if(!note.querySelector('a')){note.append(' ',realMapLink(g))}}}).addTo(map);L.circleMarker([g.lat,g.lon],{radius:6,color:'#fff',weight:2,fillColor:'#1777b8',fillOpacity:1}).addTo(map).bindTooltip('Searched postcode: '+pc);if(list.length){const color=list.every(i=>i.status==='Resolved')?'#347a4c':'#a51f42';L.circle([g.lat,g.lon],{radius:pc.includes(' ')?220:850,color,weight:2,dashArray:'6 5',fillOpacity:.13}).addTo(map).bindTooltip('Illustrative training area – not actual outage extent');const icon=L.divIcon({className:'geo-marker',html:'<span aria-hidden="true">'+(k==='power'?'⚡':k==='water'?'●':'!')+'</span>',iconSize:[36,36],iconAnchor:[18,42]});const marker=L.marker([g.lat,g.lon],{icon,title:'Simulated incident(s)',alt:'Simulated incident(s)'}).addTo(map);const popup=document.createElement('div');const heading=document.createElement('strong');heading.textContent='Training incidents · '+pc;popup.append(heading);for(const i of list){const b=document.createElement('button');b.type='button';b.className='geo-popup-button';b.textContent=i.type+' – '+i.status;b.onclick=()=>{state.selected=i.id;render()};popup.append(b)}marker.bindPopup(popup)}map.on('moveend zoomend',()=>{if(activeMap===map)savedMapView={key,center:map.getCenter(),zoom:map.getZoom()}})}catch{if($('#realmap')===host){note.textContent='Online map or postcode service is unavailable. Try again later. Practice incident details still work.';host.textContent='Real map unavailable while offline.'}}}

// Local file URLs do not provide the website referrer required by the tile service.
function realMapLink(g){const a=document.createElement('a');a.href='https://www.openstreetmap.org/?mlat='+encodeURIComponent(g.lat)+'&mlon='+encodeURIComponent(g.lon)+'#map=16/'+encodeURIComponent(g.lat)+'/'+encodeURIComponent(g.lon);a.target='_blank';a.rel='noopener noreferrer';a.textContent='View real location on OpenStreetMap';return a}
function showMapUnavailable(host,g,message){host.textContent='';const box=document.createElement('div');const p=document.createElement('p');p.textContent=message;box.append(p,realMapLink(g));host.append(box)}


/* Toms Kalender: Urlaubsplanung v11. U/ZA/FS/BS in Tagen, FZ in Dezimalstunden.
   BR-Mehrzeit wird gutgeschrieben, Freizeit genommen wird abgezogen.
   Bestehende PB140_WEB_V1-Daten bleiben kompatibel. */
  BR-Mehrzeit wird gutgeschrieben, Freizeit genommen wird abgezogen.
  Bestehende PB140_WEB_V1-Daten bleiben kompatibel. */
(()=>{'use strict';
const KEY='PB140_WEB_V1', $=id=>document.getElementById(id);
const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return d&&typeof d==='object'&&d.buchungen&&typeof d.buchungen==='object'?d:null}catch{return null}};
const decimal=n=>(n/60).toFixed(2).replace('.',',')+' Std.';
const parseNum=(value,max,half=false)=>{const s=String(value).trim().replace(',','.');if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)&&n>=0&&n<=max&&(!half||Number.isInteger(n*2))?n:null};
function init(){if($('tomsVacation')||!$('statTab'))return;
const box=document.createElement('div');box.id='tomsVacation';box.className='card';
box.innerHTML=`<h2>Urlaubsplanung und Freizeitkonto</h2><div class="row"><button type="button" id="uvPrev">◀</button><strong id="uvYear"></strong><button type="button" id="uvNext">▶</button></div>
<div class="uvFields">
<label for="uvU">Jahresurlaub (Tage)</label><input id="uvU" type="text" inputmode="decimal">
<label for="uvCarry">Übertrag aus Vorjahr (Tage)</label><input id="uvCarry" type="text" inputmode="decimal">
<label for="uvZA">ZA-Tage (Anspruch)</label><input id="uvZA" type="text" inputmode="decimal">
<label for="uvFS">Nachtfreischichten FS (Anspruch)</label><input id="uvFS" type="text" inputmode="decimal">
<label for="uvBS">Beschäftigungssicherung BS (Anspruch)</label><input id="uvBS" type="text" inputmode="decimal">
<label for="uvFZ">Freizeit-Anfangsguthaben FZ (Dezimalstunden)</label><input id="uvFZ" type="text" inputmode="decimal" placeholder="40,00">
</div><div id="uvResult" aria-live="polite"></div><button type="button" class="primary" id="uvSave">Jahreskonten speichern</button>
<p class="fine">BR-Mehrzeit und Freizeit genommen werden aus den Tagesbuchungen (HH:MM) übernommen und als Dezimalstunden angezeigt. Freizeitrest = Anfangsguthaben + BR-Mehrzeit − Freizeit genommen. Die Eingabe der Tagesbuchungen bleibt unverändert.</p><p id="uvStatus" class="muted" role="status" aria-live="polite"></p>`;
const style=document.createElement('style');style.textContent='#tomsVacation,#tomsVacation *{box-sizing:border-box}#tomsVacation .uvFields{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;margin:12px 0}#tomsVacation input{display:block;width:100%;max-width:100%;min-width:0}#tomsVacation .uvRow{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border,#ddd)}#tomsVacation .uvRow strong{text-align:right}';document.head.append(style);$('statTab').append(box);
let year=new Date().getFullYear();
const row=(a,b)=>{const el=document.createElement('div');el.className='uvRow';const l=document.createElement('span'),r=document.createElement('strong');l.textContent=a;r.textContent=b;el.append(l,r);return el};
function render(){
  const d=read();
  if(!d){
    $('uvStatus').textContent='Kalenderdaten nicht lesbar. Bitte Sicherung prüfen.';
    return;
  }

function init(){
  if($('tomsVacation')||!$('statTab'))return;

  const box=document.createElement('div');
  box.id='tomsVacation';
  box.className='card';

  box.innerHTML=`
    <h2>Urlaubsplanung und Freizeitkonto</h2>
    <div class="row">
      <button type="button" id="uvPrev">◀</button>
      <strong id="uvYear"></strong>
      <button type="button" id="uvNext">▶</button>
    </div>
    <div class="uvFields">
      <label for="uvU">Jahresurlaub (Tage)</label>
      <input id="uvU" type="text" inputmode="decimal">
      <label for="uvCarry">Übertrag aus Vorjahr (Tage)</label>
      <input id="uvCarry" type="text" inputmode="decimal">
      <label for="uvZA">ZA-Tage (Anspruch)</label>
      <input id="uvZA" type="text" inputmode="decimal">
      <label for="uvFS">Nachtfreischichten FS (Anspruch)</label>
      <input id="uvFS" type="text" inputmode="decimal">
      <label for="uvBS">Beschäftigungssicherung BS (Anspruch)</label>
      <input id="uvBS" type="text" inputmode="decimal">
      <label for="uvFZ">Freizeit-Anfangsguthaben FZ (Dezimalstunden)</label>
      <input id="uvFZ" type="text" inputmode="decimal" placeholder="40,00">
    </div>
    <div id="uvResult" aria-live="polite"></div>
    <button type="button" class="primary" id="uvSave">Jahreskonten speichern</button>
    <p class="fine">BR-Mehrzeit und Freizeit genommen werden aus den Tagesbuchungen (HH:MM) übernommen und als Dezimalstunden angezeigt. Freizeitrest = Anfangsguthaben + BR-Mehrzeit − Freizeit genommen. Die Eingabe der Tagesbuchungen bleibt unverändert.</p>
    <p id="uvStatus" class="muted" role="status" aria-live="polite"></p>
  `;

  const style=document.createElement('style');
  style.textContent='#tomsVacation,#tomsVacation *{box-sizing:border-box}#tomsVacation .uvFields{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;margin:12px 0}#tomsVacation input{display:block;width:100%;max-width:100%;min-width:0}#tomsVacation .uvRow{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border,#ddd)}#tomsVacation .uvRow strong{text-align:right}';
  document.head.append(style);
  $('statTab').append(box);
  const urlaub=d.einstellungen?.urlaub||{};

  let year=new Date().getFullYear();
  function freizeitRest(jahr){
    const c=urlaub[jahr]||{};
    const eintraege=Object.entries(d.buchungen)
      .filter(([k])=>k.startsWith(jahr+'-'));

  const row=(a,b)=>{
    const el=document.createElement('div');
    el.className='uvRow';
    const l=document.createElement('span');
    const r=document.createElement('strong');
    l.textContent=a;
    r.textContent=b;
    el.append(l,r);
    return el;
  };
    const br=eintraege.reduce((n,[,b])=>n+(Number(b?.brMinuten)||0),0);
    const genommen=eintraege.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);
    const anfang=Number(c.freizeitMinuten)||0;

  function render(){
    const d=read();
    if(!d){
      $('uvStatus').textContent='Kalenderdaten nicht lesbar. Bitte Sicherung prüfen.';
      return;
    }
    return anfang+br-genommen;
  }

    const c=d.einstellungen?.urlaub?.[year]||{};
    $('uvYear').textContent=String(year);
  let c=urlaub[year]||{};

    for(const [id,n] of [
      ['uvU',c.anspruch],
      ['uvCarry',c.uebertrag],
      ['uvZA',c.konten?.R35],
      ['uvFS',c.konten?.NF],
      ['uvBS',c.konten?.BS]
    ]){
      $(id).value=String(n??0).replace('.',',');
    }
  // Ab 2027 wird der Freizeitrest des Vorjahres übernommen,
  // sofern für das Jahr noch kein eigener Anfangsbestand gespeichert ist.
  if(year>=2027 && c.freizeitMinuten==null){
    const vorjahr=freizeitRest(year-1);
    c={...c,freizeitMinuten:vorjahr};
    urlaub[year]=c;
    d.einstellungen.urlaub=urlaub;
    localStorage.setItem(KEY,JSON.stringify(d));
  }

    $('uvFZ').value=((Number(c.freizeitMinuten)||0)/60).toFixed(2).replace('.',',');
  $('uvYear').textContent=String(year);

    const entries=Object.entries(d.buchungen)
      .filter(([k])=>k.startsWith(year+'-'));
  for(const [id,n] of [
    ['uvU',c.anspruch],
    ['uvCarry',c.uebertrag],
    ['uvZA',c.konten?.R35],
    ['uvFS',c.konten?.NF],
    ['uvBS',c.konten?.BS]
  ]){
    $(id).value=String(n??0).replace('.',',');
  }

    const count=code=>entries.filter(([,b])=>b?.art===code).length;
    const out=$('uvResult');
    out.replaceChildren();
  $('uvFZ').value=((Number(c.freizeitMinuten)||0)/60)
    .toFixed(2).replace('.',',');

    for(const [name,amount,code] of [
      ['Urlaub',(Number(c.anspruch)||0)+(Number(c.uebertrag)||0),'U'],
      ['ZA-Tage',Number(c.konten?.R35)||0,'R35'],
      ['Nachtfreischichten FS',Number(c.konten?.NF)||0,'NF'],
      ['Beschäftigungssicherung BS',Number(c.konten?.BS)||0,'BS']
    ]){
      out.append(
        row(name+' gebucht',count(code)+' Tage'),
        row(name+' verbleibend',(amount-count(code))+' Tage')
      );
    }
  const entries=Object.entries(d.buchungen)
    .filter(([k])=>k.startsWith(year+'-'));

    const br=entries.reduce((n,[,b])=>n+(Number(b?.brMinuten)||0),0);
    const taken=entries.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);
    const initial=Number(c.freizeitMinuten)||0;
  const count=code=>entries.filter(([,b])=>b?.art===code).length;
  const out=$('uvResult');
  out.replaceChildren();

  for(const [name,amount,code] of [
    ['Urlaub',(Number(c.anspruch)||0)+(Number(c.uebertrag)||0),'U'],
    ['ZA-Tage',Number(c.konten?.R35)||0,'R35'],
    ['Nachtfreischichten FS',Number(c.konten?.NF)||0,'NF'],
    ['Beschäftigungssicherung BS',Number(c.konten?.BS)||0,'BS']
  ]){
out.append(
      row('Freizeit-Anfangsguthaben',decimal(initial)),
      row('BR-Mehrzeit gutgeschrieben',decimal(br)),
      row('Freizeit genommen',decimal(taken)),
      row('Freizeit verbleibend',decimal(initial+br-taken))
      row(name+' gebucht',count(code)+' Tage'),
      row(name+' verbleibend',(amount-count(code))+' Tage')
);
}

  function syncUrlaubJahr(){
    setTimeout(()=>{
      window.dispatchEvent(new CustomEvent('urlaubJahrGeaendert',{detail:year}));
    },50);
  }

  $('uvPrev').onclick=()=>{
    year--;
    render();
    syncUrlaubJahr();
  };

  $('uvNext').onclick=()=>{
    year++;
    render();
    syncUrlaubJahr();
  };

  $('uvSave').onclick=()=>{
    const ids=['uvU','uvCarry','uvZA','uvFS','uvBS'];
    const days=ids.map(id=>parseNum($(id).value,366,true));
    const hours=parseNum($('uvFZ').value,100000);

    if(days.some(n=>n===null)||hours===null){
      $('uvStatus').textContent='Tage als ganze oder halbe Tage, Freizeit in Dezimalstunden eingeben, z. B. 40,00.';
      return;
    }

    const d=read();
    if(!d){
      $('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';
      return;
    }

    d.einstellungen=d.einstellungen||{};
    d.einstellungen.urlaub=d.einstellungen.urlaub||{};
    const old=d.einstellungen.urlaub[year]||{};

    d.einstellungen.urlaub[year]={
      ...old,
      anspruch:days[0],
      uebertrag:days[1],
      konten:{...old.konten,R35:days[2],NF:days[3],BS:days[4]},
      freizeitMinuten:Math.round(hours*60)
    };

    try{
      localStorage.setItem(KEY,JSON.stringify(d));
      render();
      $('uvStatus').textContent='Gespeichert. Bitte den Supabase-Synchronisierungsstatus kontrollieren.';
    }catch(e){
      $('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message;
    }
  };

  document.querySelector('[data-tab="statTab"]')?.addEventListener('click',render);
  window.addEventListener('storage',e=>{
    if(e.key===KEY)render();
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)render();
  });

  render();
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',init,{once:true});
}else{
  init();
  const br=entries.reduce((n,[,b])=>n+(Number(b?.brMinuten)||0),0);
  const taken=entries.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);
  const initial=Number(c.freizeitMinuten)||0;

  out.append(
    row('Freizeit-Anfangsguthaben',decimal(initial)),
    row('BR-Mehrzeit gutgeschrieben',decimal(br)),
    row('Freizeit genommen',decimal(taken)),
    row('Freizeit verbleibend',decimal(initial+br-taken))
  );
}const c=d.einstellungen?.urlaub?.[year]||{};$('uvYear').textContent=String(year);
function render(){const d=read();if(!d){$('uvStatus').textContent='Kalenderdaten nicht lesbar. Bitte Sicherung prüfen.';return}const c=d.einstellungen?.urlaub?.[year]||{};$('uvYear').textContent=String(year);
for(const [id,n] of [['uvU',c.anspruch],['uvCarry',c.uebertrag],['uvZA',c.konten?.R35],['uvFS',c.konten?.NF],['uvBS',c.konten?.BS]])$(id).value=String(n??0).replace('.',',');
$('uvFZ').value=((Number(c.freizeitMinuten)||0)/60).toFixed(2).replace('.',',');
const entries=Object.entries(d.buchungen).filter(([k])=>k.startsWith(year+'-'));const count=code=>entries.filter(([,b])=>b?.art===code).length;const out=$('uvResult');out.replaceChildren();
for(const [name,amount,code] of [['Urlaub',(Number(c.anspruch)||0)+(Number(c.uebertrag)||0),'U'],['ZA-Tage',Number(c.konten?.R35)||0,'R35'],['Nachtfreischichten FS',Number(c.konten?.NF)||0,'NF'],['Beschäftigungssicherung BS',Number(c.konten?.BS)||0,'BS']])out.append(row(name+' gebucht',count(code)+' Tage'),row(name+' verbleibend',(amount-count(code))+' Tage'));
const br=entries.reduce((n,[,b])=>n+(Number(b?.brMinuten)||0),0);const taken=entries.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);const initial=Number(c.freizeitMinuten)||0;
out.append(row('Freizeit-Anfangsguthaben',decimal(initial)),row('BR-Mehrzeit gutgeschrieben',decimal(br)),row('Freizeit genommen',decimal(taken)),row('Freizeit verbleibend',decimal(initial+br-taken)));
}
$('uvPrev').onclick=()=>{
function syncUrlaubJahr() {
setTimeout(() => {
window.dispatchEvent(
@@ -119,15 +43,26 @@
$('uvPrev').onclick = () => {
year--;
render();
  setTimeout(()=>{
    document.getElementById('statYear') &&
    document.getElementById('statYear').textContent !== String(year) &&
    document.getElementById('statNext') &&
    document.getElementById('statPrev') &&
    window.dispatchEvent(new CustomEvent('urlaubJahrGeaendert',{detail:year}));
  },50);
syncUrlaubJahr();
};

$('uvNext').onclick=()=>{
$('uvNext').onclick = () => {
year++;
render();
  setTimeout(()=>{
    window.dispatchEvent(new CustomEvent('urlaubJahrGeaendert',{detail:year}));
  },50);
syncUrlaubJahr();
};
$('uvSave').onclick=()=>{const ids=['uvU','uvCarry','uvZA','uvFS','uvBS'];const days=ids.map(id=>parseNum($(id).value,366,true));const hours=parseNum($('uvFZ').value,100000);if(days.some(n=>n===null)||hours===null){$('uvStatus').textContent='Tage als ganze oder halbe Tage, Freizeit in Dezimalstunden eingeben, z. B. 40,00.';return}const d=read();if(!d){$('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';return}d.einstellungen=d.einstellungen||{};d.einstellungen.urlaub=d.einstellungen.urlaub||{};const old=d.einstellungen.urlaub[year]||{};d.einstellungen.urlaub[year]={...old,anspruch:days[0],uebertrag:days[1],konten:{...old.konten,R35:days[2],NF:days[3],BS:days[4]},freizeitMinuten:Math.round(hours*60)};try{localStorage.setItem(KEY,JSON.stringify(d));render();$('uvStatus').textContent='Gespeichert. Bitte den Supabase-Synchronisierungsstatus kontrollieren.'}catch(e){$('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message}};
document.querySelector('[data-tab="statTab"]')?.addEventListener('click',render);window.addEventListener('storage',e=>{if(e.key===KEY)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});render();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

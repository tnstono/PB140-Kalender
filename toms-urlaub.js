/* Toms Kalender: Urlaubsplanung v11. U/ZA/FS/BS in Tagen, FZ in Dezimalstunden.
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
const style=document.createElement('style');
style.textContent=`
#tomsVacation,
#tomsVacation *{
  box-sizing:border-box;
}

#tomsVacation{
  background:#175b37;
  padding:10px;
  border-radius:10px;
}

#tomsVacation h2{
  background:#398653;
  color:#ffffff;
  padding:10px 12px;
  border-radius:8px;
  font-size:17px;
}

#tomsVacation .uvFields{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  gap:7px;
  margin:12px 0;
  color:#ffffff;
}

#tomsVacation input{
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  background:#ffffff;
}

#tomsVacation .uvRow{
  display:flex;
  justify-content:space-between;
  gap:10px;
  padding:12px 10px;
  margin:5px 0;
  background:#dcefe2;
  color:#175b37;
  border:1px solid #b8d5c1;
  border-radius:8px;
  font-size:14px;
}

#tomsVacation .uvRow span{
  color:#175b37;
}

#tomsVacation .uvRow strong{
  text-align:right;
  color:#175b37;
  font-weight:800;
}
`;
document.head.append(style);
$('statTab').append(box);
let year=new Date().getFullYear();
              
const row=(a,b)=>{const el=document.createElement('div');el.className='uvRow';const l=document.createElement('span'),r=document.createElement('strong');l.textContent=a;r.textContent=b;el.append(l,r);return el};
function render(){
   console.log('RENDER FZ:', $('uvFZ')?.value);
  const d=read();
  if(!d){
    $('uvStatus').textContent='Kalenderdaten nicht lesbar. Bitte Sicherung prüfen.';
    return;
  }

  const urlaub=d.einstellungen?.urlaub||{};

  function freizeitAnfang(jahr){
    if(jahr<=2026){
      return Number(urlaub[jahr]?.freizeitMinuten)||0;
    }
    return freizeitRest(jahr-1);
  }

  function freizeitRest(jahr){
    const entries=Object.entries(d.buchungen)
      .filter(([k])=>k.startsWith(jahr+'-'));

    const br=entries.reduce(
      (n,[,b])=>n+(Number(b?.brMinuten)||0),0
    );

    const taken=entries.reduce(
      (n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0
    );

    return freizeitAnfang(jahr)+br-taken;
  }

  const c={
    ...(urlaub[year]||{}),
    freizeitMinuten:freizeitAnfang(year)
  };

  $('uvYear').textContent=String(year);

  for(const [id,n] of [
    ['uvU',c.anspruch],
    ['uvCarry',c.uebertrag],
    ['uvZA',c.konten?.R35],
    ['uvFS',c.konten?.NF],
    ['uvBS',c.konten?.BS]
  ]){
    $(id).value=String(n??0).replace('.',',');
  }

  $('uvFZ').value=(c.freizeitMinuten/60).toFixed(2).replace('.',',');

  const entries=Object.entries(d.buchungen)
    .filter(([k])=>k.startsWith(year+'-'));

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
      row(name+' gebucht',count(code)+' Tage'),
      row(name+' verbleibend',(amount-count(code))+' Tage')
    );
  }

  const br=entries.reduce(
    (n,[,b])=>n+(Number(b?.brMinuten)||0),0
  );

  const taken=entries.reduce(
    (n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0
  );

  const initial=freizeitAnfang(year);

const fz=document.createElement('div');
fz.append(
  row('Freizeit-Anfangsguthaben',decimal(initial)),
  row('BR-Mehrzeit gutgeschrieben',decimal(br)),
  row('Freizeit genommen',decimal(taken)),
  row('Freizeit verbleibend',decimal(initial+br-taken))
);
out.appendChild(fz);
}
function syncUrlaubJahr() {
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('urlaubJahrGeaendert',{detail:year}));
  },50);
}
$('uvPrev').onclick=()=>{year--;render();syncUrlaubJahr()};
$('uvNext').onclick=()=>{year++;render();syncUrlaubJahr()};
$('uvSave').onclick=()=>{const ids=['uvU','uvCarry','uvZA','uvFS','uvBS'];const days=ids.map(id=>parseNum($(id).value,366,true));const hours=parseNum($('uvFZ').value,100000);if(days.some(n=>n===null)||hours===null){$('uvStatus').textContent='Tage als ganze oder halbe Tage, Freizeit in Dezimalstunden eingeben, z. B. 40,00.';return}const d=read();if(!d){$('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';return}d.einstellungen=d.einstellungen||{};d.einstellungen.urlaub=d.einstellungen.urlaub||{};const old=d.einstellungen.urlaub[year]||{};d.einstellungen.urlaub[year]={...old,anspruch:days[0],uebertrag:days[1],konten:{...old.konten,R35:days[2],NF:days[3],BS:days[4]},freizeitMinuten:Math.round(hours*60)};try{localStorage.setItem(KEY,JSON.stringify(d));render();$('uvStatus').textContent='Gespeichert. Bitte den Supabase-Synchronisierungsstatus kontrollieren.'}catch(e){$('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message}};
document.querySelector('[data-tab="statTab"]')?.addEventListener('click',render);window.addEventListener('storage',e=>{if(e.key===KEY)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});render();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

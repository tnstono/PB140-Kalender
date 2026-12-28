/* Toms Kalender: Urlaubsplanung v6, Freizeit in Dezimalstunden.
   Bestehende PB140_WEB_V1-Daten und Minutenwerte bleiben kompatibel. */
(()=>{
'use strict';
const KEY='PB140_WEB_V1';
const $=id=>document.getElementById(id);
const load=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return d&&typeof d==='object'&&d.buchungen&&typeof d.buchungen==='object'?d:null;}catch{return null;}};
const fmt=n=>Number(n).toFixed(2).replace('.',',')+' Std.';
const validDays=s=>{const n=Number(String(s).replace(',','.'));return String(s).trim()!==''&&Number.isFinite(n)&&n>=0&&n<=366&&Math.round(n*2)===n*2?n:null;};
const validHours=s=>{const t=String(s).trim().replace(',','.');if(!/^\d+(?:\.\d{1,2})?$/.test(t))return null;const n=Number(t);return Number.isFinite(n)&&n>=0&&n<=100000?n:null;};
function init(){
if($('tomsVacation')||!$('statTab'))return;
const panel=document.createElement('div');panel.id='tomsVacation';panel.className='card';
panel.innerHTML=`<h2>Urlaubsplanung</h2>
<div class="row"><button type="button" id="uvPrev" aria-label="Vorjahr">◀</button><strong id="uvYear"></strong><button type="button" id="uvNext" aria-label="Folgejahr">▶</button></div>
<div class="uvFields">
<label for="uvU">Jahresurlaub (Tage)</label><input id="uvU" type="number" min="0" max="366" step="0.5">
<label for="uvCarry">Übertrag aus Vorjahr (Tage)</label><input id="uvCarry" type="number" min="0" max="366" step="0.5">
<label for="uvZA">ZA-Tage (Anspruch)</label><input id="uvZA" type="number" min="0" max="366" step="0.5">
<label for="uvFS">Nachtfreischichten FS (Anspruch)</label><input id="uvFS" type="number" min="0" max="366" step="0.5">
<label for="uvBS">Beschäftigungssicherung BS (Anspruch)</label><input id="uvBS" type="number" min="0" max="366" step="0.5">
<label for="uvFZ">Freizeitguthaben FZ (Dezimalstunden)</label><input id="uvFZ" type="text" inputmode="decimal" placeholder="40,00">
</div><div id="uvResult"></div>
<button type="button" class="primary" id="uvSave">Jahreskonten speichern</button>
<p class="fine">Freizeit wird in Dezimalstunden eingegeben und angezeigt. Die bestehenden Freizeitbuchungen werden weiterhin aus ihren gespeicherten Minutenwerten ausgewertet. Die Tagesbuchungs-Eingabe wird durch dieses Modul nicht geändert.</p>
<p id="uvStatus" class="muted" role="status" aria-live="polite"></p>`;
const style=document.createElement('style');style.textContent='#tomsVacation,#tomsVacation *{box-sizing:border-box}#tomsVacation .uvFields{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:12px 0}#tomsVacation input{width:100%;min-width:0;max-width:100%}#tomsVacation .uvRow{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid var(--border,#ddd);padding:8px 0}#tomsVacation .uvRow strong{text-align:right}';document.head.append(style);
$('statTab').append(panel);
let year=new Date().getFullYear();
const row=(label,value)=>{const r=document.createElement('div');r.className='uvRow';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;r.append(a,b);return r;};
function render(){
const d=load();if(!d){$('uvStatus').textContent='Kalenderdaten konnten nicht gelesen werden.';return;}
const c=d.einstellungen?.urlaub?.[year]||{};
$('uvYear').textContent=String(year);
for(const [id,value] of [['uvU',c.anspruch],['uvCarry',c.uebertrag],['uvZA',c.konten?.R35],['uvFS',c.konten?.NF],['uvBS',c.konten?.BS]])$(id).value=value??0;
$('uvFZ').value=(Number(c.freizeitMinuten)||0)/60;
$('uvFZ').value=Number($('uvFZ').value).toFixed(2).replace('.',',');
const entries=Object.entries(d.buchungen).filter(([k])=>k.startsWith(year+'-'));
const count=code=>entries.filter(([,b])=>b?.art===code).length;
const out=$('uvResult');out.replaceChildren();
for(const [name,allowance,code] of [['Urlaub',(Number(c.anspruch)||0)+(Number(c.uebertrag)||0),'U'],['ZA-Tage',Number(c.konten?.R35)||0,'R35'],['Nachtfreischichten FS',Number(c.konten?.NF)||0,'NF'],['Beschäftigungssicherung BS',Number(c.konten?.BS)||0,'BS']]){
out.append(row(name+' gebucht',count(code)+' Tage'),row(name+' verbleibend',(allowance-count(code))+' Tage'));
}
const takenMinutes=entries.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);
const balanceMinutes=Number(c.freizeitMinuten)||0;
out.append(row('Freizeitguthaben FZ',fmt(balanceMinutes/60)),row('Freizeit genommen',fmt(takenMinutes/60)),row('Freizeit verbleibend',fmt((balanceMinutes-takenMinutes)/60)));
}
$('uvPrev').onclick=()=>{year--;render();};$('uvNext').onclick=()=>{year++;render();};
$('uvSave').onclick=()=>{
const dayIds=['uvU','uvCarry','uvZA','uvFS','uvBS'];const days=dayIds.map(id=>validDays($(id).value));const hours=validHours($('uvFZ').value);
if(days.some(v=>v===null)||hours===null){$('uvStatus').textContent='Tage als ganze oder halbe Tage, Freizeit als Dezimalstunden eingeben, z. B. 2,50 oder 40,00.';return;}
const d=load();if(!d){$('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';return;}
d.einstellungen=d.einstellungen||{};d.einstellungen.urlaub=d.einstellungen.urlaub||{};
const old=d.einstellungen.urlaub[year]||{};
d.einstellungen.urlaub[year]={...old,anspruch:days[0],uebertrag:days[1],konten:{...old.konten,R35:days[2],NF:days[3],BS:days[4]},freizeitMinuten:Math.round(hours*60)};
try{localStorage.setItem(KEY,JSON.stringify(d));render();$('uvStatus').textContent='Jahreskonten gespeichert. Bitte Synchronisierungsstatus prüfen.';}catch(e){$('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message;}
};
document.querySelector('[data-tab="statTab"]')?.addEventListener('click',render);
window.addEventListener('storage',e=>{if(e.key===KEY)render();});
render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

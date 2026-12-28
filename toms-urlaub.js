/* Toms Kalender: Urlaubsplanung v3. Bestehende Buchungen bleiben unveraendert. */
(()=>{'use strict';
const KEY='PB140_WEB_V1', $=id=>document.getElementById(id);
const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return d&&typeof d==='object'?d:{buchungen:{},termine:[],einstellungen:{}};}catch{return null;}};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
function init(){if($('tomsVacation')||!$('statTab'))return;
const box=document.createElement('div');box.id='tomsVacation';box.className='card';
box.innerHTML=`<h2>Urlaubsplanung</h2><p class="muted">Es zählen ausschließlich ausdrücklich mit U gebuchte Tage. Keine automatische Berechnung aus Montag bis Freitag.</p><div class="row"><button type="button" id="uvPrev" aria-label="Vorjahr">◀</button><strong id="uvYear"></strong><button type="button" id="uvNext" aria-label="Folgejahr">▶</button></div><div class="uv-fields"><div><label for="uvEntitlement">Jahresurlaub (Tage)</label><input id="uvEntitlement" type="number" min="0" max="366" step="0.5" inputmode="decimal"></div><div><label for="uvCarry">Übertrag aus Vorjahr (Tage)</label><input id="uvCarry" type="number" min="0" max="366" step="0.5" inputmode="decimal"></div></div><div id="uvSummary" aria-live="polite"></div><button type="button" class="primary" id="uvSave">Urlaubskonto speichern</button><p class="fine">Vergangene und zukünftige U-Buchungen werden getrennt angezeigt. Eine U-Buchung zählt als ein Urlaubstag. Die Eingaben werden im Kalender-Datensatz gespeichert.</p><p id="uvStatus" class="muted" role="status"></p>`;
const style=document.createElement('style');style.textContent=`#tomsVacation,#tomsVacation *{box-sizing:border-box}#tomsVacation .uv-fields{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}#tomsVacation input{display:block;width:100%;max-width:100%;min-width:0}#tomsVacation .uv-line{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--border,#ddd);padding:9px 0}#tomsVacation .uv-line strong{white-space:nowrap}`;document.head.append(style);
$('statTab').append(box);let yr=new Date().getFullYear();
const line=(label,value)=>{const r=document.createElement('div');r.className='uv-line';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;r.append(a,b);return r;};
function render(){const d=read();if(!d){$('uvStatus').textContent='Kalenderdaten konnten nicht gelesen werden.';return;}const conf=d.einstellungen?.urlaub?.[yr]||{};const entitlement=Number(conf.anspruch)||0,carry=Number(conf.uebertrag)||0;
$('uvYear').textContent=String(yr);$('uvEntitlement').value=conf.anspruch??0;$('uvCarry').value=conf.uebertrag??0;
const dates=Object.entries(d.buchungen||{}).filter(([k,b])=>k.startsWith(yr+'-')&&b&&b.art==='U').map(([k])=>k);const now=today();const used=dates.filter(k=>k<=now).length,planned=dates.filter(k=>k>now).length;
const s=$('uvSummary');s.replaceChildren(line('Jahresurlaub',entitlement+' Tage'),line('Übertrag',carry+' Tage'),line('Urlaub bis heute',used+' Tage'),line('Urlaub zukünftig',planned+' Tage'),line('Noch nicht mit U verplant',(entitlement+carry-used-planned)+' Tage'));
const heading=document.createElement('h3');heading.textContent='Weitere freie Tage und Buchungsarten';s.append(heading);
for(const [code,name] of [['R35','ZA-Tage'],['NF','Nachtfreischichten (FS)'],['BS','Beschäftigungssicherung (BS)'],['FR','Freizeit (FZ)']]){
  const entries=Object.entries(d.buchungen||{}).filter(([k,b])=>k.startsWith(yr+'-')&&b&&b.art===code).map(([k])=>k);
  const past=entries.filter(k=>k<=now).length, future=entries.filter(k=>k>now).length;
  s.append(line(name+' (bis heute)',past+' Tage'),line(name+' (geplant)',future+' Tage'),line(name+' (gesamt)',entries.length+' Tage'));
}
}
$('uvPrev').onclick=()=>{yr--;render();};$('uvNext').onclick=()=>{yr++;render();};
$('uvSave').onclick=()=>{const a=Number($('uvEntitlement').value),c=Number($('uvCarry').value);if(!$('uvEntitlement').value.trim()||!$('uvCarry').value.trim()||![a,c].every(n=>Number.isFinite(n)&&n>=0&&n<=366&&Math.round(n*2)===n*2)){$('uvStatus').textContent='Bitte Werte von 0 bis 366 in halben Tagen eingeben.';return;}const d=read();if(!d){$('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';return;}d.einstellungen=d.einstellungen||{};d.einstellungen.urlaub=d.einstellungen.urlaub||{};d.einstellungen.urlaub[yr]={anspruch:a,uebertrag:c};try{localStorage.setItem(KEY,JSON.stringify(d));$('uvStatus').textContent='Urlaubskonto gespeichert. Bitte Synchronisierungsstatus kontrollieren.';render();}catch(e){$('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message;}};
render();document.querySelectorAll('[data-tab="statTab"]').forEach(b=>b.addEventListener('click',render));window.addEventListener('storage',e=>{if(e.key===KEY)render();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

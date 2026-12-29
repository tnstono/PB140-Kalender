
/* Toms Kalender: Urlaubsplanung v11. U/ZA/FS/BS in Tagen, FZ in Dezimalstunden.
  BR-Mehrzeit wird gutgeschrieben, Freizeit genommen wird abgezogen.
  Bestehende PB140_WEB_V1-Daten bleiben kompatibel. */
@@ -29,39 +30,13 @@ for(const [name,amount,code] of [['Urlaub',(Number(c.anspruch)||0)+(Number(c.ueb
const br=entries.reduce((n,[,b])=>n+(Number(b?.brMinuten)||0),0);const taken=entries.reduce((n,[,b])=>n+(Number(b?.freizeitMinuten)||0),0);const initial=Number(c.freizeitMinuten)||0;
out.append(row('Freizeit-Anfangsguthaben',decimal(initial)),row('BR-Mehrzeit gutgeschrieben',decimal(br)),row('Freizeit genommen',decimal(taken)),row('Freizeit verbleibend',decimal(initial+br-taken)));
}
$('uvPrev').onclick=()=>{
function syncUrlaubJahr() {
setTimeout(() => {
    window.dispatchEvent(
      new CustomEvent('urlaubJahrGeaendert', {
        detail: year
      })
    );
  }, 50);
}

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
}
$('uvPrev').onclick=()=>{year--;render();syncUrlaubJahr()};
$('uvNext').onclick=()=>{year++;render();syncUrlaubJahr()};
$('uvSave').onclick=()=>{const ids=['uvU','uvCarry','uvZA','uvFS','uvBS'];const days=ids.map(id=>parseNum($(id).value,366,true));const hours=parseNum($('uvFZ').value,100000);if(days.some(n=>n===null)||hours===null){$('uvStatus').textContent='Tage als ganze oder halbe Tage, Freizeit in Dezimalstunden eingeben, z. B. 40,00.';return}const d=read();if(!d){$('uvStatus').textContent='Speichern nicht möglich: Kalenderdaten ungültig.';return}d.einstellungen=d.einstellungen||{};d.einstellungen.urlaub=d.einstellungen.urlaub||{};const old=d.einstellungen.urlaub[year]||{};d.einstellungen.urlaub[year]={...old,anspruch:days[0],uebertrag:days[1],konten:{...old.konten,R35:days[2],NF:days[3],BS:days[4]},freizeitMinuten:Math.round(hours*60)};try{localStorage.setItem(KEY,JSON.stringify(d));render();$('uvStatus').textContent='Gespeichert. Bitte den Supabase-Synchronisierungsstatus kontrollieren.'}catch(e){$('uvStatus').textContent='Speichern fehlgeschlagen: '+e.message}};
document.querySelector('[data-tab="statTab"]')?.addEventListener('click',render);window.addEventListener('storage',e=>{if(e.key===KEY)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});render();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();

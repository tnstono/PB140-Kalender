/* Toms Kalender: woechentliche Terminserien, Version 1.
   Speichert Eintraege in PB140_WEB_V1.termine, kompatibel mit Sync v7. */
(() => {
  'use strict';
  const KEY='PB140_WEB_V1';
  const $=id=>document.getElementById(id);
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const parse=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const [y,m,d]=s.split('-').map(Number),x=new Date(y,m-1,d,12);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d?x:null;};
  const load=()=>{const x=JSON.parse(localStorage.getItem(KEY)||'null')||{buchungen:{},termine:[],einstellungen:{}};if(!Array.isArray(x.termine))throw Error('Termindaten ungueltig');return x;};
  const save=x=>localStorage.setItem(KEY,JSON.stringify(x));
  const uuid=()=>crypto.randomUUID();
  const note=t=>`${t.ganztag?'Ganztägig':`${t.beginn}–${t.ende}`} · ${t.titel}`;
  function init(){
     // Darstellung der Terminserien auf iPhone und iPad
    const style = document.createElement('style');
    style.textContent = `
      #tomsSeriesPanel {
        width: 100%;
        max-width: 100%;
        min-width: 0;
        box-sizing: border-box;
      }

      #tomsSeriesPanel .ts-fields {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
        width: 100%;
        min-width: 0;
      }

      #tomsSeriesPanel .ts-fields > div {
        width: 100%;
        min-width: 0;
        max-width: 100%;
      }

      #tomsSeriesPanel input:not([type="checkbox"]),
      #tomsSeriesPanel select,
      #tomsSeriesPanel textarea {
        display: block;
        width: 100%;
        max-width: 100%;
        min-width: 0;
        box-sizing: border-box;
      }

      #tomsSeriesPanel .ts-fields {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 12px !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
}

#tomsSeriesPanel .ts-fields > div {
    min-width: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
}

#tomsSeriesPanel input[type="date"],
#tomsSeriesPanel input[type="time"] {
    display: block !important;
    width: calc(100% - 24px) !important;
    max-width: calc(100% - 24px) !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
}



      #tomsSeriesPanel .row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        min-width: 0;
      }

      #tomsSeriesPanel button {
        max-width: 100%;
        white-space: normal;
        overflow-wrap: anywhere;
      }

      #tomsSeriesPanel fieldset {
        min-width: 0;
        max-width: 100%;
        box-sizing: border-box;
      }
    `;
    document.head.appendChild(style);

    if(!$('saveTerm')||$('tomsSeriesPanel'))return;
    const panel=document.createElement('div');panel.id='tomsSeriesPanel';panel.className='card';
    panel.innerHTML=`<h3>Wiederkehrende Termine</h3>
      <p class="fine">Zusammenhängende Serie mit mehreren Wochentagen. Bestehende Einzeltermine bleiben erhalten.</p>
      <label for="tsTitle">Bezeichnung</label><input id="tsTitle" placeholder="z. B. BR-Sitzung">
      <label for="tsCat">Kategorie</label><select id="tsCat"><option>BR</option><option>GBR</option><option>KBR</option><option>Schulung</option><option>Persönlich</option><option>Sonstiges</option></select>
      <label><input type="checkbox" id="tsAll" style="width:auto"> Ganztägig</label>
      <div class="ts-fields" id="tsTimes"><div><label for="tsStartTime">Beginn</label><input type="time" id="tsStartTime" value="09:00"></div><div><label for="tsEndTime">Ende</label><input type="time" id="tsEndTime" value="12:00"></div></div>
      <label for="tsNote">Notiz</label><textarea id="tsNote" rows="2"></textarea>
      <div class="ts-fields"><div><label for="tsFrom">Serienbeginn</label><input type="date" id="tsFrom"></div><div><label for="tsUntil">Wiederholen bis</label><input type="date" id="tsUntil"></div></div>
      <label for="tsInterval">Wiederholung</label><select id="tsInterval"><option value="1">Jede Woche</option><option value="2">Alle 2 Wochen</option><option value="3">Alle 3 Wochen</option><option value="4">Alle 4 Wochen</option></select>
      <fieldset id="tsWeekdays" style="border:1px solid #c9d6ce;border-radius:8px;margin:12px 0;padding:10px"><legend>Wochentage</legend>
      ${['Mo','Di','Mi','Do','Fr','Sa','So'].map((s,i)=>`<label style="display:inline-block;margin:5px 10px 5px 0;font-weight:normal"><input type="checkbox" value="${i}" style="width:auto"> ${s}</label>`).join('')}</fieldset>
      <div class="row"><button type="button" class="primary" id="tsSave">Terminserie speichern</button><button type="button" id="tsCancel" hidden>Serienbearbeitung abbrechen</button></div>
      <p id="tsStatus" class="muted" role="status" aria-live="polite"></p>`;
    $('saveTerm').closest('.card').append(panel);
    const today=new Date();$('tsFrom').value=iso(today);const until=new Date(today);until.setMonth(until.getMonth()+3);$('tsUntil').value=iso(until);
    const mondayIndex=(today.getDay()+6)%7;
    panel.querySelector(`input[value="${mondayIndex}"]`).checked=true;
    $('tsAll').onchange=()=>$('tsTimes').classList.toggle('hidden',$('tsAll').checked);
    const status=t=>$('tsStatus').textContent=t;
    let editing=null;
    const fields=()=>({kategorie:$('tsCat').value,titel:$('tsTitle').value.trim(),ganztag:$('tsAll').checked,beginn:$('tsStartTime').value,ende:$('tsEndTime').value,notiz:$('tsNote').value});
    function reset(){editing=null;$('tsSave').textContent='Terminserie speichern';$('tsCancel').hidden=true;status('');}
    $('tsCancel').onclick=reset;
    function dates(from,until,days,interval){
      const startMonday=new Date(from);startMonday.setDate(startMonday.getDate()-(startMonday.getDay()+6)%7);
      const out=[];
      for(let d=new Date(from);d<=until;d.setDate(d.getDate()+1)){
        const day=(d.getDay()+6)%7;
        const utcDay=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
        const utcMonday=Date.UTC(startMonday.getFullYear(),startMonday.getMonth(),startMonday.getDate());
        const weeks=Math.floor((utcDay-utcMonday)/604800000);
        if(days.includes(day)&&weeks%interval===0)out.push(iso(d));
      }
      return out;
    }
    $('tsSave').onclick=()=>{
      try{
        const from=parse($('tsFrom').value),until=parse($('tsUntil').value),f=fields();
        const days=[...$('tsWeekdays').querySelectorAll('input:checked')].map(x=>Number(x.value));
        const interval=Number($('tsInterval').value);
        if(!from||!until||until<from||until-from>366*3*86400000)throw Error('Gueltigen Zeitraum bis maximal 3 Jahre waehlen.');
        if(!days.length)throw Error('Mindestens einen Wochentag waehlen.');
        if(!f.titel)throw Error('Bezeichnung fehlt.');
        if(!f.ganztag&&(!/^\d{2}:\d{2}$/.test(f.beginn)||!/^\d{2}:\d{2}$/.test(f.ende)||f.ende<=f.beginn))throw Error('Uhrzeiten pruefen.');
        const selected=dates(from,until,days,interval);
        if(!selected.length)throw Error('Keine passenden Tage im Zeitraum.');
        if(selected.length>500)throw Error('Maximal 500 Termine pro Serie.');
        const x=load(),seriesId=editing?.seriesId||uuid();
        if(editing){
          const scope=editing.scope,cutoff=editing.cutoff;
          const affected=x.termine.filter(t=>
  t.serieId===seriesId &&
  (scope==='all'||t.datum>=cutoff)
);

// Individuelle Änderungen erkennen
const properties=[
  'titel','kategorie','ganztag',
  'beginn','ende','notiz'
];

const reference=affected[0];

const changed=reference && affected.some(t=>
  properties.some(p=>t[p]!==reference[p])
);

// Bereits gelöschte Serientermine erkennen
let missing=false;

if(reference){
  const oldFrom=parse(reference.serieStart);
  const oldUntil=parse(reference.serieBis);

  if(oldFrom && oldUntil){
    const expected=dates(
      oldFrom,
      oldUntil,
      reference.serieTage||[],
      Number(reference.serieIntervall)||1
    );

    const existing=new Set(
      x.termine
        .filter(t=>t.serieId===seriesId)
        .map(t=>t.datum)
    );

    missing=expected.some(d=>
      (scope==='all'||d>=cutoff) &&
      !existing.has(d)
    );
  }
}

if(changed||missing){
  throw Error(
    'Serienbearbeitung gestoppt: '+
    'Individuelle Änderungen oder gelöschte '+
    'Termine erkannt. Deine bisherigen '+
    'Einträge bleiben erhalten.'
  );
}

if(!confirm(
  `${affected.length} Serientermine aktualisieren?`
))return;

          x.termine=x.termine.filter(t=>!(t.serieId===seriesId&&(scope==='all'||t.datum>=cutoff)));
        }else if(!confirm(`${selected.length} wiederkehrende Termine anlegen?`))return;
        const newId=editing?.scope==='future'?uuid():seriesId;
        for(const datum of selected){
          if(editing?.scope==='future'&&datum<editing.cutoff)continue;
          x.termine.push({...f,id:uuid(),datum,serieId:newId,serieStart:$('tsFrom').value,serieBis:$('tsUntil').value,serieIntervall:interval,serieTage:days});
        }
        save(x);status(`${selected.length} Termine vorbereitet. Kalender wird aktualisiert.`);reset();setTimeout(()=>location.reload(),700);
      }catch(e){status('Nicht gespeichert: '+e.message);}
    };
    const terms=$('terms');
    let queued=false;
    function addActions(){
      queued=false;
      let x;try{x=load();}catch{return;}
      const dateLabel=$('dateLabel').textContent;
      const match=dateLabel.match(/(\d{1,2})\.\s*(\w+)\s+(\d{4})/);
      if(!match)return;
      const months=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
      const mi=months.indexOf(match[2].toLowerCase());if(mi<0)return;
      const date=`${match[3]}-${String(mi+1).padStart(2,'0')}-${match[1].padStart(2,'0')}`;
      const records=x.termine.filter(t=>t.datum===date).sort((a,b)=>String(a.beginn).localeCompare(String(b.beginn)));
      const elements=[...terms.querySelectorAll(':scope > .term')];
      elements.forEach((el,i)=>{
        const t=records[i];if(!t?.serieId||el.querySelector('.ts-actions'))return;
        const row=document.createElement('div');row.className='row ts-actions';row.style.marginTop='7px';
        const make=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;row.append(b);};
        make('Serie ab hier löschen',()=>remove(t,'future'));
        make('Gesamte Serie löschen',()=>remove(t,'all'));
        make('Serie ab hier bearbeiten',()=>edit(t,'future'));
        make('Gesamte Serie bearbeiten',()=>edit(t,'all'));
        el.append(row);
      });
    }
    function remove(t,scope){
      try{
        const x=load(),count=x.termine.filter(v=>v.serieId===t.serieId&&(scope==='all'||v.datum>=t.datum)).length;
        if(!confirm(`${count} Termine ${scope==='all'?'der gesamten Serie':'ab diesem Datum'} löschen?`))return;
        x.termine=x.termine.filter(v=>!(v.serieId===t.serieId&&(scope==='all'||v.datum>=t.datum)));
        save(x);location.reload();
      }catch(e){status(e.message);}
    }
    function edit(t,scope){
      editing={seriesId:t.serieId,scope,cutoff:t.datum};
      $('tsTitle').value=t.titel;$('tsCat').value=t.kategorie;$('tsAll').checked=!!t.ganztag;$('tsAll').onchange();
      $('tsStartTime').value=t.beginn||'09:00';$('tsEndTime').value=t.ende||'12:00';$('tsNote').value=t.notiz||'';
      $('tsFrom').value=scope==='future'?t.datum:(t.serieStart||t.datum);$('tsUntil').value=t.serieBis||t.datum;
      $('tsInterval').value=String(t.serieIntervall||1);
      const days=t.serieTage||[(parse(t.datum).getDay()+6)%7];
      $('tsWeekdays').querySelectorAll('input').forEach(c=>c.checked=days.includes(Number(c.value)));
      $('tsSave').textContent='Terminserie aktualisieren';$('tsCancel').hidden=false;
      status('Serie bearbeiten. Einzelne bereits bearbeitete Ausnahmen im betroffenen Bereich werden beim Speichern ersetzt.');
      panel.scrollIntoView({behavior:'smooth',block:'start'});
    }
    new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(addActions);}}).observe(terms,{childList:true});
    addActions();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

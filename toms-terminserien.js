
/* Toms Kalender: woechentliche Terminserien, Version 2.
   Einzelne Aenderungen und Loeschungen bleiben erhalten.
   Kompatibel mit PB140_WEB_V1 und Sync v7. */
(() => {
  'use strict';

  const KEY = 'PB140_WEB_V1';
  const $ = id => document.getElementById(id);

  const iso = d =>
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const parse = s => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y,m,d] = s.split('-').map(Number);
    const x = new Date(y,m-1,d,12);
    return x.getFullYear()===y && x.getMonth()===m-1 && x.getDate()===d ? x : null;
  };

  const uuid = () =>
    crypto.randomUUID
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = Math.random()*16|0;
          return (c==='x'?r:(r&3|8)).toString(16);
        });

  const load = () => {
    const x = JSON.parse(localStorage.getItem(KEY)||'null') ||
      {buchungen:{},termine:[],einstellungen:{}};

    if (!Array.isArray(x.termine)) throw Error('Termindaten ungueltig.');

    if (!x.einstellungen || typeof x.einstellungen !== 'object') {
      x.einstellungen = {};
    }

    if (!Array.isArray(x.einstellungen.terminserienAusnahmen)) {
      x.einstellungen.terminserienAusnahmen = [];
    }

    return x;
  };

  const save = x => localStorage.setItem(KEY,JSON.stringify(x));

  function init() {
    if (!$('saveTerm') || $('tomsSeriesPanel') || !$('terms')) return;

    const style = document.createElement('style');

    style.textContent = `
      #tomsSeriesPanel {
        width:100%;
        max-width:100%;
        min-width:0;
        box-sizing:border-box;
      }

      #tomsSeriesPanel .ts-fields {
        display:grid !important;
        grid-template-columns:minmax(0,1fr) !important;
        gap:12px !important;
        width:100% !important;
        max-width:100% !important;
        box-sizing:border-box !important;
      }

      #tomsSeriesPanel .ts-fields > div {
        min-width:0 !important;
        width:100% !important;
        max-width:100% !important;
        box-sizing:border-box !important;
      }

      #tomsSeriesPanel input:not([type="checkbox"]),
      #tomsSeriesPanel select,
      #tomsSeriesPanel textarea {
        display:block;
        width:100%;
        max-width:100%;
        min-width:0;
        box-sizing:border-box;
      }

      #tomsSeriesPanel input[type="date"],
      #tomsSeriesPanel input[type="time"] {
        width:calc(100% - 24px) !important;
        max-width:calc(100% - 24px) !important;
        min-width:0 !important;
        box-sizing:border-box !important;
      }

      #tomsSeriesPanel .row {
        display:flex;
        flex-wrap:wrap;
        gap:8px;
        min-width:0;
      }

      #tomsSeriesPanel button {
        max-width:100%;
        white-space:normal;
        overflow-wrap:anywhere;
      }

      #tomsSeriesPanel fieldset {
        min-width:0;
        max-width:100%;
        box-sizing:border-box;
      }
    `;

    document.head.appendChild(style);

    const panel = document.createElement('div');
    panel.id = 'tomsSeriesPanel';
    panel.className = 'card';

    panel.innerHTML = `
      <h3>Wiederkehrende Termine</h3>

      <p class="fine">
        Zusammenhängende Serie mit mehreren Wochentagen.
        Individuell bearbeitete oder gelöschte Termine bleiben erhalten.
      </p>

      <label for="tsTitle">Bezeichnung</label>
      <input id="tsTitle" placeholder="z. B. BR-Sitzung">

      <label for="tsCat">Kategorie</label>
      <select id="tsCat">
        <option>BR</option>
        <option>GBR</option>
        <option>KBR</option>
        <option>Schulung</option>
        <option>Persönlich</option>
        <option>Sonstiges</option>
      </select>

      <label>
        <input type="checkbox" id="tsAll" style="width:auto">
        Ganztägig
      </label>

      <div class="ts-fields" id="tsTimes">
        <div>
          <label for="tsStartTime">Beginn</label>
          <input type="time" id="tsStartTime" value="09:00">
        </div>
        <div>
          <label for="tsEndTime">Ende</label>
          <input type="time" id="tsEndTime" value="12:00">
        </div>
      </div>

      <label for="tsNote">Notiz</label>
      <textarea id="tsNote" rows="2"></textarea>

      <div class="ts-fields">
        <div>
          <label for="tsFrom">Serienbeginn</label>
          <input type="date" id="tsFrom">
        </div>
        <div>
          <label for="tsUntil">Wiederholen bis</label>
          <input type="date" id="tsUntil">
        </div>
      </div>

      <label for="tsInterval">Wiederholung</label>
      <select id="tsInterval">
        <option value="1">Jede Woche</option>
        <option value="2">Alle 2 Wochen</option>
        <option value="3">Alle 3 Wochen</option>
        <option value="4">Alle 4 Wochen</option>
      </select>

      <fieldset id="tsWeekdays"
        style="border:1px solid #c9d6ce;border-radius:8px;margin:12px 0;padding:10px">
        <legend>Wochentage</legend>
        ${['Mo','Di','Mi','Do','Fr','Sa','So'].map((s,i)=>
          `<label style="display:inline-block;margin:5px 10px 5px 0;font-weight:normal">
            <input type="checkbox" value="${i}" style="width:auto"> ${s}
          </label>`
        ).join('')}
      </fieldset>

      <div class="row">
        <button type="button" class="primary" id="tsSave">
          Terminserie speichern
        </button>
        <button type="button" id="tsCancel" hidden>
          Serienbearbeitung abbrechen
        </button>
      </div>

      <p id="tsStatus" class="muted" role="status" aria-live="polite"></p>
    `;

    $('saveTerm').closest('.card').append(panel);

    const today = new Date();
    $('tsFrom').value = iso(today);

    const until = new Date(today);
    until.setMonth(until.getMonth()+3);
    $('tsUntil').value = iso(until);

    const mondayIndex = (today.getDay()+6)%7;
    panel.querySelector(`input[value="${mondayIndex}"]`).checked = true;

    $('tsAll').onchange = () =>
      $('tsTimes').classList.toggle('hidden',$('tsAll').checked);

    const status = t => $('tsStatus').textContent = t;

    let editing = null;

    const fields = () => ({
      kategorie:$('tsCat').value,
      titel:$('tsTitle').value.trim(),
      ganztag:$('tsAll').checked,
      beginn:$('tsStartTime').value,
      ende:$('tsEndTime').value,
      notiz:$('tsNote').value
    });

    function reset() {
      editing = null;
      $('tsSave').textContent = 'Terminserie speichern';
      $('tsCancel').hidden = true;
      status('');
    }

    $('tsCancel').onclick = reset;

    function dates(from,until,days,interval) {
      const startMonday = new Date(from);
      startMonday.setDate(
        startMonday.getDate()-(startMonday.getDay()+6)%7
      );

      const out = [];

      for (let d=new Date(from); d<=until; d.setDate(d.getDate()+1)) {
        const day = (d.getDay()+6)%7;

        const utcDay = Date.UTC(
          d.getFullYear(),d.getMonth(),d.getDate()
        );

        const utcMonday = Date.UTC(
          startMonday.getFullYear(),
          startMonday.getMonth(),
          startMonday.getDate()
        );

        const weeks = Math.floor((utcDay-utcMonday)/604800000);

        if (days.includes(day) && weeks%interval===0) {
          out.push(iso(d));
        }
      }

      return out;
    }

    function isException(t) {
      return t.serieAusnahme === true;
    }

    function detachException(t) {
      delete t.serieId;
      delete t.serieAusnahme;
      delete t.serieStart;
      delete t.serieBis;
      delete t.serieIntervall;
      delete t.serieTage;
    }

    function isDeletedException(x,seriesId,datum) {
      return x.einstellungen.terminserienAusnahmen.some(a =>
        a.seriesId===seriesId && a.datum===datum
      );
    }

    function addTombstone(x,seriesId,datum) {
      const list = x.einstellungen.terminserienAusnahmen;

      if (!list.some(a =>
        a.seriesId===seriesId && a.datum===datum
      )) {
        list.push({seriesId,datum});
      }
    }

    $('tsSave').onclick = () => {
      try {
        const from = parse($('tsFrom').value);
        const until = parse($('tsUntil').value);
        const f = fields();

        const days = [
          ...$('tsWeekdays').querySelectorAll('input:checked')
        ].map(x=>Number(x.value));

        const interval = Number($('tsInterval').value);

        if (!from || !until || until<from ||
            until-from>366*3*86400000) {
          throw Error('Gueltigen Zeitraum bis maximal 3 Jahre waehlen.');
        }

        if (!days.length) throw Error('Mindestens einen Wochentag waehlen.');
        if (!f.titel) throw Error('Bezeichnung fehlt.');

        if (!f.ganztag &&
            (!/^\d{2}:\d{2}$/.test(f.beginn) ||
             !/^\d{2}:\d{2}$/.test(f.ende) ||
             f.ende<=f.beginn)) {
          throw Error('Uhrzeiten pruefen.');
        }

        const selected = dates(from,until,days,interval);

        if (!selected.length) throw Error('Keine passenden Tage im Zeitraum.');
        if (selected.length>500) throw Error('Maximal 500 Termine pro Serie.');

        const x = load();

        let seriesId = editing?.seriesId || uuid();
        let newId = seriesId;
        let cutoff = editing?.cutoff || null;
        let scope = editing?.scope || null;
       const protectedDates = new Set();

        if (editing) {
          const affected = x.termine.filter(t =>
            t.serieId===seriesId &&
            (scope==='all' || t.datum>=cutoff)
          );

          const normal = affected.filter(t=>!isException(t));
          const exceptions = affected.filter(t=>isException(t));

          if (!confirm(
            `${normal.length} Serientermine aktualisieren? `+
            `${exceptions.length} individuell geänderte Termine bleiben erhalten.`
          )) return;

          // Individuell geänderte Termine aus der Serie lösen.
          exceptions.forEach(t => {
  protectedDates.add(t.datum);
  detachException(t);
});

          // Alte normale Termine des betroffenen Bereichs entfernen.
          x.termine = x.termine.filter(t =>
            !(t.serieId===seriesId &&
              (scope==='all' || t.datum>=cutoff))
          );

          if (scope==='future') {
            // Der zukünftige Teil bekommt eine eigene Serienkennung.
            newId = uuid();

            // Bereits gelöschte Termine des zukünftigen Teils übernehmen.
            const tombstones = x.einstellungen.terminserienAusnahmen;

            tombstones.forEach(a => {
              if (a.seriesId===seriesId && a.datum>=cutoff) {
                a.seriesId = newId;
              }
            });
          }
        } else {
          if (!confirm(`${selected.length} wiederkehrende Termine anlegen?`)) {
            return;
          }
        }

        let created = 0;

        for (const datum of selected) {
  if (scope==='future' && datum<cutoff) continue;
  if (protectedDates.has(datum)) continue;

          // Einzelne gelöschte Termine nicht wieder anlegen.
          if (isDeletedException(x,newId,datum)) continue;

          x.termine.push({
            ...f,
            id:uuid(),
            datum,
            serieId:newId,
            serieStart:$('tsFrom').value,
            serieBis:$('tsUntil').value,
            serieIntervall:interval,
            serieTage:days
          });

          created++;
        }

        save(x);

        status(`${created} Termine gespeichert. Kalender wird aktualisiert.`);
        reset();

        setTimeout(()=>location.reload(),700);

      } catch(e) {
        status('Nicht gespeichert: '+e.message);
      }
    };

    const terms = $('terms');
    let queued = false;

    function addActions() {
      queued = false;

      let x;
      try {
        x = load();
      } catch {
        return;
      }

      const elements = [...terms.querySelectorAll(':scope > .term')];

      elements.forEach(el => {
        if (el.querySelector('.ts-actions')) return;

        const id = el.dataset.termId;
        if (!id) return;

        const t = x.termine.find(v=>v.id===id);

        if (!t || !t.serieId || isException(t)) return;

        const row = document.createElement('div');
        row.className = 'row ts-actions';
        row.style.marginTop = '7px';

        const make = (label,fn) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = label;
          b.onclick = fn;
          row.append(b);
        };

        make('Serie ab hier löschen',()=>remove(t,'future'));
        make('Gesamte Serie löschen',()=>remove(t,'all'));
        make('Serie ab hier bearbeiten',()=>edit(t,'future'));
        make('Gesamte Serie bearbeiten',()=>edit(t,'all'));

        el.append(row);
      });
    }

    function remove(t,scope) {
      try {
        const x = load();

        const affected = x.termine.filter(v =>
          v.serieId===t.serieId &&
          (scope==='all' || v.datum>=t.datum)
        );

        const normal = affected.filter(v=>!isException(v));
        const exceptions = affected.filter(v=>isException(v));

        if (!confirm(
          `${normal.length} Serientermine löschen? `+
          `${exceptions.length} individuell geänderte Termine bleiben erhalten.`
        )) return;

        // Individuelle Änderungen bleiben als normale Einzeltermine bestehen.
        exceptions.forEach(detachException);

        // Nur die nicht individuell geänderten Serientermine löschen.
        x.termine = x.termine.filter(v =>
          !(v.serieId===t.serieId &&
            (scope==='all' || v.datum>=t.datum))
        );

        save(x);
        location.reload();

      } catch(e) {
        status(e.message);
      }
    }

    function edit(t,scope) {
      editing = {
        seriesId:t.serieId,
        scope,
        cutoff:t.datum
      };

      $('tsTitle').value = t.titel;
      $('tsCat').value = t.kategorie;
      $('tsAll').checked = !!t.ganztag;
      $('tsAll').onchange();

      $('tsStartTime').value = t.beginn || '09:00';
      $('tsEndTime').value = t.ende || '12:00';
      $('tsNote').value = t.notiz || '';

      $('tsFrom').value =
        scope==='future' ? t.datum : (t.serieStart || t.datum);

      $('tsUntil').value = t.serieBis || t.datum;
      $('tsInterval').value = String(t.serieIntervall || 1);

      const parsed = parse(t.datum);
      const days = t.serieTage ||
        [parsed ? (parsed.getDay()+6)%7 : 0];

      $('tsWeekdays').querySelectorAll('input').forEach(c => {
        c.checked = days.includes(Number(c.value));
      });

      $('tsSave').textContent = 'Terminserie aktualisieren';
      $('tsCancel').hidden = false;

      status(
        'Serienbearbeitung: Individuell geänderte Termine bleiben erhalten. '+
        'Einzeln gelöschte Termine werden nicht wieder angelegt.'
      );

      panel.scrollIntoView({behavior:'smooth',block:'start'});
    }

    new MutationObserver(() => {
      if (!queued) {
        queued = true;
        queueMicrotask(addActions);
      }
    }).observe(terms,{childList:true});

    addActions();
  }

  if (document.readyState==='loading') {
    document.addEventListener('DOMContentLoaded',init,{once:true});
  } else {
    init();
  }
})();

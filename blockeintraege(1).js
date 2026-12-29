
/* Toms Kalender: Blockeintraege, Version 3
   Kompatibel mit PB140_WEB_V1 und Supabase-Sync v7.
   Schichtrotation woechentlich nach Kalenderwochen oder taeglich.
   Beim Loeschen bleiben BR-/Freizeitdaten erhalten. */
(() => {
  'use strict';

  const start = () => {
    const section = document.getElementById('kalenderTab');
    if (!section || document.getElementById('pb140-block')) return;

    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'pb140-block';

    card.innerHTML = `
      <h2>Blockeinträge und Schichtfolge</h2>

      <div class="two">
        <div>
          <label for="blockFrom">Von</label>
          <input type="date" id="blockFrom">
        </div>
        <div>
          <label for="blockTo">Bis</label>
          <input type="date" id="blockTo">
        </div>
      </div>

      <label for="blockMode">Planung</label>
      <select id="blockMode">
        <option value="fixed">Gleiche Buchung für den gesamten Zeitraum</option>
        <option value="rotationWeek">Schichtfolge F → M → N, wöchentlich</option>
        <option value="rotationDay">Schichtfolge F → M → N, täglich</option>
      </select>

      <div id="blockFixedWrap">
        <label for="blockArt">Buchung</label>
        <select id="blockArt">
          <option value="">Keine Buchung (Schicht entfernen)</option>
          <option value="F">Frühschicht (F)</option>
          <option value="M">Mittagschicht (M)</option>
          <option value="N">Nachtschicht (N)</option>
          <option value="U">Urlaub (U)</option>
          <option value="NF">Nachtfreischicht (FS)</option>
          <option value="R35">ZA-Tage (ZA)</option>
          <option value="BS">Beschäftigungssicherung (BS)</option>
          <option value="K">Krankheit (K)</option>
          <option value="FR">Freizeit (FZ)</option>
        </select>
      </div>

      <label style="font-weight:normal">
        <input type="checkbox" id="blockWeekdays" checked style="width:auto">
        Nur Montag bis Freitag
      </label>

      <label style="font-weight:normal">
        <input type="checkbox" id="blockOverwrite" style="width:auto">
        Vorhandene Tagesbuchungen überschreiben
      </label>

      <p class="fine">
        Bei täglicher Schichtfolge beginnt der erste ausgewählte Tag mit F.
        Danach folgen M, N und wieder F. Bei wöchentlicher Schichtfolge
        gilt der Wechsel nach Kalenderwochen. Wochenenden werden bei
        aktivierter Auswahl übersprungen. Feiertage werden nicht automatisch
        ausgelassen. Andere Tagesdaten bleiben erhalten. Beim Löschen bleiben
        BR-Mehrzeit und Freizeitguthaben bestehen.
      </p>

      <div class="row">
        <button type="button" class="primary" id="blockSave">Block speichern</button>
        <button type="button" id="blockDelete">Block löschen</button>
      </div>

      <p id="blockMessage" class="muted" role="status" aria-live="polite"></p>
    `;

    section.insertBefore(card, section.children[1] || null);

    const $ = id => document.getElementById(id);
    const pad = n => String(n).padStart(2, '0');

    const today = new Date();
    const initial =
      `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;

    $('blockFrom').value = initial;
    $('blockTo').value = initial;
    $('blockArt').value = 'F';

    $('blockMode').addEventListener('change', () => {
      $('blockFixedWrap').classList.toggle(
        'hidden',
        $('blockMode').value !== 'fixed'
      );
    });

    const message = text => {
      $('blockMessage').textContent = text;
    };

    const toUtc = s => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;

      const [y, m, d] = s.split('-').map(Number);
      const t = new Date(Date.UTC(y, m-1, d));

      if (
        t.getUTCFullYear() !== y ||
        t.getUTCMonth() !== m-1 ||
        t.getUTCDate() !== d
      ) return null;

      return t;
    };

    const getRange = () => {
      const from = toUtc($('blockFrom').value);
      const to = toUtc($('blockTo').value);

      if (!from || !to || to < from) {
        message('Bitte einen gültigen Zeitraum eingeben.');
        return null;
      }

      const span = Math.round((to-from)/86400000)+1;

      if (span > 731) {
        message('Bitte höchstens 731 Tage auf einmal auswählen.');
        return null;
      }

      return {from, to, span};
    };

    const getData = () => {
      let saved;

      try {
        saved = JSON.parse(
          localStorage.getItem('PB140_WEB_V1') || 'null'
        ) || {};
      } catch {
        message('Kalenderdaten konnten nicht gelesen werden. Nichts geändert.');
        return null;
      }

      if (
        !saved ||
        typeof saved !== 'object' ||
        Array.isArray(saved) ||
        (
          saved.buchungen &&
          (
            typeof saved.buchungen !== 'object' ||
            Array.isArray(saved.buchungen)
          )
        )
      ) {
        message('Unerwartetes Speicherformat. Nichts geändert.');
        return null;
      }

      return saved;
    };

    // Entfernt nur die Schichtart.
    // Andere Tagesdaten wie BR- und Freizeitminuten bleiben erhalten.
    const removeShift = (bookings, key) => {
      const previous = bookings[key];

      if (!previous || typeof previous !== 'object' ||
          Array.isArray(previous)) {
        return false;
      }

      if (!Object.prototype.hasOwnProperty.call(previous, 'art')) {
        return false;
      }

      const updated = {...previous};
      delete updated.art;

      if (Object.keys(updated).length === 0) {
        delete bookings[key];
      } else {
        bookings[key] = updated;
      }

      return true;
    };

    const run = deleteRequested => {
      const range = getRange();
      if (!range) return;

      const saved = getData();
      if (!saved) return;

      const bookings = {...(saved.buchungen || {})};
      const mode = $('blockMode').value;

      const remove =
        deleteRequested ||
        (mode === 'fixed' && $('blockArt').value === '');

      const workdaysOnly = $('blockWeekdays').checked;
      const overwrite = $('blockOverwrite').checked;

      const monday = d => {
        const x = new Date(d.getTime());
        x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);
        return x;
      };

      const baseMonday = monday(range.from);

      let changed = 0;
      let skipped = 0;
      let rotationDays = 0;

      const counts = {F: 0, M: 0, N: 0};

      for (let i = 0; i < range.span; i++) {
        const d = new Date(range.from.getTime()+i*86400000);

        const weekday = d.getUTCDay();
        if (workdaysOnly && (weekday === 0 || weekday === 6)) {
          continue;
        }

        const key =
          `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;

        const previous = bookings[key];

        if (remove) {
          if (removeShift(bookings, key)) {
            changed++;
          }
          continue;
        }

        // Jeder ausgewaehlte Tag zaehlt fuer die Tagesrotation,
        // auch wenn eine vorhandene Buchung nicht ueberschrieben wird.
        const currentRotationDay = rotationDays;
        rotationDays++;

        if (
          !overwrite &&
          previous &&
          (
            previous.art ||
            Number(previous.brMinuten) ||
            Number(previous.freizeitMinuten)
          )
        ) {
          skipped++;
          continue;
        }

        let art = $('blockArt').value;

        if (mode === 'rotationWeek') {
          // Wechsel immer am Montag einer neuen Kalenderwoche.
          const weeks = Math.floor(
            (monday(d)-baseMonday)/(7*86400000)
          );
          art = ['F', 'M', 'N'][weeks%3];
        } else if (mode === 'rotationDay') {
          art = ['F', 'M', 'N'][currentRotationDay%3];
        }

        bookings[key] = {
          ...(previous && typeof previous === 'object' &&
             !Array.isArray(previous) ? previous : {}),
          art
        };

        if (counts[art] !== undefined) counts[art]++;
        changed++;
      }

      if (!changed) {
        message(
          remove
            ? 'Keine Schichteintragungen zum Löschen gefunden.'
            : `Keine Änderungen. ${skipped} vorhandene Buchungen übersprungen.`
        );
        return;
      }

      const prompt = remove
        ? `${changed} Schichteintragung(en) im Zeitraum ` +
          `${$('blockFrom').value} bis ${$('blockTo').value} entfernen? ` +
          `BR-Mehrzeit und Freizeitguthaben bleiben erhalten.`
        : `${changed} Tagesbuchungen im Zeitraum ` +
          `${$('blockFrom').value} bis ${$('blockTo').value} speichern?\n\n` +
          `Frühschicht: ${counts.F}\n` +
          `Mittagschicht: ${counts.M}\n` +
          `Nachtschicht: ${counts.N}\n` +
          `Übersprungene Buchungen: ${skipped}\n\n` +
          (overwrite
            ? 'Vorhandene Buchungen werden überschrieben.'
            : 'Vorhandene Buchungen bleiben unverändert.');

      if (!confirm(prompt)) return;

      try {
        localStorage.setItem(
          'PB140_WEB_V1',
          JSON.stringify({...saved, buchungen: bookings})
        );

        message(
          remove
            ? `${changed} Schichteintragungen entfernt. Andere Tagesdaten bleiben erhalten.`
            : `${changed} Tage gespeichert. ${skipped} übersprungen.`
        );

        setTimeout(() => location.reload(), 700);

      } catch (err) {
        message('Speichern fehlgeschlagen: '+err.message);
      }
    };

    $('blockSave').addEventListener('click', () => run(false));
    $('blockDelete').addEventListener('click', () => run(true));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {once:true});
  } else {
    start();
  }
})();

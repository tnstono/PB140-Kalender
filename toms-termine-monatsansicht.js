/* Toms Kalender: Uhrzeit und Terminname in der Monatsansicht.
   Nur Anzeige, keine Aenderung an gespeicherten Daten oder Supabase. */
(() => {
  'use strict';
  const start = () => {
    const grid = document.getElementById('days');
    if (!grid || document.getElementById('toms-month-style')) return;
    const style = document.createElement('style');
    style.id = 'toms-month-style';
    style.textContent = `
      #days .day { min-height: 92px; padding: 5px 3px; gap: 2px; justify-content: flex-start; overflow: hidden; }
      #days .day > span:first-child { font-weight: 700; }
      #days .day .toms-events { display:block; width:100%; min-width:0; margin-top:2px; text-align:left; }
      #days .day .toms-event { display:block; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:10px; line-height:1.25; color:#172a20; }
      #days .day .toms-more { font-size:10px; font-weight:700; }
      @media (max-width:600px) {
        #days .day { min-height:82px; padding:3px 1px; }
        #days .day .toms-event { font-size:9px; }
      }
    `;
    document.head.appendChild(style);
    let pending = false;
    function decorate() {
      pending = false;
      let data;
      try { data = JSON.parse(localStorage.getItem('PB140_WEB_V1') || '{}'); }
      catch { return; }
      const terms = Array.isArray(data?.termine) ? data.termine : [];
      for (const day of grid.querySelectorAll('button.day')) {
        const match = (day.getAttribute('aria-label') || '').match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
        if (!match) continue;
        const date = `${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`;
        const items = terms.filter(t => t && t.datum === date).sort((a,b) =>
          (a.ganztag ? '' : String(a.beginn || '99:99')).localeCompare(b.ganztag ? '' : String(b.beginn || '99:99')));
        day.querySelector('.dots')?.remove();
        day.querySelector('.toms-events')?.remove();
        if (!items.length) continue;
        const holder = document.createElement('span');
        holder.className = 'toms-events';
        for (const item of items.slice(0,2)) {
          const line = document.createElement('span');
          line.className = 'toms-event';
          const time = item.ganztag ? '' : /^\d{2}:\d{2}$/.test(item.beginn || '') ? `${item.beginn} ` : '';
          line.textContent = `${time}${item.titel || 'Termin'}`;
          holder.appendChild(line);
        }
        if (items.length > 2) {
          const more = document.createElement('span'); more.className='toms-more';
          more.textContent = `+${items.length - 2} weitere`;
          holder.appendChild(more);
        }
        day.appendChild(holder);
        day.title = `${day.title || date}\n${items.map(t => `${t.ganztag ? 'Ganztägig' : t.beginn || ''} ${t.titel || 'Termin'}`).join('\n')}`;
      }
    }
    const observer = new MutationObserver(() => {
      if (!pending) { pending = true; queueMicrotask(decorate); }
    });
    observer.observe(grid,{childList:true});
    decorate();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();

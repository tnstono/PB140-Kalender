/* PB140 Synchronisierung: Vor der Nutzung PUBLISHABLE_KEY einsetzen.
   Keine Secret- oder Service-Role-Keys verwenden. */
(() => {
  'use strict';
  const PROJECT_URL = 'https://yllqqehiahadopjqvvzt.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable__UptyJm42jvJ5YAYPIyLkA_W62jd5IK';
  const LOCAL_KEY = 'PB140_WEB_V1';
  const SESSION_KEY = 'PB140_SUPABASE_SESSION_V1';
  const VERSION_KEY = 'PB140_SUPABASE_VERSION_V1';
  const DIRTY_KEY = 'PB140_SUPABASE_DIRTY_V1';
  const api = `${PROJECT_URL}/rest/v1/pb140_kalender`;
  let session = null, cloudVersion = null, ready = false, dirty = false;
  let applying = false, busy = false, timer = null;
  const $ = id => document.getElementById(id);
  const configured = () => PUBLISHABLE_KEY.startsWith('sb_publishable_');
  const status = msg => { if ($('pbSyncStatus')) $('pbSyncStatus').textContent = msg; };
  const originalSet = Storage.prototype.setItem;
  function localData() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null') || {buchungen:{},termine:[],einstellungen:{}}; }
    catch { throw new Error('Lokale Kalenderdaten sind unlesbar. Bitte JSON-Sicherung prüfen.'); }
  }
  function hasEntries(x) { return !!(Object.keys(x.buchungen||{}).length || (x.termine||[]).length); }
  function saveLocal(x) { applying = true; try { originalSet.call(localStorage, LOCAL_KEY, JSON.stringify(x)); } finally { applying = false; } }
  async function request(url, options = {}, token = null) {
    const headers = {'apikey':PUBLISHABLE_KEY, ...(options.body ? {'Content-Type':'application/json'} : {}), ...(token ? {'Authorization':'Bearer '+token} : {}), ...(options.headers||{})};
    const res = await fetch(url, {...options, headers});
    const text = await res.text(); let result;
    try { result = text ? JSON.parse(text) : null; } catch { result = text; }
   if (!res.ok) throw new Error(`HTTP ${res.status} | Code: ${result?.code || 'unbekannt'} | ${result?.msg || result?.message || result?.error_description || result?.error || 'Keine Fehlerbeschreibung'}`);
    return result;
  }
  async function refresh() {
    if (!session?.refresh_token) throw new Error('Bitte erneut anmelden.');
    const x = await request(`${PROJECT_URL}/auth/v1/token?grant_type=refresh_token`, {method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});
    session = x; originalSet.call(localStorage,SESSION_KEY,JSON.stringify(session)); return session.access_token;
  }
  async function token() {
    if (!session) throw new Error('Bitte anmelden.');
    if (session.expires_at && session.expires_at * 1000 < Date.now() + 60000) return refresh();
    return session.access_token;
  }
  async function cloudRows() {
    const t = await token();
    return request(`${api}?select=user_id,kalenderdaten,aktualisiert_am&limit=1`, {}, t);
  }
  async function signIn() {
    if (!configured()) { status('Zuerst den Publishable Key in pb140-supabase-sync.js einsetzen.'); return; }
    const email=$('pbSyncEmail').value.trim(), password=$('pbSyncPassword').value;
    if (!email || !password) { status('Bitte E-Mail und Passwort eingeben.'); return; }
    status('Anmeldung läuft …');
    try {
      session=await request(`${PROJECT_URL}/auth/v1/token?grant_type=password`,{method:'POST',body:JSON.stringify({email,password})});
      if (!session.expires_at && session.expires_in) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
      originalSet.call(localStorage,SESSION_KEY,JSON.stringify(session));
      $('pbSyncPassword').value='';
      await initialize();
    } catch(e) { status('Anmeldung fehlgeschlagen: '+e.message); }
  }
  async function initialize() {
    try {
      const rows=await cloudRows();
      $('pbSyncLogin').hidden=true;
      $('pbSyncControls').hidden=false;
      ready=false; dirty=false;
      if (!rows.length) {
        cloudVersion=null;
        $('pbSyncFirstUpload').hidden=false;
        $('pbSyncDownload').hidden=true;
        status('Noch keine Cloud-Daten. Mit „Lokale Daten erstmalig hochladen“ beginnen.');
      } else {
        cloudVersion=rows[0].aktualisiert_am;
        const previousVersion=localStorage.getItem(VERSION_KEY);
        if (previousVersion===cloudVersion) {
          ready=true;dirty=localStorage.getItem(DIRTY_KEY)==='1';
          if (dirty) setTimeout(uploadChanged,500);
        }
        $('pbSyncFirstUpload').hidden=true;
        $('pbSyncDownload').hidden=false;
        const local=localData();
        if (ready) { status('Automatische Synchronisierung aktiv.'); }
        else if (hasEntries(local)) {
          status('Cloud-Daten vorhanden. Bitte erst JSON-Sicherung erstellen. „Cloud-Daten übernehmen“ ersetzt lokale Einträge auf diesem Gerät. Automatik noch nicht aktiv.');
        } else {
          status('Cloud-Daten vorhanden. Mit „Cloud-Daten übernehmen“ auf dieses Gerät laden.');
        }
      }
    } catch(e) { status('Verbindung fehlgeschlagen: '+e.message); }
  }
  async function firstUpload() {
    if (busy || cloudVersion !== null) return;
    if (!confirm('Lokale Kalenderdaten erstmals in die Cloud hochladen? Vorher JSON-Sicherung erstellen.')) return;
    busy=true;
    try {
      const t=await token(), uid=session.user.id;
      const rows=await request(api,{method:'POST',headers:{'Prefer':'return=representation'},body:JSON.stringify({user_id:uid,kalenderdaten:localData(),aktualisiert_am:new Date().toISOString()})},t);
      cloudVersion=rows[0].aktualisiert_am;ready=true;dirty=false;originalSet.call(localStorage,VERSION_KEY,cloudVersion);originalSet.call(localStorage,DIRTY_KEY,'0');
      $('pbSyncFirstUpload').hidden=true;$('pbSyncDownload').hidden=false;
      status('Erste Sicherung hochgeladen. Automatische Synchronisierung aktiv.');
    } catch(e) { status('Hochladen fehlgeschlagen. Nichts lokal gelöscht: '+e.message); }
    finally { busy=false; }
  }
  async function downloadCloud() {
    if (busy || !session) return;
    if (!confirm('Cloud-Daten auf dieses Gerät übernehmen? Vorhandene lokale Einträge werden ersetzt. Vorher JSON-Sicherung erstellen.')) return;
    busy=true;
    try {
      const rows=await cloudRows();if (!rows.length) throw new Error('Keine Cloud-Daten vorhanden.');
      saveLocal(rows[0].kalenderdaten);cloudVersion=rows[0].aktualisiert_am;ready=true;dirty=false;originalSet.call(localStorage,VERSION_KEY,cloudVersion);originalSet.call(localStorage,DIRTY_KEY,'0');
      status('Cloud-Daten geladen. Kalender wird aktualisiert.');
      setTimeout(()=>location.reload(),800);
    } catch(e) { status('Abruf fehlgeschlagen: '+e.message); }
    finally { busy=false; }
  }
  async function uploadChanged() {
    if (!ready || !dirty || busy || !session || !navigator.onLine) return;
    busy=true;
    try {
      const t=await token(), uid=session.user.id;
      const timestamp=new Date().toISOString();
      const url=`${api}?user_id=eq.${encodeURIComponent(uid)}&aktualisiert_am=eq.${encodeURIComponent(cloudVersion)}`;
      const rows=await request(url,{method:'PATCH',headers:{'Prefer':'return=representation'},body:JSON.stringify({kalenderdaten:localData(),aktualisiert_am:timestamp})},t);
      if (!rows.length) { ready=false; status('Synchronisierung angehalten: Daten wurden auf einem anderen Gerät geändert. Bitte zuerst JSON-Sicherung erstellen und Cloud-Version prüfen.');return; }
      cloudVersion=rows[0].aktualisiert_am;dirty=false;originalSet.call(localStorage,VERSION_KEY,cloudVersion);originalSet.call(localStorage,DIRTY_KEY,'0');
      status('Änderungen mit Supabase synchronisiert.');
    } catch(e) { status('Noch nicht synchronisiert: '+e.message); }
    finally { busy=false; }
  }
  function schedule() { if (!ready) return; dirty=true;originalSet.call(localStorage,DIRTY_KEY,'1');clearTimeout(timer);timer=setTimeout(uploadChanged,1500); }
  Storage.prototype.setItem=function(k,v) {
    originalSet.call(this,k,v);
    if (this===localStorage && k===LOCAL_KEY && !applying) schedule();
  };
  async function poll() {
    if (!ready || busy || dirty || !session || !navigator.onLine) return;
    busy=true;
    try {
      const rows=await cloudRows();
      if (rows.length && rows[0].aktualisiert_am!==cloudVersion) {
        saveLocal(rows[0].kalenderdaten);cloudVersion=rows[0].aktualisiert_am;originalSet.call(localStorage,VERSION_KEY,cloudVersion);originalSet.call(localStorage,DIRTY_KEY,'0');
        status('Neue Einträge vom anderen Gerät empfangen.');
        setTimeout(()=>location.reload(),800);
      }
    } catch(e) { status('Cloud-Abfrage fehlgeschlagen: '+e.message); }
    finally { busy=false; }
  }
  function setup() {
    const host=document.getElementById('backupTab') || document.querySelector('main');
    if (!host) return;
    const card=document.createElement('div');card.className='card';card.id='pb140-sync';
    card.innerHTML=`<h2>Geräte-Synchronisierung (Supabase)</h2>
      <div id="pbSyncLogin"><label for="pbSyncEmail">Kalender-E-Mail</label><input type="email" id="pbSyncEmail" autocomplete="username">
      <label for="pbSyncPassword">Kalender-Passwort</label><input type="password" id="pbSyncPassword" autocomplete="current-password">
      <p><button type="button" class="primary" id="pbSyncSignIn">Anmelden</button></p></div>
      <div id="pbSyncControls" hidden><div class="row"><button type="button" id="pbSyncFirstUpload" hidden>Lokale Daten erstmalig hochladen</button>
      <button type="button" id="pbSyncDownload" hidden>Cloud-Daten übernehmen</button>
      <button type="button" id="pbSyncLogout">Abmelden</button></div></div>
      <p class="fine">Vor dem ersten Upload und vor dem Übernehmen immer JSON-Sicherung erstellen. Bei Konflikten wird die Synchronisierung angehalten. Änderungen werden bei bestehender Verbindung übertragen; andere Geräte prüfen etwa alle 30 Sekunden.</p>
      <p id="pbSyncStatus" class="muted" role="status" aria-live="polite"></p>`;
    host.append(card);
    $('pbSyncSignIn').onclick=signIn;$('pbSyncFirstUpload').onclick=firstUpload;$('pbSyncDownload').onclick=downloadCloud;
    $('pbSyncLogout').onclick=()=>{session=null;ready=false;dirty=false;localStorage.removeItem(SESSION_KEY);$('pbSyncLogin').hidden=false;$('pbSyncControls').hidden=true;status('Abgemeldet. Lokale Kalenderdaten bleiben erhalten.');};
    if (!configured()) {status('Publishable Key noch nicht eingetragen.');return;}
    try {session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');} catch {session=null;}
    if (session) initialize();
    window.addEventListener('online',()=>{if(dirty)uploadChanged();else poll();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
    window.addEventListener('storage',e=>{if(e.key===LOCAL_KEY && !applying) schedule();});
    setInterval(poll,30000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();

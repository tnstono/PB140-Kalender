/* Toms Kalender: Supabase Sync v7. Publishable key aus Supabase eintragen.
   Kein sb_secret / service_role verwenden. Vor Cloud-Uebernahme JSON-Backup machen. */
(() => {
  'use strict';
  const PROJECT_URL = 'https://yllqqehiahadopjqvvzt.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable__UptyJm42jvJ5YAYPIyLkA_W62jd5IK';
  const LOCAL_KEY = 'PB140_WEB_V1';
  const SESSION_KEY = 'PB140_SUPABASE_SESSION_V1';
  const VERSION_KEY = 'PB140_SUPABASE_VERSION_V1';
  const DIRTY_KEY = 'PB140_SUPABASE_DIRTY_V1';
  const BASE_KEY = 'PB140_SUPABASE_BASELINE_V7';
  const API = `${PROJECT_URL}/rest/v1/pb140_kalender`;
  const originalSet = Storage.prototype.setItem;
  let session = null, cloudVersion = null, ready = false, dirty = false;
  let busy = false, applying = false, timer = null;
  const $ = id => document.getElementById(id);
  const status = text => { if ($('pbSyncStatus')) $('pbSyncStatus').textContent = text; };
  const configured = () => /^sb_publishable_[A-Za-z0-9_-]+$/.test(PUBLISHABLE_KEY);
  const normalize = x => ({buchungen:x?.buchungen || {}, termine:Array.isArray(x?.termine)?x.termine:[], einstellungen:x?.einstellungen || {}});
  const readLocal = () => {
    let x;
    try { x = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); }
    catch { throw Error('Lokale Daten unlesbar. Bitte JSON-Sicherung pruefen.'); }
    if (x !== null && (!x || typeof x !== 'object' || Array.isArray(x))) throw Error('Ungueltige lokale Daten.');
    return normalize(x);
  };
  const stable = value => Array.isArray(value) ? value.map(stable) : (value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k,stable(value[k])])) : value);
  const equal = (a,b) => JSON.stringify(stable(normalize(a))) === JSON.stringify(stable(normalize(b)));
  const setLocal = x => { applying = true; try { originalSet.call(localStorage,LOCAL_KEY,JSON.stringify(normalize(x))); } finally { applying = false; } };
  const remember = (version, snapshot) => {
    cloudVersion = version;
    originalSet.call(localStorage,VERSION_KEY,version);
    originalSet.call(localStorage,BASE_KEY,JSON.stringify(normalize(snapshot)));
    originalSet.call(localStorage,DIRTY_KEY,'0');
    dirty = false;
  };
  async function request(url, options={}, jwt=null) {
    const headers = {'apikey':PUBLISHABLE_KEY,...(options.body ? {'Content-Type':'application/json'} : {}),...(jwt ? {'Authorization':'Bearer '+jwt} : {}),...(options.headers||{})};
    const res = await fetch(url,{...options,headers,cache:'no-store'});
    const text = await res.text(); let result;
    try { result = text ? JSON.parse(text) : null; } catch { result = text; }
    if (!res.ok) throw Error(`HTTP ${res.status}: ${result?.message || result?.msg || result?.error_description || result?.error || 'Anfrage fehlgeschlagen'}`);
    return result;
  }
  async function token() {
    if (!session) throw Error('Bitte anmelden.');
    const expiry = session.expires_at || 0;
    if (expiry && expiry * 1000 < Date.now()+60000) {
      if (!session.refresh_token) throw Error('Bitte erneut anmelden.');
      session = await request(`${PROJECT_URL}/auth/v1/token?grant_type=refresh_token`,{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});
      if (!session.expires_at && session.expires_in) session.expires_at = Math.floor(Date.now()/1000)+session.expires_in;
      originalSet.call(localStorage,SESSION_KEY,JSON.stringify(session));
    }
    return session.access_token;
  }
  async function rows() {
    return request(`${API}?select=user_id,kalenderdaten,aktualisiert_am&limit=1`,{},await token());
  }
  function controls(first,download) {
    $('pbSyncFirstUpload').hidden = !first;
    $('pbSyncDownload').hidden = !download;
  }
  async function initialize() {
    ready = false; clearTimeout(timer);
    try {
      const r = await rows();
      $('pbSyncLogin').hidden = true; $('pbSyncControls').hidden = false;
      if (!r.length) {
        cloudVersion = null; controls(true,false);
        status('Cloud noch leer. Vor dem ersten Upload JSON-Sicherung erstellen.');
        return;
      }
      const remote = normalize(r[0].kalenderdaten), local = readLocal();
      cloudVersion = r[0].aktualisiert_am;
      controls(false,true);
      const lastVersion = localStorage.getItem(VERSION_KEY);
      const baseText = localStorage.getItem(BASE_KEY);
      let base = null;
      try { if (baseText) base = JSON.parse(baseText); } catch { /* baseline invalid */ }
      if (equal(local,remote)) {
        remember(cloudVersion,remote); ready = true;
        status('Automatische Synchronisierung aktiv. Lokale Daten und Cloud sind identisch.');
      } else if (lastVersion === cloudVersion) {
        // Already paired with this exact cloud revision. Local edits are pending.
        ready = true; dirty = true; originalSet.call(localStorage,DIRTY_KEY,'1');
        status('Lokale Aenderungen erkannt. Upload wird versucht.');
        timer = setTimeout(uploadChanged,700);
      } else if (base && equal(local,base)) {
        // Cloud changed but local data have not: safe automatic download.
        setLocal(remote); remember(cloudVersion,remote); ready = true;
        status('Neue Cloud-Daten automatisch uebernommen. Kalender wird aktualisiert.');
        setTimeout(()=>location.reload(),800);
      } else {
        // Both sides differ or no reliable baseline: never overwrite automatically.
        status('Unterschiedliche Datenstaende. Automatik pausiert. Beide Geraete sichern; Cloud-Uebernahme ersetzt lokale Daten.');
      }
    } catch(e) { status('Verbindung fehlgeschlagen: '+e.message); }
  }
  async function signIn() {
    if (!configured()) { status('Bitte den gueltigen sb_publishable_-Key in der JS-Datei einsetzen.'); return; }
    const email=$('pbSyncEmail').value.trim(), password=$('pbSyncPassword').value;
    if (!email || !password) { status('Bitte E-Mail und Passwort eingeben.'); return; }
    status('Anmeldung laeuft ...');
    try {
      session = await request(`${PROJECT_URL}/auth/v1/token?grant_type=password`,{method:'POST',body:JSON.stringify({email,password})});
      if (!session.expires_at && session.expires_in) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
      originalSet.call(localStorage,SESSION_KEY,JSON.stringify(session));
      $('pbSyncPassword').value=''; await initialize();
    } catch(e) { status('Anmeldung fehlgeschlagen: '+e.message); }
  }
  async function firstUpload() {
    if (busy || cloudVersion !== null) return;
    if (!confirm('Lokale Daten erstmalig hochladen? Vorher JSON-Sicherung erstellen.')) return;
    busy=true;
    try {
      const r = await request(API,{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({user_id:session.user.id,kalenderdaten:readLocal(),aktualisiert_am:new Date().toISOString()})},await token());
      if (!r?.length) throw Error('Cloud bestaetigt Speicherung nicht.');
      remember(r[0].aktualisiert_am,readLocal());ready=true;controls(false,true);
      status('Erstupload erfolgreich. Automatische Synchronisierung aktiv.');
    } catch(e) { status('Upload fehlgeschlagen: '+e.message); }
    finally { busy=false; }
  }
  async function downloadCloud() {
    if (busy || !session) return;
    if (!confirm('ACHTUNG: Cloud-Daten ersetzen alle lokalen Buchungen und Termine dieses Geraets. JSON-Sicherung vorhanden?')) return;
    busy=true;
    try {
      const r=await rows(); if (!r.length) throw Error('Keine Cloud-Daten vorhanden.');
      const remote=normalize(r[0].kalenderdaten);
      setLocal(remote); remember(r[0].aktualisiert_am,remote);ready=true;
      status('Cloud-Daten uebernommen. Kalender wird aktualisiert.');
      setTimeout(()=>location.reload(),800);
    } catch(e) { status('Abruf fehlgeschlagen: '+e.message); }
    finally { busy=false; }
  }
  async function uploadChanged() {
    if (!ready || !dirty || busy || !session || !navigator.onLine) return;
    busy=true;
    try {
      const snapshot=readLocal(), timestamp=new Date().toISOString();
      const url=`${API}?user_id=eq.${encodeURIComponent(session.user.id)}&aktualisiert_am=eq.${encodeURIComponent(cloudVersion)}`;
      const r=await request(url,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({kalenderdaten:snapshot,aktualisiert_am:timestamp})},await token());
      if (!r?.length) {ready=false;status('Konflikt: Cloud wurde zwischenzeitlich geaendert. Kein Ueberschreiben. Bitte beide Staende sichern.');return;}
      remember(r[0].aktualisiert_am,snapshot);
      // Local changes while request was in flight must not be lost.
      if (!equal(readLocal(),snapshot)) schedule();
      else status('Aenderungen automatisch zu Supabase hochgeladen.');
    } catch(e) { status('Upload noch nicht erfolgreich: '+e.message); }
    finally { busy=false; }
  }
  function schedule() {
    if (!ready) return;
    dirty=true;originalSet.call(localStorage,DIRTY_KEY,'1');
    clearTimeout(timer);timer=setTimeout(uploadChanged,1500);
  }
  Storage.prototype.setItem=function(k,v) {
    originalSet.call(this,k,v);
    if (this===localStorage && k===LOCAL_KEY && !applying) schedule();
  };
  async function poll() {
    if (!ready || busy || dirty || !session || !navigator.onLine) return;
    busy=true;
    try {
      const r=await rows();
      if (!r.length) {ready=false;status('Cloud-Zeile fehlt. Automatik pausiert.');return;}
      if (r[0].aktualisiert_am!==cloudVersion) {
        const local=readLocal();let base=null;
        try {base=JSON.parse(localStorage.getItem(BASE_KEY)||'null');} catch {}
        if (!base || !equal(local,base)) {
          ready=false;status('Konflikt: Lokale Daten und Cloud geaendert. Nichts ueberschrieben.');return;
        }
        const remote=normalize(r[0].kalenderdaten);
        setLocal(remote);remember(r[0].aktualisiert_am,remote);
        status('Cloud-Aenderungen automatisch geladen. Kalender wird aktualisiert.');
        setTimeout(()=>location.reload(),800);
      }
    } catch(e) { status('Cloud-Abfrage fehlgeschlagen: '+e.message); }
    finally { busy=false; }
  }
  function setup() {
    const host=$('backupTab') || document.querySelector('main'); if (!host) return;
    const card=document.createElement('div');card.className='card';card.id='pb140-sync';
    card.innerHTML=`<h2>Geräte-Synchronisierung (Supabase)</h2>
      <div id="pbSyncLogin"><label for="pbSyncEmail">Kalender-E-Mail</label><input type="email" id="pbSyncEmail" autocomplete="username">
      <label for="pbSyncPassword">Kalender-Passwort</label><input type="password" id="pbSyncPassword" autocomplete="current-password">
      <p><button type="button" class="primary" id="pbSyncSignIn">Anmelden</button></p></div>
      <div id="pbSyncControls" hidden><div class="row"><button type="button" id="pbSyncFirstUpload" hidden>Lokale Daten erstmalig hochladen</button>
      <button type="button" id="pbSyncDownload" hidden>Cloud-Daten übernehmen</button>
      <button type="button" id="pbSyncLogout">Abmelden</button></div></div>
      <p class="fine">JSON-Sicherung vor Cloud-Uebernahme erstellen. Cloud-Uebernahme ersetzt lokale Eintraege. Automatischer Abgleich etwa alle 30 Sekunden bei geoeffneter App; Konflikte werden nicht automatisch ueberschrieben.</p>
      <p id="pbSyncStatus" class="muted" role="status" aria-live="polite"></p>`;
    host.append(card);
    $('pbSyncSignIn').onclick=signIn;$('pbSyncFirstUpload').onclick=firstUpload;$('pbSyncDownload').onclick=downloadCloud;
    $('pbSyncLogout').onclick=()=>{session=null;ready=false;dirty=false;clearTimeout(timer);localStorage.removeItem(SESSION_KEY);$('pbSyncLogin').hidden=false;$('pbSyncControls').hidden=true;status('Abgemeldet. Lokale Daten bleiben erhalten.');};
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

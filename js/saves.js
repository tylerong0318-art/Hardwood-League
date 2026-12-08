/* ================= SAVE FILES =================
   Everything the game keeps lives in localStorage under keys that start with "hwl-".
   Export downloads them as one JSON file; import checks the file and writes them back. */
const SAVE_APP = 'hardwood-league',
  SAVE_V = 1;
function saveKeys() {
  const a = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('hwl-')) a.push(k);
    }
  } catch (e) {}
  return a.sort();
}
function exportSave() {
  const data = {};
  for (const k of saveKeys()) data[k] = store.get(k);
  const blob = new Blob([JSON.stringify({ app: SAVE_APP, v: SAVE_V, at: new Date().toISOString(), data })], {
    type: 'application/json',
  });
  const me = SS && team(SS.user),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hardwood-league-${me ? me.ab.toLowerCase() + '-' : ''}${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Save file downloaded');
}
/* returns an error message, or null when the file was loaded */
function readSave(text) {
  let o;
  try {
    o = JSON.parse(text);
  } catch (e) {
    return 'That file isn’t a Hardwood League save.';
  }
  if (!o || o.app !== SAVE_APP || typeof o.data !== 'object' || !o.data)
    return 'That file isn’t a Hardwood League save.';
  if (o.v > SAVE_V) return 'That save is from a newer version of the game. Reload the page and try again.';
  const keys = Object.keys(o.data).filter(k => k.startsWith('hwl-'));
  if (!keys.length) return 'That save file is empty.';
  for (const k of saveKeys()) store.del(k);
  for (const k of keys) store.set(k, o.data[k]);
  return null;
}
function importSave(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    if (SS && !confirm('Load this save? It replaces your current franchise, settings and trophies on this device.'))
      return;
    const err = readSave(String(r.result));
    if (err) {
      toast(err);
      return;
    }
    toast('Save loaded. Reloading…');
    setTimeout(() => location.reload(), 600);
  };
  r.readAsText(file);
}
function saveIO() {
  const v = $('#v-season');
  if (!v || v.querySelector('.save-io')) return;
  const d = document.createElement('div');
  d.className = 'panel save-io';
  d.innerHTML = `<div><h3>Save file</h3><p class="note">Your franchise is saved in this browser. Download a copy to back it up or move it to another computer.</p></div>
    <div class="row"><button id="svOut"${saveKeys().length ? '' : ' disabled'}>Download save</button><label class="btnlike">Load save…<input type="file" accept=".json,application/json" id="svIn" hidden></label></div>`;
  v.appendChild(d);
  $('#svOut').onclick = exportSave;
  $('#svIn').onchange = e => {
    importSave(e.target.files[0]);
    e.target.value = '';
  };
}
{
  const base = renderSeason;
  renderSeason = function () {
    base.apply(this, arguments);
    saveIO();
  };
}

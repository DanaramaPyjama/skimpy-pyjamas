// Skimpy Pyjamas Extras 3.3
// 1. The cast in the player: who's in what's playing. Loaded once for each title.
let now = null, people = [];

// "count" is empty until there's a cast to show; "status" says why.
function show(list, status) {
  people = list;
  app.set("count", list.length ? String(list.length) : "");
  app.set("status", status);
  app.refresh("people");
}

async function item(id) {
  const got = await app.jellyfin("/Items", { ids: id, fields: "People" });
  return got && got.Items && got.Items[0];
}

function photo(p) {
  if (!p.Id || !p.PrimaryImageTag) return undefined;
  try { return app.image({ Id: p.Id, ImageTags: { Primary: p.PrimaryImageTag } }, "Primary") || undefined; } catch (_) { return undefined; }
}

// Shorter character names: Keiko "Silica" Ayano becomes Silica, and "(voice)" goes.
function character(role) {
  const r = String(role || "").replace(/\s*\((?:voice|uncredited|[^)]*version)\)/gi, "").trim();
  const nick = r.match(/["“]([^"”]+)["”]/);
  return nick ? nick[1].trim() : r;
}

async function load(id) {
  const it = await item(id);
  if (!it) return [];
  const own = it.People || [];
  const of = (list, type) => list.filter((p) => p.Type === type);
  let list = [...of(own, "GuestStar"), ...of(own, "Actor")];
  if (it.Type === "Episode" && it.SeriesId) {        // then the show's regulars
    try { const show = await item(it.SeriesId); list = list.concat(of((show && show.People) || [], "Actor")); } catch (_) {}
  }
  const seen = {};
  return list.filter((p) => p.Name && !seen[p.Name] && (seen[p.Name] = true)).slice(0, 30)
    .map((p, i) => ({ id: "p" + i + "-" + (p.Id || p.Name), title: p.Name, label2: character(p.Role) || (p.Type === "GuestStar" ? "Guest star" : ""), thumb: photo(p) }));
}

app.list("people", () => people, { style: "poster", onSelect: () => {} });

app.on("playback", async (e) => {
  watched(e);
  const id = e && e.id;
  if (!id || id === now) return;                     // this also runs every 10 seconds
  now = id;
  show([], "Loading the cast…");
  try {
    const found = await load(id);
    if (now !== id) return;                          // the next episode has started
    show(found, found.length ? "" : "Your server doesn't list a cast for this.");
  } catch (x) {
    if (now !== id) return;
    now = null;                                      // try again at the next update
    show([], "Couldn't load the cast: " + String((x && x.message) || x));
  }
});
show([], "Waiting for something to play.");

// 2. The beat for the skin's glow. Skins can't repeat an animation, so this switches on and off for ever.
// Each speed has its own word and time, and the same pair is in the skin's home.includes.xml.
const SPEEDS = { slow: ["slow", 2000], normal: ["on", 1200], fast: ["fast", 700] };      // milliseconds each way
let beat = false, next = 0, timer = null, speed = null;
function tick() {
  const [word, time] = SPEEDS[speed];
  beat = !beat;
  app.set("beat", beat ? word : "");
  next = Math.max(next + time, Date.now() + time / 2);      // keeps time even if one tick is late
  timer = setTimeout(tick, next - Date.now());
}
function pulse(chosen) {
  const want = chosen === "still" || SPEEDS[chosen] ? chosen : "normal";
  if (want === speed) return;
  if (timer !== null) clearTimeout(timer);
  timer = null; speed = want; beat = false; next = Date.now();
  app.set("beat", "");
  if (speed !== "still") tick();                            // Still runs no timer at all
}

// 3. How the skin looks. Empty means the normal look, so the skin is fine without this add-on too.
function looks() {
  const is = (id) => app.settings.get(id);
  app.set("rows", ["lean", "wall", "strip"].includes(is("rows")) ? is("rows") : "flat");
  app.set("shape", ["portrait", "landscape"].includes(is("shape")) ? is("shape") : "");
  app.set("library", is("library") === "shelf" ? "shelf" : "");
  app.set("small", is("size") === "small" ? "yes" : "");
  app.set("glow", ["blue", "purple", "gold", "cyan", "pink", "mint", "poster"].includes(is("glow")) ? is("glow") : "");
  app.set("plaintext", is("shadows") === false || is("shadows") === "false" ? "yes" : "");
  app.set("noglide", homeMoves() ? "" : "yes");
  drift("home", homeMoves());
  pulse(is("pulse"));
  saverWait();
}

// The Blu-ray shelf: "logos" is "wait" while a collection's cases and logos load, and the skin shows a plain shelf until then.
// The skin runs this when a collection opens. One you've been in already loads faster, so it waits less.
const loaded = {};
let logos = null;
app.on("shelf", (title) => {
  if (logos !== null) clearTimeout(logos);
  app.set("logos", "wait");
  logos = setTimeout(() => { logos = null; if (title) loaded[title] = true; app.set("logos", ""); }, title && loaded[title] ? 900 : 2000);
});

// 4. The screensaver. When no video has played for a while, the skin covers Home with artwork from Home's own lists.
// Add-ons can't open a page by themselves, so the skin draws it. This says when, and picks the pictures.
const EACH = 15000, FRESH = 30 * 60000, FIELDS = "Genres,ProductionYear";
let saver = null, scene = "", turn = 0, moving = [], art = [], artAt = 0, side = false, video = { open: false, at: 0, state: "" };
const saverNote = (t) => { try { console.log("Screensaver: " + t); } catch (_) {} };
// A video counts as open until it stops. If one was playing and Realfin has said nothing for a minute, it has gone.
const watching = () => video.open && !(video.state === "playing" && Date.now() - video.at > 60000);
function saverWait() {
  if (saver !== null) clearTimeout(saver);
  const minutes = parseFloat(app.settings.get("saver"));
  if (!minutes) { saver = null; if (scene) wake(); return; }
  saver = setTimeout(() => { saver = null; if (scene || watching()) saverWait(); else sleep(); }, minutes * 60000);
}

// Continue Watching, Next Up, then the newest in each of the server's lists: what Home shows. One list failing doesn't matter.
async function ask(path, query) {
  try { const got = await app.jellyfin(path, { limit: 20, fields: FIELDS, ...query }); return (Array.isArray(got) ? got : (got && got.Items) || []).filter(Boolean); }
  catch (x) { saverNote(path + ": " + String((x && x.message) || x)); return []; }
}
function picture(id, type, tag) {
  if (!id || !tag) return "";
  try { return app.image(type === "Backdrop" ? { Id: id, BackdropImageTags: [tag], ImageTags: {} } : { Id: id, ImageTags: { [type]: tag }, BackdropImageTags: [] }, type) || ""; } catch (_) { return ""; }
}
function slide(i) {
  const show = i.Type === "Episode", own = (i.BackdropImageTags || [])[0], from = (i.ParentBackdropImageTags || [])[0];
  const back = own ? picture(i.Id, "Backdrop", own) : picture(i.ParentBackdropItemId, "Backdrop", from);
  const logo = picture(i.Id, "Logo", (i.ImageTags || {}).Logo) || picture(i.ParentLogoItemId, "Logo", i.ParentLogoImageTag);
  const title = (show && i.SeriesName) || i.Name || "";
  const line = show ? [] : [i.ProductionYear,      // nothing about the episode, just the show
    (i.Genres || []).slice(0, 2).join(", ")];
  return { back, logo, title, line: line.filter(Boolean).join("  ·  ") };
}
function shuffle(list) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }
async function artwork() {
  if (art.length && Date.now() - artAt < FRESH) return;
  const views = (await ask("/UserViews", {})).filter((v) => !v.CollectionType || ["movies", "tvshows", "homevideos"].includes(v.CollectionType)).slice(0, 16);
  const lists = await Promise.all([ask("/UserItems/Resume", { mediaTypes: "Video" }), ask("/Shows/NextUp", { enableResumable: false }), ...views.map((v) => ask("/Items/Latest", { parentId: v.Id }))]);
  const seen = {}, found = [];
  lists.forEach((l) => l.forEach((i) => { const s = slide(i); if (s.back && s.title && !seen[s.title]) { seen[s.title] = true; found.push(s); } }));
  saverNote(views.length + " lists, " + lists.reduce((n, l) => n + l.length, 0) + " titles, " + found.length + " with artwork");
  if (found.length) { art = shuffle(found); artAt = Date.now(); turn = 0; }
}
function turnPage() {
  if (turn >= art.length) { const last = art[art.length - 1]; shuffle(art); if (art.length > 1 && art[0] === last) art.push(art.shift()); turn = 0; }
  const s = art[turn++];
  app.set("words", "");                              // they fade out, then change with the picture and come back on the other side
  later(() => { side = !side; app.set("art", s.back); app.set("artlogo", s.logo); app.set("arttitle", s.title); app.set("artline", s.line); app.set("right", side ? "yes" : ""); }, 750);
  later(() => app.set("words", "yes"), 2300);
}
function repeat(f, first, wait) { const slot = moving.length; const go = () => { f(); moving[slot] = setTimeout(go, wait); }; moving.push(setTimeout(go, first)); }
const later = (f, ms) => moving.push(setTimeout(f, ms));
// The skin moves pictures in a slow circle, closer and away: each of these goes back and forth, at different times.
// The background on Home and Details takes twice as long as the screensaver, where moving also helps against burn-in. The skin has the same times.
const DRIFTS = {
  home: [["homeacross", 0, 32000], ["homedown", 16000, 32000], ["homenear", 0, 48000]],
  saver: [["across", 0, 16000], ["down", 8000, 16000], ["near", 0, 24000]],
};
const drifting = { home: [], saver: [] };
function drift(which, on) {
  if (on === drifting[which].length > 0) return;
  drifting[which].forEach((t) => clearTimeout(t)); drifting[which] = [];
  if (on) DRIFTS[which].forEach(([name, first, ms], slot) => {
    let way = false; const go = () => { way = !way; app.set(name, way ? "on" : ""); drifting[which][slot] = setTimeout(go, ms); };
    drifting[which][slot] = setTimeout(go, first);
  });
}
const homeMoves = () => !(app.settings.get("glide") === false || app.settings.get("glide") === "false");

// Home fades to black, the first picture loads behind it, then the black clears.
async function sleep() {
  const mine = {}; sleeping = mine;
  await artwork();
  if (sleeping !== mine) return;                     // someone moved, or started a video, while the lists were loading
  if (!art.length) { saverNote("no artwork to show"); sleeping = null; saverWait(); return; }
  saverNote("starting"); app.set("dark", "yes");
  later(() => { scene = "art"; app.set("scene", scene); turnPage(); }, 800);
  later(() => { app.set("dark", ""); drift("saver", true); repeat(turnPage, EACH, EACH); }, 3400);
}
let sleeping = null;
function wake() {
  if (scene) saverNote("closed");
  sleeping = null; scene = ""; app.set("scene", ""); app.set("dark", ""); app.set("words", "");
  moving.forEach((t) => clearTimeout(t)); moving = [];
  drift("saver", false);
  saverWait();
}
function watched(e) {
  if (!e) return;
  const was = video.open;
  video = { open: e.state !== "stopped", at: Date.now(), state: e.state };
  if (was !== video.open) wake();
}
app.on("wake", wake);
app.on("here", () => { if (!scene) wake(); });       // moving between rows on Home. The rows being hidden can set this off too, so it never closes the screensaver

["scene", "dark", "words", "right", "across", "down", "near", "art", "artlogo", "arttitle", "artline"].forEach((n) => app.set(n, ""));
app.on("setting", looks);
looks();

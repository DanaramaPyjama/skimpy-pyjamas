// Skimpy Pyjamas Extras 1.4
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
  app.set("small", is("size") === "small" ? "yes" : "");
  app.set("glow", ["blue", "purple", "gold", "cyan", "pink", "mint", "poster"].includes(is("glow")) ? is("glow") : "");
  app.set("plaintext", is("shadows") === false || is("shadows") === "false" ? "yes" : "");
  pulse(is("pulse"));
}
app.on("setting", looks);
looks();

/* ETS Community Map: ed-website.js. The Website panel: a simple website for the group, with its maps behind Explore buttons.
   Everything here is kept in data/website.json and published with the map. index.html (the website) only reads it.
   The website belongs to the main map: an event or interior folder doesn't get its own.

   website.json:
     timeZone   for "Open now" when site.csv has no TIME_ZONE      look     { theme, primary, accent, bg, banner }
     text       every phrase on the page, by name                   hours    [{ day, closed, open, close }] Monday first
     closures   [{ date, note }] one-off closed days (hidden once the date passes)
     places     [{ id, name, when, text, address, photo, explore }]: the big picture and the cards under it.
                explore: "main" (the whole map), an event or interior folder name, or "" (a picture and card only)
     layout     classic, mapfirst, magazine or bento: how the blocks are laid out
     blocks     [{ id, type, hidden, ... }] the page, top to bottom: whatsOn, hero (withHours), hours, map (count,
                categories, photo: the map picture and random places from it), places, tours, exhibits, events,
                text (eyebrow, title, body, photo, flip, button, link), photo (photo, caption), support, contact
     map        { exhibitsFolder ("main" or a folder), exhibits (a category code), tours }
     link       { label, url } an extra button in the Support section
   Wording can say {place}: it becomes the place's name (site.csv PLACE). The site's icon is the area's outline unless
   look.logo is set. Inside this panel's preview the page can be arranged by hand: see ETSWebsite below.
   Events aren't typed here: the website shows the map's Happenings (data/happenings.csv), with a What's On strip
   for what's on now or this week. The exhibit cards and tours come from a map too. */
(function () {
  "use strict";
  const ED = window.ETSEditor, { esc, ui, h } = ED;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const THEMES = [["brick", "Brick", "#6e2a1f", "#c9973f", "#f5efe4"], ["canal", "Canal", "#1f4e5f", "#d9a441", "#f2f0ea"], ["archive", "Archive", "#3a3a32", "#b8863b", "#f3eee3"], ["meadow", "Meadow", "#3d5f2f", "#d98a3a", "#f3f2e8"]];
  const ZONES = [["America/New_York", "Eastern"], ["America/Chicago", "Central"], ["America/Denver", "Mountain"], ["America/Phoenix", "Arizona"], ["America/Los_Angeles", "Pacific"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"]];

  const W = () => ED.data.website || {};
  const has = () => !!(W().text);
  // one change to website.json (one Undo step)
  const edit = (fn, label) => ED.change("website.json", f => { if (!f.data || typeof f.data !== "object") f.data = {}; fn(f.data); }, label);
  const setPath = (path, value, label) => edit(d => { const keys = path.split("."); let o = d; keys.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; }); o[keys[keys.length - 1]] = value; }, label);
  const T = k => (W().text || {})[k] || "";
  const flag = (obj, k, d) => obj && obj[k] != null ? !!obj[k] : d;
  const newId = (p, list) => { const used = new Set((list || []).map(x => x.id)); for (let n = 1; ; n++) { const id = p + "-" + String(n).padStart(3, "0"); if (!used.has(id)) return id; } };
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const mapHasSomething = () => ED.data.items.length > 0 || !!(ED.data.map && (ED.data.map.outline || ED.data.map.backdrop));
  // where Explore can go: the whole map, and every interior or event folder the map knows about
  function targets() {
    const folders = new Set((ED.interiorFolders ? ED.interiorFolders() : []).concat(ED.data.happenings.map(r => r.FOLDER).filter(Boolean)).map(s => String(s).toLowerCase()));
    (W().places || []).forEach(p => { if (p.explore && p.explore !== "main") folders.add(p.explore); });
    return [["", "No map (a picture and its card only)"], ["main", "The whole map" + (mapHasSomething() ? "" : " (empty so far)")]].concat([...folders].sort().map(f => [f, "Inside: " + f]));
  }

  // older website files: Historic Sites become places
  function upgrade(d) {
    if (!d.places && Array.isArray(d.sites)) d.places = d.sites.map(s => ({ id: s.id, name: s.name, when: s.when || "", text: s.text || "", address: s.address || "", photo: "", explore: "" }));
    delete d.sites;
    d.sections = d.sections || {}; if (d.sections.places == null) d.sections.places = d.sections.sites != null ? d.sections.sites : true; delete d.sections.sites;
    if (d.map) { if (!d.map.exhibitsFolder) d.map.exhibitsFolder = "main"; delete d.map.show; delete d.map.tall; delete d.map.url; }
    d.text = d.text || {}; if (d.text.exploreBtn == null) d.text.exploreBtn = "Explore"; if (d.text.whatsOn == null) d.text.whatsOn = "What's on";
    if (!Array.isArray(d.blocks)) {        // before blocks: the old fixed page, with its sections on or off
      const S = d.sections || {}, off = k => S[k] === false;
      d.layout = d.layout || "classic";
      d.blocks = [{ type: "whatsOn", hidden: off("whatsOn") }, { type: "hero", withHours: true }, { type: "map", hidden: true }, { type: "places", hidden: off("places") }, { type: "tours" }, { type: "exhibits" }, { type: "events", hidden: off("events") }, { type: "support", hidden: off("support") }, { type: "contact" }].map((b, i) => Object.assign({ id: "B" + (i + 1) }, b));
    }
    delete d.sections;
    const t = d.text;
    if (t.placesTitle == null) { t.placesEyebrow = t.mapEyebrow || "Explore"; t.placesTitle = t.mapTitle || "Take a look around"; t.placesSub = t.mapSub || ""; t.mapEyebrow = "The map"; t.mapTitle = "Discover {place}"; t.mapSub = "Tap a place to learn about it, or explore the whole map."; }
    if (t.discoverTitle == null) t.discoverTitle = "Places to discover";
    if (t.storiesTitle == null) { t.storiesEyebrow = "Stories"; t.storiesTitle = "Stories from {place}"; t.storiesSub = ""; }
    // the old Support block becomes Boxes with Buttons, with its words, boxes and button
    (d.blocks || []).forEach(b => {
      if (b.type !== "support") return;
      const L = d.link || {}, boxes = [1, 2, 3].map(n => ({ title: t["c" + n + "h"] || "", text: t["c" + n + "p"] || "", button: "", link: "", photo: "" })).filter(c => c.title || c.text);
      Object.assign(b, { type: "cards", eyebrow: t.supEyebrow || "Support", title: t.supTitle || "Help keep {place} going", sub: "", cards: boxes.length ? boxes : [{ title: "Volunteer", text: "", button: "", link: "", photo: "" }], buttons: L.label && L.url ? [{ label: L.label, link: L.url }] : [] });
      if (b.menu == null || b.menu === "") b.menu = "Support";
    });
    d.version = 4;
    return d;
  }

  const TYPES = { whatsOn: "What's On Strip", hero: "Welcome Header", hours: "Hours and Visiting", map: "Map + Random Places", places: "Hand-Picked Places", stories: "Stories", tours: "Tours and Trails", exhibits: "Exhibit Cards", events: "Events", text: "Text and Photo", cards: "Boxes with Buttons", communities: "Communities", photo: "Big Photo", plan: "Plan Your Visit", spots: "Photo Spots", communities: "Communities", support: "Support", contact: "Contact" };
  // what each block is, in three short lines: what visitors see, where it gets its content, and where to change it
  const INFO = {
    hero: ["The top of the page: a small label, the headline, a line under it, a short blurb and buttons. Can have the hours card beside it.", "The words you type, and the banner photo.", "Click the words on the preview. The banner photo and colors: Look and Colors."],
    whatsOn: ["A thin bar of what's on now or this week. With nothing this week, the next things coming up.", "Your Happenings.", "The Happenings panel. How far ahead to look: this block's settings."],
    hours: ["Opening hours, Open Now, address and phone. Hidden from visitors when it's empty.", "The hours and closed days in this block's settings, and the address and phone in Your Place.", "This block's settings. Delete the block if there's no office or visitor center."],
    map: ["A picture of your map (or a photo) with an Explore button, and a few random places under it that change each visit.", "Your map's Places that have a photo. Categories hidden on the map and Plan Your Visit categories are left out.", "Places: the Items panel. How many, and which categories: this block's settings."],
    places: ["A few places you pick by hand, each with a big picture and an Explore button that opens a map: the main map or an inside map.", "Typed in this block's settings. Not read from your map's markers.", "This block's settings. Inside maps: the Items panel, a place's Inside This Place."],
    stories: ["Story cards that open as full articles, with Next and Back for a series.", "Items with Kind: Story.", "Items → + Story. How many and which series: this block's settings."],
    tours: ["Your tours and trails, each with a Start button that opens it on the map.", "The Tours and Trails panel.", "The Tours and Trails panel. Which map they come from: this block's settings."],
    exhibits: ["Cards for exhibits, each opening its card.", "Places in one category on one map (often an inside map).", "This block's settings: which map, and which category."],
    events: ["Upcoming happenings, newest first, and the count beside Events in the menu.", "Your Happenings.", "The Happenings panel. The menu count: this block's settings."],
    text: ["Your own words, with an optional photo and buttons. Good for an intro, Getting Here, or How Can I Help.", "Typed on the page.", "Click the words on the preview. Photo and buttons: this block's settings."],
    communities: ["A card for each town or community, opening its own page: its history and photos, then What's Here: every place, story and photo spot in or near it, nearest first.", "Places in a category marked These Are Communities (Items panel). Their Text is the history; Short Preview is the line on the card.", "Items: the community places, and In Community on everything that belongs to one. Which communities show: this block's settings."],
    cards: ["A heading, then a row of boxes. Each box has a title, text, an optional photo and its own button. Good for ways to help, or links to other projects like a cemetery survey.", "Typed on the page.", "Click the words on the preview. Boxes, photos and buttons: this block's settings."],
    photo: ["One big photo with a caption.", "The photo you add.", "Change Photo on the preview."],
    plan: ["Places to eat, stay and so on, by category, with today's hours and Open or Closed right now.", "Places in the categories you pick (usually ones Hidden on the Map Until Turned On).", "The places: Items panel (hours: Set Day by Day). Categories: this block's settings."],
    spots: ["A strip of photos from your Photo Spots, like Best Views. Tap one for its card and See It on the Map.", "Items with Kind: Photo Spot that have a photo.", "Items → + Photo Spot. How many and the order: this block's settings."],
    support: ["An older Support block. It turns into Boxes with Buttons when the editor opens.", "", ""],
    contact: ["Address, phone, email and a map link.", "Your Place (address, phone, email), and this block's heading and note.", "Your Place, and this block's settings."]
  };

  const LAYOUTS = {
    classic: { name: "Classic", text: "A welcome header with the hours beside it, then everything else down the page.", order: ["whatsOn", "hero", "map", "places", "tours", "exhibits", "events", "support", "contact"], withHours: true },
    mapfirst: { name: "Map First", text: "The map is the header, with the place name over it. Made for visitors deciding where to go.", order: ["map", "whatsOn", "hours", "events", "stories", "places", "exhibits", "tours", "support", "contact"], withHours: false },
    magazine: { name: "Magazine", text: "Big headlines, ruled sections and a photo beside the title, like a printed magazine.", order: ["hero", "whatsOn", "stories", "events", "map", "places", "exhibits", "tours", "hours", "support", "contact"], withHours: false },
    bento: { name: "Bento", text: "Tiles of different sizes: hours, the map and events side by side. Modern and compact.", order: ["hero", "whatsOn", "hours", "map", "events", "tours", "places", "exhibits", "support", "contact"], withHours: false }
  };
  const blockId = list => { const used = new Set((list || []).map(b => b.id)); for (let n = 1; ; n++) if (!used.has("B" + n)) return "B" + n; };
  function presetBlocks(name, have) {        // the layout's suggested order for the blocks already there: nothing added, nothing hidden
    const L = LAYOUTS[name] || LAYOUTS.classic, pool = (have || []).slice(), out = [];
    L.order.forEach(type => { let i; while ((i = pool.findIndex(b => b.type === type)) >= 0) out.push(pool.splice(i, 1)[0]); });
    pool.forEach(b => { const at = out.findIndex(x => x.type === "contact"); out.splice(at >= 0 ? at : out.length, 0, b); });
    return out;
  }
  // what the site is for decides the blocks it starts with (everything can be added, moved or removed later)
  const PURPOSES = {
    town: { name: "A Town, County or Parish", text: "Places, stories, communities and where to eat and stay.", blocks: ["map", "whatsOn", "hero", "text", "communities", "stories", "plan", "spots", "tours", "events", "cards", "contact"] },
    museum: { name: "A Museum or Historic Site", text: "Hours, exhibits, an inside map, tours and events.", blocks: ["whatsOn", "hero", "hours", "places", "exhibits", "tours", "events", "map", "cards", "contact"] },
    event: { name: "An Event or Festival", text: "What's on, the map, where to eat and stay, and how to reach you.", blocks: ["hero", "whatsOn", "events", "map", "plan", "tours", "cards", "contact"] }
  };

  function starter(layout, purpose) {
    const P = PURPOSES[purpose] || PURPOSES.town;
    let types = P.blocks.slice();
    if (layout === "mapfirst") { types = types.filter(t => t !== "hero"); types = ["map"].concat(types.filter(t => t !== "map")); }
    else if (types[0] === "map") types = types.slice(1, 4).concat(["map"], types.slice(4));
    const blocks = [];
    types.forEach(type => { const b = Object.assign({ id: blockId(blocks), type }, JSON.parse(JSON.stringify(blockDefaults[type] || {}))); if (type === "hero") b.withHours = purpose === "museum" && layout === "classic";
      if (type === "text") Object.assign(b, { eyebrow: "About", title: "Welcome to {place}", body: "Two or three sentences: what {place} is, where it is (how far from the nearest cities), and why it's worth the trip." });
      if (type === "cards" && purpose === "museum") Object.assign(b, { eyebrow: "Support", title: "Help keep {place} going", cards: [{ title: "Volunteer", text: "", button: "", link: "", photo: "" }, { title: "Donate", text: "", button: "", link: "", photo: "" }, { title: "Become a member", text: "", button: "", link: "", photo: "" }] });
      blocks.push(b); });
    return {
      purpose: purpose || "town",
      version: 4, layout: layout || "mapfirst", timeZone: "America/New_York", look: { theme: "map", primary: "", accent: "", bg: "", banner: "", logo: "" },
      text: {
        brand: "{place}", brandSub: "", heroEyebrow: "Welcome to {place}", heroTitle: "Discover {place}.", heroSub: "Places to see, things to do, and what's happening this week.", heroBlurb: "",
        visitTitle: "Hours and info", admission: "", hoursNote: "", ctaMap: "Explore the map", ctaEx: "See the exhibits",
        address: "", phone: "", email: "", mail: "",
        mapEyebrow: "The map", mapTitle: "Discover {place}", mapSub: "Tap a place to learn about it, or explore the whole map.", discoverTitle: "Places to discover", navMap: "Explore", exploreBtn: "Explore the map",
        placesEyebrow: "Explore", placesTitle: "Take a look inside", placesSub: "Pick a place, then press Explore to walk through it.",
        toursTitle: "Walk it your way", toursSub: "Pick a tour and the map leads the way.",
        exEyebrow: "Exhibits", exTitle: "What you'll see", exSub: "",
        whatsOn: "What's on", eventsTitle: "Coming up in {place}", eventsSub: "",
        storiesEyebrow: "Stories", storiesTitle: "Stories from {place}", storiesSub: "The people, places and moments that made {place}.",
        supEyebrow: "Support", supTitle: "Help keep {place} going", c1h: "Volunteer", c1p: "", c2h: "Donate", c2p: "", c3h: "Spread the word", c3p: "",
        contactTitle: "Get in touch", contactBody: "", footer: "© {place}"
      },
      hours: DAYS.map(d => ({ day: d, closed: true, open: "10:00", close: "16:00" })),
      closures: [], places: [],
      blocks,
      map: { exhibitsFolder: "main", exhibits: "", tours: true },
      link: { label: "", url: "" }
    };
  }

  let purpose = "town";       // the start screen's "what is it for?" choice
  /* ---------- the live preview, shown where the map usually is ---------- */
  let phone = false, arrange = true;
  function previewUrl() {
    const u = new URL("index.html", location.href);
    u.searchParams.set("draft", "1");
    if (ED.SAMPLE) u.searchParams.set("sample", ED.SAMPLE);
    return u.toString();
  }
  function showPreview() {
    if (ED.EVENT) return;
    const wrap = document.querySelector(".ed-mapwrap"); if (!wrap) return;
    let box = document.getElementById("edWebPrev");
    if (!box) {
      box = h("div", "ed-webprev"); box.id = "edWebPrev";
      box.innerHTML = '<div class="ed-webprev-bar"><b>Website Preview</b><span>Updates as you edit. Visitors see it after you publish.</span><span class="ed-grow"></span>' +
        '<button type="button" class="ed-btn ed-small" data-arr="1"></button><button type="button" class="ed-btn ed-small" data-size="1"></button><button type="button" class="ed-btn ed-small" data-open="1">Open in New Tab</button></div><div class="ed-webprev-stage"><iframe title="Website preview"></iframe></div>';
      box.querySelector("[data-open]").addEventListener("click", ED.preview);
      box.querySelector("[data-size]").addEventListener("click", () => { phone = !phone; sizeBtn(box); });
      box.querySelector("[data-arr]").addEventListener("click", () => { arrange = !arrange; sizeBtn(box); const f = box.querySelector("iframe"); try { f.contentWindow.ETSWebsiteArrange(arrange); } catch (e) { /* not loaded yet */ } });
      wrap.appendChild(box);
      if (window.ResizeObserver) new ResizeObserver(() => fitPreview(box)).observe(box.querySelector(".ed-webprev-stage"));
    }
    sizeBtn(box);
    const f = box.querySelector("iframe"); if (f.getAttribute("src") !== previewUrl()) f.src = previewUrl();
    box.hidden = false;
  }
  // on a computer the preview is drawn at a real desktop width (1280) and shrunk to fit, so tiles side by side look the way visitors see them
  const DESK = 1280;
  function fitPreview(box) {
    const st = box.querySelector(".ed-webprev-stage"), f = box.querySelector("iframe"); if (!st || !f) return;
    if (phone || st.clientWidth >= DESK) { f.style.width = f.style.height = f.style.transform = ""; return; }
    const k = st.clientWidth / DESK;
    f.style.width = DESK + "px"; f.style.height = Math.round(st.clientHeight / k) + "px"; f.style.transform = "scale(" + k + ")";
  }
  function sizeBtn(box) { box.classList.toggle("phone", phone); fitPreview(box); box.querySelector("[data-size]").textContent = phone ? "Computer Size" : "Phone Size"; const a = box.querySelector("[data-arr]"); a.textContent = arrange ? "Arranging: On" : "Arranging: Off"; a.classList.toggle("ed-primary", arrange); }
  function hidePreview() { const box = document.getElementById("edWebPrev"); if (box) box.hidden = true; }
  // a change made here reaches the preview through the browser's storage; a photo upload doesn't, so nudge it
  function nudge() { const f = document.querySelector("#edWebPrev iframe"); try { if (f && f.contentWindow && f.contentWindow.ETSWebsiteRefresh) f.contentWindow.ETSWebsiteRefresh(); } catch (e) { /* fine */ } }

  /* ---------- the panel ---------- */
  ED.panel("website", {
    title: "Website",
    onShow: showPreview,
    onHide: () => { hidePreview(); ED.closeInspector(); },
    render(side) {
      ui.head(side, "Website", "A simple website for your group: hours, events, how to reach you, and Explore buttons that open your maps. It's published along with the map.");
      if (ED.EVENT) {
        side.appendChild(h("div", "ed-teach", "<div><b>The website belongs to the main map</b><p>This folder's map can be opened from it: give a place on the website an Explore button that opens <b>" + esc(ED.EVENT) + "</b>.</p></div>"));
        ui.buttons(side, [{ text: "Open the Main Map's Website", primary: true, onClick: () => { location.href = "edit.html?" + new URLSearchParams(Object.assign(ED.SAMPLE ? { sample: ED.SAMPLE } : {}, { panel: "website" })).toString(); } }]);
        return;
      }
      let b0;
      if (!has()) {
        side.appendChild(h("div", "ed-teach", "<div><b>No website yet</b><p>Start one and fill in your hours and contact details. It doesn't need a map: add maps later and they get Explore buttons. Events come from Happenings, and exhibit cards and tours come straight from your maps, so nothing is typed twice.</p></div>"));
        side.appendChild(h("div", "ed-label ed-sub", "1. What Is It For?"));
        const pg = h("div", "ed-webthemes ed-purpose");
        pg.innerHTML = Object.entries(PURPOSES).map(([k, P]) => '<button type="button" class="ed-webtheme' + (k === purpose ? " on" : "") + '" data-purpose="' + k + '"><b>' + esc(P.name) + "</b><small>" + esc(P.text) + "</small></button>").join("");
        pg.querySelectorAll("[data-purpose]").forEach(x => x.addEventListener("click", () => { purpose = x.dataset.purpose; ED.rerender(); }));
        side.appendChild(pg);
        b0 = h("div", "ed-webthemes ed-layouts"); side.appendChild(h("div", "ed-label ed-sub", "2. Pick a Layout to Start With"));
        b0.innerHTML = Object.entries(LAYOUTS).map(([k, L]) => '<button type="button" class="ed-webtheme" data-start="' + k + '">' + layoutArt(k) + "<b>" + esc(L.name) + "</b><small>" + esc(L.text) + "</small></button>").join("");
        b0.querySelectorAll("[data-start]").forEach(x => x.addEventListener("click", () => { edit(d => Object.assign(d, starter(x.dataset.start, purpose)), "start the website"); ED.rerender(); }));
        side.appendChild(b0);
        ui.note(side, "Any layout can be changed later, and every block can be moved, hidden or added on the page itself.");
        ui.buttons(side, [{ text: "Load a Website File…", onClick: loadFile }]);
        return;
      }
      ensure();
      side.appendChild(h("div", "ed-teach", "<div><b>Arrange it right on the page</b><p>In the preview, drag a block by its name, ⚙ opens everything about that block, and ⋯ moves, sizes, hides or deletes it. + Add a Block Here goes between blocks. Click any words to type over them, and use Change Photo on any picture. ⚙ opens a block's settings here.</p></div>"));
      locationSection(side); lookSection(side); blocksSection(side); fileSection(side);
    }
  });

  /* ---------- where: the place's name, its outline, and the site's icon ---------- */
  function outlineSvg(size, color) {
    const o = ED.data.map && ED.data.map.outline; if (!o) return "";
    const feats = o.type === "FeatureCollection" ? o.features : [o], rings = [];
    feats.forEach(f => { const g = f && (f.geometry || f); if (!g) return; if (g.type === "Polygon") rings.push(g.coordinates[0]); else if (g.type === "MultiPolygon") g.coordinates.forEach(q => rings.push(q[0])); else if (g.type === "LineString") rings.push(g.coordinates); });
    if (!rings.length) return "";
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, ls = 0, n = 0; rings.forEach(r => r.forEach(q => { ls += q[1]; n++; }));
    const k = Math.cos(ls / n * Math.PI / 180), pr = q => [q[0] * k, -q[1]];
    rings.forEach(r => r.forEach(q => { const [x, y] = pr(q); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }));
    const sc = size / Math.max(maxX - minX, maxY - minY || 1e-9), ox = (size - (maxX - minX) * sc) / 2, oy = (size - (maxY - minY) * sc) / 2;
    return '<svg viewBox="0 0 ' + size + " " + size + '" width="56" height="56"><path fill="' + esc(color) + '" d="' + rings.map(r => "M" + r.filter((_, i) => i % Math.max(1, Math.floor(r.length / 160)) === 0).map(q => { const [x, y] = pr(q); return ((x - minX) * sc + ox).toFixed(1) + " " + ((y - minY) * sc + oy).toFixed(1); }).join("L") + "Z").join("") + '"/></svg>';
  }
  function locationSection(side) {
    const b = ui.section(side, "Your Place", { open: !String(ED.site("PLACE") || "").trim() || !(ED.data.map && ED.data.map.outline) });
    ui.text(b, "Its Name", ED.site("PLACE"), v => { ED.setSite("PLACE", v.trim(), "place name"); ED.rerender(); }, "One name for the map and the website. Anywhere the wording says {place}, this name goes in.");
    ui.text(b, "Under the Name in the Header", T("brandSub"), v => setPath("text.brandSub", v, "under the name"), "Optional small words, like the group that runs it.");
    if (T("brand") && T("brand") !== "{place}") { ui.text(b, "Header Name (Different From the Map)", T("brand"), v => setPath("text.brand", v, "header name"), "Blank = the name above, like the map uses."); }
    b.appendChild(h("div", "ed-label ed-sub", "How to Reach You"));
    words(b, [["address", "Address", "Used for the Directions button too. Blank if there's no one place to visit.", true], ["phone", "Phone"], ["email", "Email"], ["mail", "Mailing Address", "Only if it's different, like a P.O. box."]]);
    b.appendChild(h("div", "ed-label ed-sub", "Find It"));
    const row = h("div", "ed-pick-row", '<input class="ed-input" data-q placeholder="A county, town or city, with its state"><button type="button" class="ed-btn" data-find>Find</button>');
    const res = h("div", "ed-list su-res"); b.appendChild(row); b.appendChild(res);
    const go = async () => {
      const q = row.querySelector("[data-q]").value.trim(); if (!q) return;
      res.innerHTML = '<div class="ed-empty">Looking…</div>';
      try {
        const r = await fetch("https://nominatim.openstreetmap.org/search?format=geojson&polygon_geojson=1&limit=6&q=" + encodeURIComponent(q));
        const hits = ((await r.json()).features || []).filter(f => /Polygon/.test(f.geometry.type));
        res.innerHTML = hits.length ? "" : '<div class="ed-empty">Nothing found. Try adding the state, like "Union County, Indiana".</div>';
        hits.forEach(f => { const nm = f.properties.display_name.split(",").slice(0, 3).join(","), bt = h("button", "ed-row", '<span class="ed-rt"><b>' + esc(nm) + "</b><small>" + esc(f.properties.type || "") + "</small></span>"); bt.type = "button";
          bt.addEventListener("click", () => { if (ED.useArea) ED.useArea(f); else if (ED.useOutline) ED.useOutline(f, true); if (!String(ED.site("PLACE") || "").trim()) ED.setSite("PLACE", f.properties.name || nm.split(",")[0], "place name"); ED.rerender(); ED.toast("Got it. Its outline is the site's icon now, and the map starts there."); });
          res.appendChild(bt); });
      } catch (e) { res.innerHTML = '<div class="ed-empty">The search service couldn\'t be reached. Try again later, or draw the outline in the Map panel.</div>'; }
    };
    row.querySelector("[data-find]").addEventListener("click", go); row.querySelector("[data-q]").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    const L = W().look || {}, color = (L.primary || ED.site("BAR_COLOR") || "#0B7A75");
    b.appendChild(h("div", "ed-label ed-sub", "The Site's Icon"));
    const prev = h("div", "ed-webicon");
    if (L.logo) { const nm = L.logo.split("/").pop(); prev.innerHTML = '<img alt="" src="' + esc(ED.mediaSrc(nm, ED.BASE + L.logo.slice(0, L.logo.length - nm.length))) + '"><span>Your logo, in the header and on the browser tab.</span>'; }
    else { const o = outlineSvg(64, color); prev.innerHTML = o ? o + "<span>The outline of " + esc(ED.site("PLACE") || "your area") + ", in the header and on the browser tab. Add a logo to use that instead.</span>" : "<span>No outline yet. Find your place above, or add a logo.</span>"; }
    b.appendChild(prev);
    if (L.logo) ui.buttons(b, [{ text: "Use the Outline Instead", onClick: () => { setPath("look.logo", "", "site icon"); ED.rerender(); } }]);
    ui.file(b, L.logo ? "Replace the Logo" : "Use a Logo Instead", "image/*,.svg", files => photoTo("look.logo", files[0], 512), "A square picture works best." + (ED.site("BADGE") === "logo" && ED.site("BADGE_LOGO") ? " Without one here, the website uses the map's logo." : ""));
  }

  /* ---------- layout: four arrangements of the same blocks ---------- */
  function layoutArt(k) {
    const r = (x, y, w, hh, f) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="2" fill="' + (f || "#c9c2b6") + '"/>';
    const P = "#8a5a44", A = "#d9a441";
    const art = {
      classic: r(2, 2, 76, 22, P) + r(52, 6, 22, 14, "#fff") + r(2, 28, 76, 14, "#9fb7c2") + r(2, 46, 36, 10) + r(42, 46, 36, 10),
      mapfirst: r(2, 2, 76, 30, "#9fb7c2") + r(10, 8, 40, 6, "#fff") + r(2, 36, 24, 10, A) + r(28, 36, 50, 10) + r(2, 50, 76, 6),
      magazine: r(2, 2, 44, 6, "#333") + r(2, 11, 38, 3) + r(50, 2, 28, 24, P) + r(2, 30, 76, 1, "#333") + r(2, 34, 36, 22) + r(42, 34, 36, 22),
      bento: r(2, 2, 76, 12, P) + r(2, 17, 18, 39, A) + r(23, 17, 55, 24, "#9fb7c2") + r(23, 44, 26, 12) + r(52, 44, 26, 12)
    }[k];
    return '<svg viewBox="0 0 80 58" class="ed-layart">' + art + "</svg>";
  }
  function layoutPicker(b) {
    const cur = W().layout || "classic", g = h("div", "ed-webthemes ed-layouts");
    g.innerHTML = Object.entries(LAYOUTS).map(([k, L]) => '<button type="button" class="ed-webtheme' + (k === cur ? " on" : "") + '" data-lay="' + k + '">' + layoutArt(k) + "<b>" + esc(L.name) + "</b><small>" + esc(L.text) + "</small></button>").join("");
    // a layout changes how the page looks, never what's on it or its order
    g.querySelectorAll("[data-lay]").forEach(x => x.addEventListener("click", () => { edit(d => { d.layout = x.dataset.lay; }, LAYOUTS[x.dataset.lay].name + " layout"); ED.rerender(); }));
    b.appendChild(g);
    const L = LAYOUTS[cur] || LAYOUTS.classic, list = W().blocks || [];
    if (cur === "mapfirst" && list.length && list[0].type !== "map" && list.some(x => x.type === "map")) {
      ui.note(b, "Map First uses the map as the top of the page. Your map block isn't at the top yet.");
      ui.buttons(b, [{ text: "Move the Map to the Top", primary: true, onClick: () => { edit(d => { const i = d.blocks.findIndex(x => x.type === "map"); const [m] = d.blocks.splice(i, 1); m.hidden = false; d.blocks.unshift(m); }, "map to the top"); ED.rerender(); } }]);
    }
    ui.note(b, "A layout changes only the look: your blocks, their order and their words stay put.");
    ui.buttons(b, [{ text: "Use " + L.name + "'s Suggested Order", onClick: () => { edit(d => { d.blocks = presetBlocks(cur, d.blocks); }, L.name + " order"); ED.rerender(); ED.toast("Blocks put in " + L.name + "'s order. Undo puts them back."); } }]);
  }

  /* ---------- blocks: the page, top to bottom ---------- */
  let selBlock = null, optsOpen = false;
  function blocksSection(side) {
    const list = W().blocks || [];
    const b = ui.section(side, "Blocks", { badge: String(list.length), open: true });
    ui.note(b, "The page, top to bottom. Arrange them here or right on the preview.");
    ui.list(b, list.map(x => ({ id: x.id, title: TYPES[x.type] || x.type, sub: blockSub(x), badge: x.hidden ? "Hidden" : "", on: selBlock === x.id, color: x.hidden ? "#C9C2B6" : "var(--accent)" })), { empty: "No blocks. Add one below.", onPick: pickBlock });
    const add = h("div", "ed-field"); add.innerHTML = '<span class="ed-label">Add a Block</span>';
    const sel = document.createElement("select"); sel.className = "ed-input";
    const grp = [["From Your Map", ["map", "whatsOn", "events", "stories", "communities", "plan", "spots", "tours", "hours"]], ["Your Own Words and Pictures", ["hero", "text", "cards", "photo", "contact"]], ["Inside Maps: Museums and Buildings", ["places", "exhibits"]]];
    sel.innerHTML = '<option value="">Choose one…</option>' + grp.map(([g, ks]) => '<optgroup label="' + esc(g) + '">' + ks.map(k => '<option value="' + k + '">' + esc(TYPES[k]) + "</option>").join("") + "</optgroup>").join("");
    sel.addEventListener("change", () => { if (sel.value) { const id = addBlock(sel.value, list.length); pickBlock(id); } });
    add.appendChild(sel); b.appendChild(add);
  }
  function blockSub(x) {
    if (x.type === "text") return x.title || "No heading yet";
    if (x.type === "communities") return ((x.count == null ? 6 : +x.count) ? (x.count == null ? 6 : x.count) + ((x.order || "random") === "random" ? " at random" : " A to Z") + ", with See All" : "All of them") + (x.onlyWritten === false ? "" : " · written ones");
    if (x.type === "cards") { const n = (x.cards || []).length; return (x.title ? x.title + " · " : "") + n + (n === 1 ? " box" : " boxes"); }
    if (x.type === "photo") return x.caption || (x.photo ? "Photo" : "No photo yet");
    if (x.type === "map") return (x.count || 6) + " random places" + ((x.categories || []).length ? " from " + x.categories.length + " categories" : "");
    if (x.type === "stories") return x.series ? "Series: " + x.series : "All stories";
    if (x.type === "hero") return x.withHours === false ? "Without the hours card" : "With the hours card";
    if (x.type === "spots") return (x.count || 8) + " photos" + ((x.order || "random") === "random" ? ", a new mix each visit" : "");
    if (x.type === "plan") { const n = (x.cats || []).length; return n ? n + (n === 1 ? " category" : " categories") : "Categories hidden on the map"; }
    return "";
  }
  const blockDefaults = {
    map: { count: 6, categories: [] }, hero: { withHours: false },
    text: { eyebrow: "", title: "A heading", body: "Type here. Click any words in the preview to change them.", buttons: [], flip: false, photo: "" },
    communities: { eyebrow: "Communities", title: "The towns of {place}", sub: "", onlyWritten: true, count: 6, order: "random" },
    cards: { eyebrow: "Get involved", title: "How can I help?", sub: "", buttons: [], cards: [{ title: "Volunteer", text: "A sentence or two about this.", button: "", link: "", photo: "" }, { title: "Share a story", text: "A sentence or two about this.", button: "", link: "", photo: "" }, { title: "Record a cemetery", text: "A sentence or two about this.", button: "", link: "", photo: "" }] },
    photo: { photo: "", caption: "" }, stories: { count: 3, series: "", style: "cards" },
    spots: { eyebrow: "Photo spots", title: "Best views in {place}", sub: "", count: 8, order: "random" },
    plan: { eyebrow: "Plan your visit", title: "Eat, stay and explore in {place}", sub: "", cats: [], perGroup: 6, openFirst: true }
  };
  function addBlock(type, index) {
    let id = null;
    edit(d => { d.blocks = d.blocks || []; id = blockId(d.blocks); if (type === "plan" && d.text && /^plan your visit$/i.test(String(d.text.visitTitle || "").trim())) d.text.visitTitle = "Hours and info"; d.blocks.splice(Math.max(0, Math.min(d.blocks.length, index)), 0, Object.assign({ id, type }, JSON.parse(JSON.stringify(blockDefaults[type] || {})))); }, "add a block");
    ED.rerender(); return id;
  }
  // a list of buttons on a block: words and a link each, up to 4 (older files had one: button + link)
  function buttonsEditor(box, x, id, title, help) {
    const list = (x.buttons || []).slice(); if (x.button && x.link && !list.some(b => b.link === x.link)) list.unshift({ label: x.button, link: x.link });
    const save = (l, label) => { edit(d => { const y = d.blocks.find(z => z.id === id); if (!y) return; y.buttons = l; delete y.button; delete y.link; }, label); ED.rerender(); ED.rerenderInspector(); };
    box.appendChild(h("div", "ed-label ed-sub", title));
    if (help) ui.note(box, help);
    list.forEach((b, i) => {
      const row = h("div", "ed-btnedit");
      ui.text(row, "Button " + (i + 1) + ": Words", b.label, v => { const l = list.slice(); l[i] = Object.assign({}, l[i], { label: v }); save(l, "button words"); });
      ui.text(row, "Button " + (i + 1) + ": Link", b.link, v => { const l = list.slice(); l[i] = Object.assign({}, l[i], { link: v.trim() }); save(l, "button link"); }, "", { placeholder: "https://…" });
      ui.buttons(row, [i > 0 ? { text: "↑", onClick: () => { const l = list.slice(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(l, "moved a button"); } } : null, { text: "Remove", danger: true, onClick: () => save(list.filter((_, k) => k !== i), "removed a button") }].filter(Boolean));
      box.appendChild(row);
    });
    if (list.length < 4) ui.buttons(box, [{ text: "+ Add a Button", onClick: () => save(list.concat({ label: "Learn more", link: "" }), "added a button") }]);
  }
  function pickBlock(id) {
    selBlock = id; ED.rerender();
    ED.inspect(box => {
      const list = W().blocks || [], i = list.findIndex(x => x.id === id), x = list[i];
      if (!x) { ED.closeInspector(); return; }
      const set = (k, label, again) => v => { edit(d => { const y = d.blocks.find(z => z.id === id); if (y) y[k] = v; }, label); if (again) { ED.rerender(); ED.rerenderInspector(); } };
      ui.head(box, TYPES[x.type] || "Block");
      const inf = INFO[x.type]; if (inf) box.appendChild(h("div", "ed-binfo", "<div><b>Shows</b>" + esc(inf[0]) + "</div><div><b>Reads from</b>" + esc(inf[1]) + "</div><div><b>Change it in</b>" + esc(inf[2]) + "</div>"));
      ui.toggle(box, "Show It to Visitors", !x.hidden, v => set("hidden", "show or hide a block", true)(!v));
      const go = (title, panelSection) => ui.note(box, title);
      if (x.type === "hero") { ui.toggle(box, "Hours Card Beside the Headline", x.withHours !== false, set("withHours", "hours card", true), "Off shows a small Open Now badge instead."); words(box, [["heroEyebrow", "Small Label"], ["heroTitle", "Headline", "", true], ["heroSub", "Under the Headline", "", true], ["heroBlurb", "Blurb", "A few sentences about the place, over the header photo. Blank = none.", true], ["ctaMap", "Map Button"], ["ctaEx", "Exhibits Button"]]); go("The banner photo: Change Photo on the preview, or Look and Colors. The name at the top: Your Place."); }
      if (x.type === "hours") { words(box, [["visitTitle", "Heading"]]); hoursBody(box); }
      if (x.type === "map") {
        ui.number(box, "How Many Random Places", x.count || 6, v => set("count", "how many places", true)(Math.max(1, Math.min(12, +v || 6))), "Up to 12. Only places with a photo are picked, and visitors get a new set each time.");
        box.appendChild(h("div", "ed-label ed-sub", "Pick From These Categories"));
        const cats = [...ED.data.cats.values()], on = new Set(x.categories || []);
        if (!cats.length) ui.note(box, "No categories yet. All places with photos can be picked.");
        cats.forEach(c => { const n = ED.data.items.filter(it => it.CATEGORY === c.CODE).length; const l = h("label", "ed-check", '<input type="checkbox"' + (on.has(c.CODE) ? " checked" : "") + "> " + esc(c.LABEL || c.CODE) + " <small>(" + n + ")</small>"); l.querySelector("input").addEventListener("change", ev => { const now = new Set(x.categories || []); if (ev.target.checked) now.add(c.CODE); else now.delete(c.CODE); set("categories", "categories")([...now]); x.categories = [...now]; }); box.appendChild(l); });
        ui.note(box, "None ticked means every category.");
        if (!x.photo) ui.select(box, "Map Picture Colors", x.mapTheme || "day", [["day", "Always Day"], ["night", "Always Night"], ["visitor", "Visitor's Choice"]], set("mapTheme", "map picture colors", true), "Visitor's Choice follows their device's dark mode, or what they picked on the map. The full map they Explore still follows their choice.");
        if (x.photo) ui.buttons(box, [{ text: "Show the Map Itself Again", onClick: () => set("photo", "map picture", true)("") }]);
        ui.file(box, x.photo ? "Replace the Picture" : "Use a Picture Instead of the Map", "image/*", files => photoTo("blocks." + id + ".photo", files[0]), "Optional. Without one, visitors see a picture of the map itself.");
        if (W().layout === "mapfirst") words(box, [["heroEyebrow", "Header: Small Label"], ["heroTitle", "Header: Headline", "", true], ["heroSub", "Header: Under the Headline", "", true], ["heroBlurb", "Header: Blurb", "A few sentences over the map or photo. Blank = none.", true]]);
        words(box, [["mapEyebrow", "Small Label"], ["mapTitle", "Heading"], ["mapSub", "Note", "", true], ["discoverTitle", "Above the Places"], ["exploreBtn", "Explore Button"]]);
      }
      if (x.type === "stories") {
        ui.select(box, "Style", x.style || "cards", [["cards", "Cards side by side"], ["featured", "One big story, the rest beside it"]], set("style", "stories style", true));
        ui.number(box, "How Many", x.count || 3, v => set("count", "how many stories", true)(Math.max(1, Math.min(12, +v || 3))), "In a series they go in series order; otherwise the newest added come first. The rest are under See All Stories.");
        const series = [...new Set(ED.data.items.filter(it => /story/i.test(it.KIND || "")).map(it => it.SERIES).filter(Boolean))];
        ui.select(box, "From", x.series || "", [["", "All stories"]].concat(series.map(sr => [sr, "Series: " + sr])), set("series", "stories series", true));
        words(box, [["storiesEyebrow", "Small Label"], ["storiesTitle", "Heading"], ["storiesSub", "Note", "", true]]);
        go("Stories are written in the Items panel (+ Story). In their text, a blank line starts a new paragraph, ## starts a heading, and **words** are bold.");
      }
      if (x.type === "text") {
        ui.text(box, "Small Label", x.eyebrow, set("eyebrow", "label"));
        ui.text(box, "Heading", x.title, set("title", "heading", true));
        ui.text(box, "Text", x.body, set("body", "text"), "A blank line starts a new paragraph.", { multi: true, rows: 6 });
        buttonsEditor(box, x, id, "Buttons", "Like View the Cemetery Survey, or How Can I Help? The first button stands out; the rest are outlined.");
        ui.toggle(box, "Photo on the Right", !!x.flip, set("flip", "photo side"));
        if (x.photo) ui.buttons(box, [{ text: "Remove the Photo", onClick: () => set("photo", "photo", true)("") }]);
        ui.file(box, x.photo ? "Replace the Photo" : "Add a Photo", "image/*", files => photoTo("blocks." + id + ".photo", files[0]));
      }
      if (x.type === "photo") {
        ui.text(box, "Caption", x.caption, set("caption", "caption"));
        ui.file(box, x.photo ? "Replace the Photo" : "Add a Photo", "image/*", files => photoTo("blocks." + id + ".photo", files[0]), "A wide photo works best.");
      }
      if (x.type === "places") { words(box, [["placesEyebrow", "Small Label"], ["placesTitle", "Heading"], ["placesSub", "Note", "", true], ["exploreBtn", "Explore Button Words"]]); placesBody(box, id); }
      if (x.type === "tours" || x.type === "exhibits") exhibitsBody(box, x.type);
      if (x.type === "whatsOn") ui.select(box, "When Nothing Is On This Week", String(x.ahead || 90), [["30", "Show what's coming in the next month"], ["60", "…in the next 2 months"], ["90", "…in the next 3 months"], ["180", "…in the next 6 months"], ["365", "…in the next year"]], v => set("ahead", "what's on look-ahead", true)(+v), "The strip shows this week first. With nothing this week, it shows the next few coming up, with their dates.");
      if (x.type === "events") ui.select(box, "Count Beside Events in the Menu", String(x.badge == null ? 7 : x.badge), [["0", "No count"], ["7", "Events in the next 7 days"], ["14", "…the next 14 days"], ["30", "…the next 30 days"]], v => set("badge", "events count", true)(+v), "A small number beside Events in the menu. It hides itself at zero.");
      if (x.type === "whatsOn") words(box, [["whatsOn", "Label", "Like What's On, or This Week."]]);
      if (x.type === "events") { words(box, [["eventsTitle", "Heading"], ["eventsSub", "Note"]]); eventsBody(box); }
      if (x.type === "whatsOn") { ui.buttons(box, [{ text: "Open Happenings", onClick: () => ED.show("happenings") }]); }
      if (x.type === "communities") {
        ui.text(box, "Small Label", x.eyebrow, set("eyebrow", "label"));
        ui.text(box, "Heading", x.title, set("title", "heading", true), "{place} becomes your place's name.");
        ui.text(box, "Note", x.sub, set("sub", "note"), "", { multi: true, rows: 2 });
        ui.number(box, "How Many on the Home Page", x.count == null ? 6 : x.count, v => set("count", "how many", true)(Math.max(0, Math.min(40, Math.round(+v) || 0))), "0 = all of them. When there are more, a See All button opens a page with every community, A to Z.");
        ui.select(box, "Which Ones", x.order || "random", [["random", "A different mix each visit"], ["az", "The first ones, A to Z"]], set("order", "order", true));
        ui.number(box, "What's Here Reaches (Miles)", ED.site("NEARBY_MILES") === "" ? 3 : ED.site("NEARBY_MILES"), v => { ED.setSite("NEARBY_MILES", String(Math.max(0, Math.min(50, +v || 0))), "what's here distance"); ED.rerender(); }, "Each town's What's Here lists everything set In Community there, plus anything else this close that isn't set to another town. 0 = only what's set In Community. The map's town cards use the same distance.");
        ui.toggle(box, "Only Communities With Something Written", x.onlyWritten !== false, set("onlyWritten", "which communities", true), "On: a town shows once its Text or Short Preview has words. Good while you're still writing them.");
        const cc = new Set([...ED.data.cats.values()].filter(c => ED.yes(c.COMMUNITIES)).map(c => c.CODE)), all = ED.data.items.filter(i => cc.has(i.CATEGORY)), written = all.filter(i => i.TEXT || i.BLURB);
        ui.note(box, !cc.size ? "No category is marked These Are Communities yet. In Items → Categories, make one (like Towns) and turn that on." : all.length + (all.length === 1 ? " community" : " communities") + ", " + written.length + " with something written.");
      }
      if (x.type === "cards") {
        ui.text(box, "Small Label", x.eyebrow, set("eyebrow", "label"));
        ui.text(box, "Heading", x.title, set("title", "heading", true));
        ui.text(box, "Note", x.sub, set("sub", "note"), "", { multi: true, rows: 2 });
        const cards = x.cards || [];
        box.appendChild(h("div", "ed-label ed-sub", "Boxes (" + cards.length + ")"));
        const setCard = (i, k, label, again) => v => { edit(d => { const y = d.blocks.find(z => z.id === id); if (y && y.cards && y.cards[i]) y.cards[i][k] = v; }, label); if (again) { ED.rerender(); ED.rerenderInspector(); } };
        const moveCard = (i, to) => { edit(d => { const y = d.blocks.find(z => z.id === id); if (!y || !y.cards) return; const [c] = y.cards.splice(i, 1); if (to >= 0) y.cards.splice(to, 0, c); }, to >= 0 ? "moved a box" : "removed a box"); ED.rerender(); ED.rerenderInspector(); };
        cards.forEach((c, i) => {
          const card = h("details", "ed-cardrow"); if (cards.length <= 2 || !c.title) card.open = true;
          card.innerHTML = "<summary><b>" + esc(c.title || "Box " + (i + 1)) + "</b>" + (c.link ? ' <small>· button</small>' : "") + "</summary>";
          const inner = h("div", "ed-cardin"); card.appendChild(inner);
          ui.text(inner, "Title", c.title, setCard(i, "title", "box title", true));
          ui.text(inner, "Text", c.text, setCard(i, "text", "box text"), "", { multi: true, rows: 3 });
          ui.text(inner, "Button Words", c.button, setCard(i, "button", "box button", true), "Blank = no button.");
          ui.text(inner, "Button Link", c.link, setCard(i, "link", "box link", true), "A web address (https://…), an email (mailto:…) or a phone number (tel:…).", { placeholder: "https://…" });
          ui.file(inner, c.photo ? "Replace the Photo" : "Add a Photo (Optional)", "image/*", files => photoTo("blocks." + id + ".cards." + i + ".photo", files[0]));
          ui.buttons(inner, [i > 0 ? { text: "↑ Move Up", onClick: () => moveCard(i, i - 1) } : null, i < cards.length - 1 ? { text: "↓ Move Down", onClick: () => moveCard(i, i + 1) } : null, c.photo ? { text: "Remove Photo", onClick: () => setCard(i, "photo", "removed photo", true)("") } : null, { text: "Remove Box", danger: true, onClick: () => moveCard(i, -1) }].filter(Boolean));
          box.appendChild(card);
        });
        if (cards.length < 8) ui.buttons(box, [{ text: "+ Add a Box", onClick: () => { edit(d => { const y = d.blocks.find(z => z.id === id); if (y) (y.cards = y.cards || []).push({ title: "New box", text: "", button: "", link: "", photo: "" }); }, "added a box"); ED.rerender(); ED.rerenderInspector(); } }]);
        ui.note(box, "Up to 4 boxes sit side by side; more wrap to a new row. On phones they stack.");
        buttonsEditor(box, x, id, "Buttons Under the Boxes", "Optional. For a link that goes with the whole section.");
      }
      if (x.type === "spots") {
        ui.text(box, "Small Label", x.eyebrow, set("eyebrow", "label"));
        ui.text(box, "Heading", x.title, set("title", "heading", true), "Like Best Views, or Picture This. {place} becomes your place's name.");
        ui.text(box, "Note", x.sub, set("sub", "note"), "", { multi: true, rows: 2 });
        ui.number(box, "How Many Photos", x.count || 8, v => set("count", "how many", true)(Math.max(1, Math.min(30, +v || 8))));
        ui.select(box, "Order", x.order || "random", [["random", "A different mix each visit"], ["az", "A to Z"], ["new", "Newest first"]], set("order", "order", true));
        const n = ED.data.items.filter(it => it.KIND === "photospot").length;
        ui.note(box, n ? n + (n === 1 ? " Photo Spot" : " Photo Spots") + " on the map. Only ones with a photo show." : "No Photo Spots yet. Items → + Photo Spot, then add a photo.");
      }
      if (x.type === "plan") {
        ui.text(box, "Small Label", x.eyebrow, set("eyebrow", "label"));
        ui.text(box, "Heading", x.title, set("title", "heading", true));
        ui.text(box, "Note", x.sub, set("sub", "note"), "", { multi: true, rows: 2 });
        box.appendChild(h("div", "ed-label ed-sub", "Categories, in This Order"));
        const cats = [...ED.data.cats.values()], chosen = (x.cats || []).filter(c => ED.data.cats.has(c));
        if (!cats.length) ui.note(box, "No categories yet. Make some in the Items panel, like Food and Lodging.");
        const order = chosen.concat(cats.map(c => c.CODE).filter(c => !chosen.includes(c)));
        order.forEach(code => {
          const c = ED.data.cats.get(code), on = chosen.includes(code), n = ED.data.items.filter(it => it.CATEGORY === code).length, k = chosen.indexOf(code);
          const l = h("div", "ed-check ed-planrow", '<label><input type="checkbox"' + (on ? " checked" : "") + '> <i style="background:' + esc(c.COLOR || "#888") + '"></i>' + esc(c.LABEL || code) + " <small>(" + n + ")" + (ED.yes(c.START_OFF) ? " · hidden on the map" : "") + "</small></label>" + (on && k > 0 ? '<button type="button" class="ed-btn ed-small" title="Move up">↑</button>' : ""));
          l.querySelector("input").addEventListener("change", ev => set("cats", "plan categories", true)(ev.target.checked ? chosen.concat(code) : chosen.filter(z => z !== code)));
          const up = l.querySelector("button"); if (up) up.addEventListener("click", () => { const a = chosen.slice(); a.splice(k, 1); a.splice(k - 1, 0, code); set("cats", "plan categories", true)(a); });
          box.appendChild(l);
        });
        ui.note(box, "None ticked means every category marked Hidden on the Map Until Turned On. These categories stay out of the random Places to Discover.");
        ui.number(box, "Places Shown per Category", x.perGroup || 6, v => set("perGroup", "places per category", true)(Math.max(1, Math.min(24, +v || 6))), "The rest are under Show All.");
        ui.toggle(box, "Open Places First", x.openFirst !== false, set("openFirst", "open places first", true), "Off lists them A to Z.");
        go("Each place shows its photo, its Short Preview (or the start of its text), its address and today's hours, with Open or Closed right now. Set a place's hours in the Items panel with Set Day by Day.");
      }
      if (x.type === "contact") contactBody(box);
      const opts = h("details", "ed-bopts"); opts.innerHTML = "<summary>Block Options: Background, Menu" + (["bento", "magazine"].includes(W().layout) ? ", Width" : "") + "</summary>"; box.appendChild(opts);
      const ob = h("div", "ed-boptsin"); opts.appendChild(ob); opts.open = optsOpen; opts.addEventListener("toggle", () => { optsOpen = opts.open; });
      // every block: its own background
      if (!["whatsOn"].includes(x.type)) { const box = ob;
        const v = x.bg || "", custom = /^#/.test(v);
        const bento = W().layout === "bento", cur = custom ? "custom" : bento ? (v === "paper" ? "" : v) : (v === "page" ? "" : v);
        const first = bento ? [["", "The box color (usual for Bento tiles)"], ["page", "The page color (blends into the page)"]] : [["", "The page color (usual)"], ["paper", "The box color"]];
        ui.select(box, "Background", cur, first.concat([["primary", "The main color"], ["accent", "The accent color"], ["dark", "Dark"], ["custom", "Pick a color…"]]), nv => { set("bg", "block background", true)(nv === "custom" ? (custom ? v : "#2f4a3a") : nv); }, "Text on it turns light or dark by itself so it stays readable. The page and box colors themselves are set in Look and Colors.");
        if (custom) ui.color(box, "Its Color", v, set("bg", "block background", true));
      }
      { const box = ob;
      // every block: the menu, and (Bento and Magazine) how wide it is
      const navUsual = { hero: "Visit", hours: "Visit", map: "Explore", places: "Places", exhibits: "Exhibits", stories: "Stories", events: "Events", tours: "Tours and Trails", communities: "Communities", cards: "", plan: "Plan Your Visit", spots: "Photo Spots", support: "Support", contact: "Contact" };
      box.appendChild(h("div", "ed-label ed-sub", "In the Menu"));
      ui.toggle(box, "Show in the Menu", !x.noMenu, v => set("noMenu", "menu", true)(!v), navUsual[x.type] ? "" : "Give it menu words below and it gets a link in the menu.");
      if (!x.noMenu) ui.text(box, "Show in Menu As", x.menu || "", set("menu", "menu words", true), navUsual[x.type] ? "Blank = " + navUsual[x.type] + "." : "Like Plan Your Visit or Getting Here. Blank = not in the menu.", { placeholder: navUsual[x.type] || "Menu words" });
      if (["bento", "magazine"].includes(W().layout)) ui.select(ob, "Width", String(x.w || ""), [["", "Usual for this block"], ["1", "¼ of the page"], ["2", "½ of the page"], ["3", "¾ of the page"], ["4", "Full width"]], v => set("w", "block width", true)(+v || 0), "Blocks sit side by side when they fit. Or drag the handle on a block's right edge in the preview. Phones always show one block per row.");
      }
      ui.buttons(box, [
        { text: "Done", primary: true, onClick: () => { selBlock = null; ED.closeInspector(); ED.rerender(); } },
        { text: "Move Up", onClick: () => { moveBlock(id, -1); ED.rerenderInspector(); } },
        { text: "Move Down", onClick: () => { moveBlock(id, 1); ED.rerenderInspector(); } },
        { text: "Delete", danger: true, onClick: () => deleteBlock(id) }
      ]);
    });
  }
  function moveBlock(id, delta) { edit(d => { const i = d.blocks.findIndex(b => b.id === id), j = i + delta; if (i < 0 || j < 0 || j >= d.blocks.length) return; const [b] = d.blocks.splice(i, 1); d.blocks.splice(j, 0, b); }, "move a block"); ED.rerender(); }
  function placeBlock(id, index) { edit(d => { const i = d.blocks.findIndex(b => b.id === id); if (i < 0) return; const [b] = d.blocks.splice(i, 1); d.blocks.splice(Math.max(0, Math.min(d.blocks.length, index)), 0, b); }, "move a block"); ED.rerender(); }
  function deleteBlock(id) {
    const b = (W().blocks || []).find(x => x.id === id); if (!b) return;
    ED.confirm("Delete This Block?", (TYPES[b.type] || "It") + " comes off the page. Undo brings it back. (To keep it for later, Hide it instead.)", "Delete", () => { edit(d => { d.blocks = d.blocks.filter(x => x.id !== id); }, "delete a block"); if (selBlock === id) { selBlock = null; ED.closeInspector(); } ED.rerender(); });
  }
  // a photo for any spot on the page: look.banner, look.logo, blocks.<id>.photo or places.<id>.photo
  async function photoTo(path, file, max) {
    const setIt = v => edit(d => {
      const [a, b, c] = path.split(".");
      if (a === "look") { d.look = d.look || {}; d.look[b] = v; }
      else { const y = (d[a] || []).find(z => z.id === b); if (!y) return; const ks = path.split(".").slice(2), last = ks.pop(), o = ks.reduce((q, k) => q == null ? q : q[k], y); if (o != null) o[last] = v; }
    }, "photo");
    if (!file) { setIt(""); ED.rerender(); setTimeout(nudge, 50); return; }
    try {
      const out = await ED.shrinkPhoto(file, max || 1800, 0);
      const name = ED.fileName("website-" + path.replace(/\W+/g, "-").toLowerCase(), out.ext), full = ED.mediaDir() + name;
      ED.addPending(full, out.main); setIt(full.slice(ED.BASE.length)); ED.rerender(); setTimeout(nudge, 60);
    } catch (e) { ED.toast(e.message || "That picture couldn't be used."); }
  }

  // a website file from before blocks: bring it up to date once (the preview reads it the same way)
  function ensure() { if (has() && (!Array.isArray(W().blocks) || !(W().version >= 4))) { const wasSupport = (W().blocks || []).some(b => b.type === "support"); edit(d => upgrade(d), "update the website file"); ED.toast(wasSupport ? "Your Support block is now a Boxes with Buttons block, so each box can have its own button. Publish to keep it." : "Your website file is up to date. Publish to keep the update.", 6000); } }
  /* ---------- what the preview calls while the page is being arranged by hand ---------- */
  window.ETSWebsite = {
    arrangeOn: () => arrange,
    setText: (k, v) => { setPath("text." + k, v, "wording"); ED.rerender(); },
    setBlockField: (id, f, v) => { edit(d => { const y = (d.blocks || []).find(z => z.id === id); if (!y) return; const ks = String(f).split("."), last = ks.pop(); const o = ks.reduce((a, k) => a == null ? a : a[k], y); if (o != null) o[last] = v; }, "wording"); ED.rerender(); },
    moveBlock, placeBlock, deleteBlock,
    toggleBlock: id => { edit(d => { const y = (d.blocks || []).find(z => z.id === id); if (y) y.hidden = !y.hidden; }, "show or hide a block"); ED.rerender(); },
    addBlock: (type, index) => { const id = addBlock(type, index); if (["text", "photo", "map", "stories", "plan", "spots", "cards", "communities"].includes(type)) pickBlock(id); },
    info: () => ({ types: TYPES, info: INFO }),
    openBlock: id => pickBlock(id),
    setPhoto: (path, file) => photoTo(path, file)
  };

  const again = () => { ED.rerender(); ED.rerenderInspector(); };
  function hoursBody(b) {
    b.appendChild(h("div", "ed-label ed-sub", "Hours and Closed Days"));
    ui.note(b, "“Open now” and today's hours on the website work these out by themselves.");
    const grid = h("div", "ed-hours");
    const hrs = DAYS.map(d => (W().hours || []).find(x => x.day === d) || { day: d, closed: true, open: "10:00", close: "16:00" });
    hrs.forEach(r => {
      const row = h("div", "ed-hrow" + (r.closed ? " shut" : ""));
      row.innerHTML = "<b>" + r.day.slice(0, 3) + '</b><input type="time" class="ed-input" data-k="open" value="' + esc(r.open) + '" aria-label="' + r.day + ' opens"' + (r.closed ? " disabled" : "") + '><span>to</span><input type="time" class="ed-input" data-k="close" value="' + esc(r.close) + '" aria-label="' + r.day + ' closes"' + (r.closed ? " disabled" : "") + '><label><input type="checkbox" data-k="closed"' + (r.closed ? " checked" : "") + "> Closed</label>";
      row.querySelectorAll("[data-k]").forEach(inp => inp.addEventListener("change", () => {
        const k = inp.dataset.k, v = k === "closed" ? inp.checked : inp.value;
        edit(d => { d.hours = DAYS.map(x => (d.hours || []).find(y => y.day === x) || { day: x, closed: true, open: "10:00", close: "16:00" }); d.hours.find(y => y.day === r.day)[k] = v; }, r.day + " hours");
        if (k === "closed") again();
      }));
      grid.appendChild(row);
    });
    b.appendChild(grid);
    if (!String(ED.site("TIME_ZONE") || "").trim()) ui.select(b, "Time Zone", W().timeZone || "America/New_York", ZONES, v => setPath("timeZone", v, "time zone"));
    ui.text(b, "Admission", T("admission"), v => setPath("text.admission", v, "admission"), "A short badge on the hours card, like Free or $5 adults.");
    ui.text(b, "Note Under the Hours", T("hoursNote"), v => setPath("text.hoursNote", v, "hours note"), "", { multi: true, rows: 2 });
    b.appendChild(h("div", "ed-label ed-sub", "Closed Days"));
    const list = (W().closures || []);
    if (!list.length) ui.note(b, "None. Add one for a holiday or a snow day; it disappears after the date passes.");
    list.forEach((c, i) => {
      const row = h("div", "ed-closure");
      row.innerHTML = '<input type="date" class="ed-input" value="' + esc(c.date) + '" aria-label="Closed on"><input class="ed-input" placeholder="Why (optional)" value="' + esc(c.note) + '" aria-label="Reason"><button type="button" class="ed-btn ed-small ed-danger" aria-label="Remove">✕</button>';
      const [dt, nt] = row.querySelectorAll("input");
      dt.addEventListener("change", () => edit(d => { d.closures[i].date = dt.value; }, "closed day"));
      nt.addEventListener("change", () => edit(d => { d.closures[i].note = nt.value; }, "closed day"));
      row.querySelector("button").addEventListener("click", () => { edit(d => { d.closures.splice(i, 1); }, "remove a closed day"); again(); });
      b.appendChild(row);
    });
    ui.buttons(b, [{ text: "+ Add a Closed Day", onClick: () => { edit(d => { (d.closures = d.closures || []).push({ date: today(), note: "" }); }, "add a closed day"); again(); } }]);
  }

  /* places: the big picture and the cards under it. A list here, the details in the right-hand column */
  let selPlace = null;
  function placesBody(b, blockId) {
    const list = W().places || [];
    b.appendChild(h("div", "ed-label ed-sub", "The Places (" + list.length + ")"));
    ui.note(b, "Hand-picked places, like buildings with their own inside view. The first shows in the big picture; the rest are cards under it that switch the picture. (The random places under the map come from the map itself.)");
    const name = t => (targets().find(x => x[0] === t) || [t, t])[1];
    ui.list(b, list.map((p, i) => ({ id: p.id, title: p.name || "(no name)", sub: (i === 0 ? "Shows first · " : "") + (p.explore ? "Explore: " + name(p.explore).replace(/^Inside: /, "inside ") : "Picture and card"), on: selPlace === p.id, color: p.explore ? "var(--accent)" : "#9AA5AD" })),
      { empty: "No places yet.", onPick: pid => pickPlace(pid, blockId) });
    ui.buttons(b, [{ text: "+ Add a Place", onClick: () => { const id = newId("PL", list); edit(d => { (d.places = d.places || []).push({ id, name: "New Place", when: "", text: "", address: "", photo: "", explore: "" }); }, "add a place"); pickPlace(id, blockId); } }]);
    words(b, [["placesEyebrow", "Small Label"], ["placesTitle", "Section Heading"], ["placesSub", "Section Note", "", true], ["exploreBtn", "Explore Button Words"]]);
  }
  function pickPlace(id, backTo) {
    selPlace = id; ED.rerender();
    const back = () => { selPlace = null; if (backTo) pickBlock(backTo); else { ED.closeInspector(); ED.rerender(); } };
    ED.inspect(box => {
      const arr = W().places || [], i = arr.findIndex(x => x.id === id), x = arr[i];
      if (!x) { ED.closeInspector(); return; }
      const set = (k, label) => v => { edit(d => { const y = d.places.find(z => z.id === id); if (y) y[k] = v; }, label); ED.rerender(); };
      ui.head(box, "Place");
      ui.text(box, "Name", x.name, set("name", "place name"));
      ui.select(box, "Explore Opens", x.explore || "", targets(), set("explore", "explore button"), x.explore === "main" && !mapHasSomething() ? "The map has nothing on it yet, so the website hides this button until it does." : "Inside views are interiors made in the Items panel (Inside This Place).");
      ui.text(box, "When It's Open", x.when, set("when", "place hours"), "Optional, like Sat & Sun, 10 AM – 3 PM.");
      ui.text(box, "Description", x.text, set("text", "place description"), "", { multi: true });
      ui.text(box, "Address", x.address, set("address", "place address"));
      if (x.photo) {
        const name = x.photo.split("/").pop();
        box.appendChild(h("div", "ed-webbanner", '<img alt="This place\'s picture" src="' + esc(ED.mediaSrc(name, ED.BASE + x.photo.slice(0, x.photo.length - name.length))) + '">'));
        ui.buttons(box, [{ text: "Remove the Picture", onClick: () => { set("photo", "picture")(""); setTimeout(nudge, 50); } }]);
      }
      ui.file(box, x.photo ? "Replace the Picture" : "Add a Picture", "image/*", async files => {
        try {
          const out = await ED.shrinkPhoto(files[0], 1600, 0);
          const fname = ED.fileName("website-" + ED.slug(x.name || x.id), out.ext), path = ED.mediaDir() + fname;
          ED.addPending(path, out.main); set("photo", "picture")(path.slice(ED.BASE.length)); setTimeout(nudge, 50);
        } catch (e) { ED.toast(e.message); }
      }, x.explore ? "Optional. Without one, the website shows a picture of the map itself." : "A photo of the building works well.");
      ui.buttons(box, [
        { text: "Done", primary: true, onClick: back },
        { text: "Move Up", onClick: () => { if (i > 0) edit(d => { const [m] = d.places.splice(i, 1); d.places.splice(i - 1, 0, m); }, "move a place"); ED.rerender(); ED.rerenderInspector(); } },
        { text: "Delete", danger: true, onClick: () => ED.confirm("Delete This Place?", "It comes off the website when you publish. Undo brings it back.", "Delete", () => { edit(d => { d.places = d.places.filter(z => z.id !== id); }, "delete a place"); back(); }) }
      ]);
    });
  }

  /* events come from Happenings */
  function eventsBody(b) {
    const n = ED.data.happenings.length;
    ui.note(b, "The website lists your Happenings: " + (n ? n + " so far" : "none yet") + ". A strip across the top shows anything on now or this week. Add and change them in the Happenings panel; a happening doesn't need a place on the map.");
    ui.buttons(b, [{ text: "Open Happenings", primary: true, onClick: () => ED.show("happenings") }]);
    const old = W().events || [];
    if (old.length) {
      ui.note(b, "This website file has " + old.length + " event" + (old.length === 1 ? "" : "s") + " from before events moved to Happenings.");
      ui.buttons(b, [{ text: "Move Them Into Happenings", onClick: () => { moveEvents(old); again(); } }]);
    }
    words(b, [["whatsOn", "What's On Label"], ["eventsTitle", "Section Heading"], ["eventsSub", "Section Note"]]);
  }
  // "1 – 3 PM" or "10 AM – 3 PM" into 24-hour times; anything else stays in the description
  function parseSpan(t) {
    const m = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(String(t || "")); if (!m) return null;
    const to24 = (h, mm, ap) => { h = +h % 12 + (/pm/i.test(ap) ? 12 : 0); return String(h).padStart(2, "0") + ":" + (mm || "00"); };
    return [to24(m[1], m[2], m[3] || m[6]), to24(m[4], m[5], m[6])];
  }
  function moveEvents(old) {
    ED.change("happenings.csv", f => old.forEach(e => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || "")) return;
      const span = parseSpan(e.time), next = new Date(e.date + "T12:00Z"); next.setUTCDate(next.getUTCDate() + 1);
      const text = [span ? "" : e.time, e.where ? "At " + e.where + "." : "", e.text].filter(Boolean).join(" ");
      f.rows.push(Object.assign(Object.fromEntries(f.cols.map(c => [c, ""])), { ID: ED.newId("HAP"), NAME: e.title + (e.badge ? " (" + e.badge + ")" : ""), COLOR: "#C2410C", TEXT: text, REPEAT: "once",
        START: e.date + "T" + (span ? span[0] : "00:00"), END: span ? e.date + "T" + span[1] : next.toISOString().slice(0, 10) + "T00:00" }));
    }), "move website events");
    edit(d => { delete d.events; }, "move website events");
    ED.toast("Moved. They're in the Happenings panel now.");
  }

  function words(b, list) { list.forEach(([k, label, help, multi]) => ui.text(b, label, T(k), v => setPath("text." + k, v, label.toLowerCase()), help || "", multi ? { multi: true, rows: 3 } : undefined)); }
  function contactBody(b) {
    words(b, [["contactTitle", "Heading"], ["contactBody", "Note", "", true], ["footer", "Bottom of the Page"]]);
    ui.note(b, "The address, phone and email are in Your Place, because the hours card and the bottom of the page use them too.");
  }

  /* exhibit cards and tours: from the whole map or one interior */
  const CATS = new Map();       // folder -> [[code, label]] (an interior keeps its own categories)
  async function folderCats(folder) {
    if (CATS.has(folder)) return CATS.get(folder);
    const read = async path => { try { const d = localStorage.getItem(ED.key("draft:" + path)); if (d != null) return d; } catch (e) {} try { const r = await fetch(path, { cache: "no-cache" }); return r.ok ? await r.text() : null; } catch (e) { return null; } };
    let ej = null; try { ej = JSON.parse(await read(ED.BASE + "events/" + folder + "/event.json") || "null"); } catch (e) { /* fine */ }
    const over = (ej && ej.overrides) || [];
    const text = await read(over.includes("categories.csv") ? ED.BASE + "events/" + folder + "/data/categories.csv" : ED.BASE + "data/categories.csv");
    const rows = text ? ED.parseCSV(text).rows : [];
    const out = rows.filter(r => r.CODE).map(r => [r.CODE, r.LABEL || r.CODE]);
    CATS.set(folder, out); return out;
  }
  function exhibitsBody(b, which) {
    const M = W().map || {}, folder = M.exhibitsFolder || "main";
    ui.select(b, "Take Them From", folder, [["main", "The whole map"]].concat(targets().filter(t => t[0] && t[0] !== "main")), v => { setPath("map.exhibitsFolder", v, "exhibits map"); again(); }, "The whole map, or one inside map (like a museum's). Exhibit Cards and Tours and Trails share this.");
    const holder = h("div"); b.appendChild(holder);
    const draw = cats => {
      holder.innerHTML = "";
      const opts = [["", "None (no exhibit cards)"]].concat(cats);
      if (M.exhibits && !cats.some(c => c[0] === M.exhibits)) opts.push([M.exhibits, M.exhibits + " (not on that map)"]);
      ui.select(holder, "Exhibit Cards Come From Category", M.exhibits || "", opts, v => setPath("map.exhibits", v, "exhibit cards"), "Every place in this category becomes a card with its short description, first photo and a See It on the Map button.");
    };
    if (which === "exhibits") {
      if (folder === "main") draw([...ED.data.cats.values()].map(c => [c.CODE, (c.LABEL || c.CODE) + " (" + ED.data.items.filter(i => i.CATEGORY === c.CODE).length + ")"]));
      else { draw([]); folderCats(folder).then(draw); }
      words(b, [["exEyebrow", "Small Label"], ["exTitle", "Heading"], ["exSub", "Note", "", true]]);
    } else {
      words(b, [["toursTitle", "Heading"], ["toursSub", "Note", "", true]]);
      ui.buttons(b, [{ text: "Open Tours and Trails", onClick: () => ED.show("tours") }]);
    }
  }
  function lookSection(side) {
    const b = ui.section(side, "Look and Colors", { open: false });
    b.appendChild(h("div", "ed-label ed-sub", "Layout"));
    layoutPicker(b);
    b.appendChild(h("div", "ed-label ed-sub", "Colors"));
    const L = W().look || {};
    const sw = h("div", "ed-webthemes");
    const mapC = /^#[0-9a-f]{6}$/i.test(ED.site("BAR_COLOR") || "") ? ED.site("BAR_COLOR") : "#0B7A75";
    const themes = [["map", "Match the Map", mapC, "#d9a441", "#f4f1ea"]].concat(THEMES);
    sw.innerHTML = themes.map(t => '<button type="button" class="ed-webtheme' + ((L.theme || "brick") === t[0] && !L.primary && !L.accent && !L.bg ? " on" : "") + '" data-t="' + t[0] + '"><span><i style="background:' + t[2] + '"></i><i style="background:' + t[3] + '"></i><i style="background:' + t[4] + '"></i></span>' + t[1] + "</button>").join("");
    sw.querySelectorAll("[data-t]").forEach(x => x.addEventListener("click", () => { edit(d => { d.look = Object.assign(d.look || {}, { theme: x.dataset.t, primary: "", accent: "", bg: "" }); }, "website colors"); ED.rerender(); }));
    b.appendChild(sw);
    const base = themes.find(t => t[0] === (L.theme || "brick")) || THEMES[0];
    ui.color(b, "Main Color", L.primary || base[2], v => { setPath("look.primary", v, "main color"); ED.rerender(); });
    ui.color(b, "Accent Color", L.accent || base[3], v => { setPath("look.accent", v, "accent color"); ED.rerender(); });
    ui.color(b, "Page Background", L.bg || base[4], v => { setPath("look.bg", v, "background color"); ED.rerender(); }, "Text turns light by itself on a dark background.");
    ui.color(b, "Box and Card Color", L.paper || "#fffdf8", v => { setPath("look.paper", v, "box color"); ED.rerender(); }, "The cards, boxes and Bento tiles, and the bar at the top.");
    if (L.primary || L.accent || L.bg || L.paper) ui.buttons(b, [{ text: "Back to the Theme's Colors", onClick: () => { edit(d => { d.look = Object.assign(d.look || {}, { primary: "", accent: "", bg: "", paper: "" }); }, "theme colors"); ED.rerender(); } }]);
    ui.note(b, "Match the Map uses the map's color, so the two stay in step. Any one block can have its own background too: ⚙ on the block, then Block Options.");
    b.appendChild(h("div", "ed-label ed-sub", "Banner Photo"));
    if (L.banner) {
      const name = L.banner.split("/").pop(), src = ED.mediaSrc(name, ED.BASE + L.banner.slice(0, L.banner.length - name.length));
      b.appendChild(h("div", "ed-webbanner", '<img alt="The banner photo" src="' + esc(src) + '">'));
      ui.buttons(b, [{ text: "Remove the Banner Photo", onClick: () => { setPath("look.banner", "", "banner photo"); ED.rerender(); } }]);
    }
    ui.file(b, L.banner ? "Replace the Banner Photo" : "Add a Banner Photo", "image/*", async files => {
      try {
        const out = await ED.shrinkPhoto(files[0], 1800, 0);
        const name = ED.fileName("website-banner", out.ext), path = ED.mediaDir() + name;
        ED.addPending(path, out.main);
        setPath("look.banner", path.slice(ED.BASE.length), "banner photo");
        ED.rerender(); setTimeout(nudge, 50);
      } catch (e) { ED.toast(e.message); }
    }, "A wide photo works best. Without one, the banner is a drawing in your colors.");
  }
  function fileSection(side) {
    const b = ui.section(side, "Back Up or Load", { open: false });
    ui.buttons(b, [
      { text: "Download website.json", onClick: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(W(), null, 2) + "\n"], { type: "application/json" })); a.download = "website.json"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } },
      { text: "Load a Website File…", onClick: loadFile }
    ]);
  }
  function loadFile() {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json,.json";
    inp.addEventListener("change", async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || typeof data !== "object" || !data.text) throw new Error("That file isn't a website file.");
        edit(d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, upgrade(data)); }, "load a website file");
        ED.rerender(); ED.toast("Loaded. Publish to put it on the website.");
      } catch (e) { ED.toast(e.message || "That file couldn't be read."); }
    });
    inp.click();
  }
})();

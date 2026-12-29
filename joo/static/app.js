"use strict";
const $ = (s) => document.querySelector(s);
const view = $("#view");
const PAGES = { overview: "Overview", library: "Library", approval: "Approval", calendar: "Calendar", ideas: "Ideas", history: "History", settings: "Settings" };
const LABEL = { NEW: "New", PROCESSING: "Processing", DRAFT: "Needs caption", PENDING_APPROVAL: "Waiting for approval", APPROVED: "Approved", SCHEDULED: "Scheduled", PUBLISHING: "Publishing", PUBLISHED: "Published", FAILED: "Failed", REJECTED: "Rejected", MISSED: "Missed" };
const EVENT = { video_added: "Video added", video_processed: "Video processed", processing_failed: "Processing failed", processing_retry: "Processing again", duplicate_skipped: "Duplicate skipped", version_created: "Text saved", analysis_saved: "Analysis saved", generation_requested: "New caption requested", approved: "Approved", approval_revoked: "Approval cancelled", approval_code_rejected: "Wrong approval code", rejected: "Rejected", scheduled: "Scheduled", date_planned: "Date planned", schedule_cancelled: "Schedule cancelled", schedule_missed: "Missed", publish_started: "Publishing started", publish_failed: "Publishing failed", publish_blocked: "Publishing blocked", publish_resolved: "Attempt resolved", published: "Published", mode_changed: "Posting method changed", instagram_copy_created: "Instagram copy created", drive_connected: "Drive connected", drive_disconnected: "Drive disconnected", drive_file_error: "Drive file problem", instagram_connected: "Instagram connected", instagram_disconnected: "Instagram disconnected", database_restored: "Database restored" };
const MODES = { REEL_API: "Publish automatically as a Reel", REEL_MANUAL: "I will post it myself", TRIAL_MANUAL: "Trial Reel, I will post it myself" };

/* All text goes in through textContent, so captions and file names can never run as HTML. */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== "list") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
let toastTimer;
function toast(msg, bad) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = bad ? "on bad" : "on";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ""), bad ? 9000 : 4500);
}
async function api(method, path, body) {
  const file = body instanceof Blob;
  let r;
  try {
    r = await fetch(path, { method, headers: { "X-JOO": "1", ...(body && !file ? { "Content-Type": "application/json" } : {}) }, body: file ? body : body && JSON.stringify(body) });
  } catch { throw new Error("The JOO app is not answering. Is it still running?"); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
  return data;
}
/* Button that disables itself while working and reports errors. */
function btn(text, fn, cls) {
  return h("button", { type: "button", className: cls || "", onclick: async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    try { await fn(); } catch (e) { toast(e.message, true); } finally { b.disabled = false; }
  } }, text);
}
const tag = (s) => h("span", { className: `tag ${s}` }, LABEL[s]);
/* Server times are already in your configured zone; read the digits as they are. */
function when(iso, full) {
  if (!iso) return "";
  const d = new Date(iso.slice(0, 16) + "Z");
  return d.toLocaleString("en-GB", { timeZone: "UTC", weekday: full ? "long" : "short", day: "numeric", month: full ? "long" : "short", hour: "2-digit", minute: "2-digit" });
}
const mb = (n) => (n / 1e6).toFixed(1) + " MB";
async function copy(text, msg) { await navigator.clipboard.writeText(text); toast(msg || "Copied"); }

/* ---- pages ---- */
function eventRows(events) {
  if (!events.length) return h("p", { className: "muted" }, "Nothing yet.");
  return h("ul", { className: "rows" }, events.map((e) => h("li", null,
    h("span", { className: "grow", dir: "auto" }, e.item_id ? h("a", { href: `#item/${e.item_id}` }, EVENT[e.kind] || e.kind) : EVENT[e.kind] || e.kind,
      e.detail && h("span", { className: "muted" }, "  " + e.detail)), h("time", null, when(e.at)))));
}
async function overview() {
  const [{ counts: c, health }, upcoming, events] = await Promise.all([api("GET", "/api/overview"), api("GET", "/api/items?status=SCHEDULED,MISSED"), api("GET", "/api/events?limit=8")]);
  const stat = (n, label, status, hot) => h("a", { href: status ? `#library/${status}` : "#library", className: hot && n ? "hot" : "" }, h("strong", null, String(n)), h("span", null, label));
  upcoming.sort((a, b) => (a.scheduled_at || "").localeCompare(b.scheduled_at || ""));
  return [h("h1", null, "Overview"),
    h("div", { className: "stats" }, stat(c.total, "Videos"), stat(c.NEW + c.PROCESSING, "New", "NEW,PROCESSING"), stat(c.DRAFT, "Need a caption", "DRAFT"),
      stat(c.PENDING_APPROVAL, "Waiting for you", "PENDING_APPROVAL", true), stat(c.APPROVED, "Approved", "APPROVED"), stat(c.SCHEDULED, "Scheduled", "SCHEDULED"),
      stat(c.PUBLISHED, "Published", "PUBLISHED"), stat(c.FAILED + c.MISSED, "Failed or missed", "FAILED,MISSED", true)),
    h("div", { className: "cols" },
      h("section", null, h("h2", null, "Schedule"), upcoming.length ? h("ul", { className: "rows" }, upcoming.map((i) => h("li", null,
        h("a", { className: "grow", dir: "auto", href: `#item/${i.id}` }, i.cover_headline || i.name), tag(i.status), h("time", null, when(i.scheduled_at)))))
        : h("p", { className: "muted" }, "Nothing scheduled. Approve a Reel, then pick a date.")),
      h("section", null, h("h2", null, "Latest activity"), eventRows(events))),
    !health.ffmpeg && h("p", { className: "alert" }, "FFmpeg is not installed, so videos cannot be processed. See INSTALLATION_GUIDE.md.")];
}
function card(i) {
  const img = i.duration ? h("img", { className: "thumb", src: `/media/${i.id}/frame/0`, alt: "", loading: "lazy" }) : h("div", { className: "thumb" }, LABEL[i.status]);
  return h("a", { className: "card", href: `#item/${i.id}` }, img, h("div", { className: "when" }, tag(i.status)),
    h("p", { dir: "auto" }, i.cover_headline || i.caption || i.name),
    h("span", { className: "when" }, i.published_at ? `Posted ${when(i.published_at)}` : i.scheduled_at ? when(i.scheduled_at) : `Added ${when(i.created_at)}`));
}
function uploader() {
  const input = h("input", { type: "file", accept: ".mp4,.mov,.m4v,.mkv,.webm", hidden: true, onchange: async () => {
    const f = input.files[0];
    if (!f) return;
    toast(`Adding ${f.name}…`);
    try {
      const r = await api("PUT", `/api/videos?name=${encodeURIComponent(f.name)}`, f);
      toast(r.duplicate ? "This video is already in the library." : "Video added.");
      location.hash = `#item/${r.item_id}`;
    } catch (e) { toast(e.message, true); }
    input.value = "";
  } });
  return [input, h("button", { type: "button", onclick: () => input.click() }, "Add video from computer")];
}
async function library(filter) {
  const items = await api("GET", "/api/items" + (filter ? `?status=${filter}` : ""));
  const select = h("select", { "aria-label": "Filter by status", onchange: (e) => (location.hash = e.target.value ? `#library/${e.target.value}` : "#library") },
    h("option", { value: "" }, "All"), Object.entries(LABEL).map(([k, v]) => h("option", { value: k }, v)));
  if (filter && filter.includes(",")) select.append(h("option", { value: filter }, filter.split(",").map((x) => LABEL[x]).join(" / ")));
  select.value = filter || "";
  return [h("div", { className: "toolbar" }, h("h1", null, "Library"), select, uploader(), btn("Sync Google Drive", async () => {
    const r = await api("POST", "/api/drive/sync");
    toast(`${r.new} new, ${r.duplicates} duplicates` + (r.errors.length ? `. ${r.errors.join("; ")}` : ""), r.errors.length > 0);
    render();
  })), items.length ? h("div", { className: "grid" }, items.map(card)) : h("p", { className: "muted" }, filter ? "Nothing with this status." : "No videos yet. Add one from your computer, or connect Google Drive in Settings.")];
}
async function approval() {
  const [items, waiting] = await Promise.all([api("GET", "/api/items?status=PENDING_APPROVAL"), api("GET", "/api/items?status=DRAFT")]);
  return [h("h1", null, "Approval"), items.length ? h("div", { className: "grid" }, items.map(card)) : h("p", { className: "muted" }, "Nothing is waiting for you."),
    waiting.length > 0 && h("section", { className: "panel" }, h("h2", null, `${waiting.length} waiting for a caption`), h("p", { className: "muted" }, "Claude Desktop writes these. Paste this into a Claude chat:"),
      btn("Copy prompt for Claude", () => copy("Check JOO for new videos. For each one, look at the frames, save the analysis, then write and save the Reel draft.")))];
}
let month = null;
async function calendar() {
  const [items, { now }] = await Promise.all([api("GET", "/api/items"), api("GET", "/api/settings")]);
  const today = now.match(/\d{4}-\d\d-\d\d/)[0];
  month = month || today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const shift = (d) => { month = new Date(Date.UTC(y, m - 1 + d, 1)).toISOString().slice(0, 7); render(); };
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 1) % 7; // weeks start on Saturday
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array.from({ length: lead }, () => h("div", { className: "out" }));
  for (let d = 1; d <= days; d++) {
    const key = `${month}-${String(d).padStart(2, "0")}`;
    const here = items.map((i) => ({ i, at: i.published_at || i.scheduled_at })).filter((x) => x.at && x.at.startsWith(key)).sort((a, b) => a.at.localeCompare(b.at));
    cells.push(h("div", { className: `${key === today ? "today" : ""} ${here.length ? "" : "empty"}` }, h("b", null, String(d)), here.map(({ i, at }) =>
      h("a", { href: `#item/${i.id}`, dir: "auto", title: `${LABEL[i.status]}: ${i.cover_headline || i.name}`, className: ["SCHEDULED", "PUBLISHED", "PUBLISHING"].includes(i.status) ? "" : "plan" }, `${at.slice(11, 16)} ${i.cover_headline || i.name}`))));
  }
  while (cells.length % 7) cells.push(h("div", { className: "out" }));
  return [h("div", { className: "toolbar" }, h("h1", null, new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })),
    btn("Previous", () => shift(-1)), btn("Next", () => shift(1))),
  h("div", { className: "cal" }, ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map((x) => h("div", { className: "dow" }, x)), cells),
  h("p", { className: "muted" }, "Outlined entries have a date but are not scheduled, so they will not be posted.")];
}
async function ideas() {
  const list = await api("GET", "/api/ideas");
  return [h("div", { className: "toolbar" }, h("h1", null, "Ideas"), btn("Copy prompt for Claude", () => copy("Use the JOO tools to come up with 5 new Reel ideas that I have not covered yet, and save them."))),
    list.length ? h("ul", { className: "rows" }, list.map((i) => h("li", null, h("div", { className: "grow", dir: "auto" }, h("strong", null, i.title), i.hook && h("div", null, i.hook), h("div", { className: "muted" }, [i.topic, i.notes].filter(Boolean).join(": "))),
      btn("Remove", async () => { await api("DELETE", `/api/ideas/${i.id}`); render(); }, "quiet")))) : h("p", { className: "muted" }, "No ideas saved. Ask Claude Desktop for some.")];
}
async function history() {
  const [items, events] = await Promise.all([api("GET", "/api/items?status=PUBLISHED"), api("GET", "/api/events?limit=300")]);
  const bad = events.filter((e) => /fail|missed|blocked|error/.test(e.kind));
  return [h("h1", null, "History"), h("section", { className: "panel" }, h("h2", null, "Published"), items.length ? h("ul", { className: "rows" }, items.map((i) => h("li", null, h("a", { className: "grow", dir: "auto", href: `#item/${i.id}` }, i.cover_headline || i.name),
    i.permalink && h("a", { href: i.permalink, target: "_blank", rel: "noreferrer" }, "Open on Instagram"), h("time", null, when(i.published_at))))) : h("p", { className: "muted" }, "Nothing published yet.")),
  h("div", { className: "cols" }, h("section", null, h("h2", null, "Problems"), eventRows(bad)), h("section", null, h("h2", null, "Full log"), eventRows(events)))];
}
async function settings() {
  const s = await api("GET", "/api/settings"), d = s.drive, ig = s.instagram;
  const facts = (o) => h("dl", null, Object.entries(o).filter(([, v]) => v).map(([k, v]) => [h("dt", null, k), h("dd", null, String(v))]));
  const token = h("input", { type: "password", autocomplete: "off", "aria-label": "User access token" });
  const act = (path, body, msg) => async () => { await api("POST", path, body); toast(msg); render(); };
  return [h("h1", null, "Settings"), h("div", { className: "cols" },
    h("div", null,
      h("section", { className: "panel" }, h("h2", null, "Google Drive"),
        facts({ Status: d.connected ? "Connected" : "Not connected", Folder: d.folder, "Last sync": d.last_sync && when(new Date(d.last_sync.at).toLocaleString("sv-SE", { timeZone: s.timezone }).replace(" ", "T")), Checks: `every ${d.poll_minutes} minutes`, "Moves files": d.moves_files ? "Yes, between the 01 to 06 folders. Never deletes." : "No, read-only" }), h("br"),
        d.error && h("p", { className: "alert" }, d.error), d.connected && d.last_sync?.errors?.length > 0 && h("p", { className: "alert" }, d.last_sync.errors.join("; ")),
        !d.client_file_present && !d.connected && h("p", { className: "muted" }, "First create your free Google client file. GOOGLE_DRIVE_SETUP.md has the steps."),
        h("div", { className: "actions" }, btn(d.connected ? "Reconnect" : "Connect Google Drive", act("/api/drive/connect", null, "Finish signing in in the browser tab that opens, then come back here."), d.connected ? "" : "primary"), d.connected && btn("Disconnect", act("/api/drive/disconnect", null, "Disconnected")))),
      h("section", { className: "panel" }, h("h2", null, "Instagram"),
        facts({ Status: ig.connected ? `Connected as @${ig.account.username}` : "Not connected", Page: ig.account?.page_name, "Graph API": ig.graph_version, Publishing: s.publishing_enabled ? "On" : "Off. Nothing can be posted until JOO_PUBLISHING_ENABLED=true in .env" }), h("br"),
        ig.choices.map((c) => h("p", null, btn(`Use @${c.username} (${c.page_name})`, act("/api/instagram/choose", { account_id: c.id }, "Connected")))),
        !ig.app_configured && h("p", { className: "muted" }, "Add your Meta app ID and secret to .env first. INSTAGRAM_SETUP.md has the steps."),
        h("div", { className: "actions" }, btn(ig.connected ? "Reconnect" : "Connect Instagram", async () => { location.href = (await api("POST", "/api/instagram/connect")).url; }, ig.connected ? "" : "primary"),
          ig.connected && btn("Test connection", async () => toast(`Working: @${(await api("POST", "/api/instagram/check")).username}`)), ig.connected && btn("Disconnect", act("/api/instagram/disconnect", null, "Disconnected"))),
        ig.app_configured && h("details", null, h("summary", null, "Connect with a token instead"), h("p", { className: "muted" }, "Only if the normal login does not work. It is sent to Meta and stored on this computer."), token, h("br"), h("br"),
          btn("Connect with token", async () => { await api("POST", "/api/instagram/token", { token: token.value }); token.value = ""; toast("Connected"); render(); })))),
    h("div", null,
      h("section", { className: "panel" }, h("h2", null, "Scheduling"), facts({ "Time zone": s.timezone, "Time now": s.now, "Late posts": `Marked as missed after ${s.missed_grace_minutes} minutes` })),
      h("section", { className: "panel" }, h("h2", null, "Storage"), facts({ Folder: s.data_dir, Videos: `${s.library_mb} MB`, "Free space": `${s.disk_free_gb} GB` }), h("br"),
        btn("Back up the database", async () => toast(`Saved: ${(await api("POST", "/api/backup")).file}`)), h("p", { className: "muted" }, "Backups run daily and cover text and history, not the video files.")),
      h("p", { className: "muted" }, "To change these values, edit .env and restart the app.")))];
}

/* ---- one Reel ---- */
let dirty = false;
async function item(id) {
  const d = await api("GET", `/api/items/${id}`), v = d.version || {}, m = d.video.meta || {}, a = d.video.analysis;
  dirty = false;
  const locked = ["PUBLISHING", "PUBLISHED", "NEW", "PROCESSING"].includes(d.status), manual = d.mode !== "REEL_API";
  const post = (path, body, msg) => async () => { await api("POST", `/api/items/${id}/${path}`, body || {}); if (msg) toast(msg); await render(); };
  const F = {};
  const field = (key, label, rows, val) => h("label", null, h("span", null, label), F[key] = h(rows ? "textarea" : "input", { rows, dir: "auto", disabled: locked, value: val ?? v[key] ?? "", oninput: () => { dirty = true; update(); } }));
  let thumb = v.thumb_offset_ms || 0;
  const counter = h("span"), save = btn("Save changes", async () => {
    await api("PATCH", `/api/items/${id}`, values());
    toast("Saved."); await render();
  });
  const values = () => ({ hook: F.hook.value, alt_hook: F.alt_hook.value, caption: F.caption.value, cta: F.cta.value, hashtags: F.hashtags.value.split(/[\s,،]+/).filter(Boolean), cover_headline: F.cover_headline.value, pinned_comment: F.pinned_comment.value, thumb_offset_ms: thumb });
  const approveBtn = btn(d.approved ? "Approved" : "Approve this version", post("approve", { fingerprint: d.fingerprint }, "Approved. Any change will need a new approval."), "primary");
  function update() {
    const n = [F.caption.value, F.cta.value, F.hashtags.value].filter(Boolean).join("\n\n").length;
    counter.textContent = `${n} / 2200`;
    save.disabled = !dirty || locked;
    approveBtn.disabled = dirty || d.approved || !d.final_caption || d.status === "DRAFT";
    approveBtn.title = dirty ? "Save your changes first" : "";
  }
  const frames = d.video.keyframes.map((f, n) => h("button", { type: "button", disabled: locked || !d.version, title: `Use ${f.t}s as the cover`, className: Math.round(f.t * 1000) === thumb ? "on" : "", onclick: (e) => {
    thumb = Math.round(f.t * 1000); vid.currentTime = f.t; dirty = true; update();
    e.currentTarget.parentNode.querySelectorAll(".on").forEach((x) => x.classList.remove("on")); e.currentTarget.classList.add("on");
  } }, h("img", { src: `/media/${id}/frame/${n}`, alt: `Frame at ${f.t} seconds` })));
  const vid = h("video", { src: `/media/${id}/video`, controls: true, preload: "metadata" });
  const dt = h("input", { type: "datetime-local", value: (d.scheduled_at || "").slice(0, 16), "aria-label": "Date and time" });
  const note = h("input", { dir: "auto", placeholder: "Optional: what should change?", "aria-label": "Note for the new caption" });
  const link = h("input", { type: "url", placeholder: "https://www.instagram.com/reel/…", "aria-label": "Instagram link" });
  const mode = h("select", { "aria-label": "Posting method", disabled: locked, onchange: async () => { try { await api("POST", `/api/items/${id}/mode`, { mode: mode.value }); } catch (e) { toast(e.message, true); } render(); } }, Object.entries(MODES).map(([k, t]) => h("option", { value: k }, t)));
  mode.value = d.mode;

  const decide = !locked && d.version && h("section", { className: "panel decide" }, h("h2", null, "Your decision"),
    h("label", null, h("span", null, "How it gets posted"), mode),
    h("div", { className: "actions" }, approveBtn, d.status !== "REJECTED" && btn("Reject", post("reject", { text: "" }, "Rejected")), d.approval_code && !d.approved && h("span", { className: "muted" }, "Code for Claude: ", h("span", { className: "code" }, d.approval_code))),
    h("br"), h("label", null, h("span", null, d.approved ? "Schedule" : "Planned date (nothing is posted until you approve and schedule)"), dt),
    h("div", { className: "actions" }, d.approved ? btn(d.status === "SCHEDULED" ? "Reschedule" : "Schedule", () => post("schedule", { when: dt.value }, "Scheduled. Keep the computer on and JOO running at that time.")(), "primary") : btn("Save planned date", () => post("plan", { when: dt.value || null }, "Date saved")()),
      ["SCHEDULED", "MISSED"].includes(d.status) && btn("Remove from schedule", post("cancel", null, "Removed from the schedule"))),
    manual && d.approved && h("div", null, h("br"), h("h2", null, "Post it yourself"), h("p", { className: "muted" }, d.mode === "TRIAL_MANUAL" ? "Send the video to your phone, create a Reel in the Instagram app, switch on Trial before sharing, and paste the caption." : "Send the video to your phone, create a Reel in the Instagram app and paste the caption."),
      h("div", { className: "actions" }, btn("Copy caption", () => copy(d.final_caption)), h("a", { className: "btn", href: `/media/${id}/video`, download: d.name }, "Save video")), h("br"),
      h("label", null, h("span", null, "After posting, paste the link"), link), btn("Mark as posted", () => post("posted", { permalink: link.value }, "Recorded")())));

  const el = [h("div", { className: "toolbar" }, h("h1", { dir: "auto" }, v.cover_headline || d.name), tag(d.status)),
    d.error && h("div", { className: "alert" }, d.error, d.uncertain && h("div", { className: "actions" }, h("br"), btn("It is on Instagram", post("resolve", { posted: true })), btn("It was not posted", post("resolve", { posted: false }))),
      d.status === "FAILED" && !d.video.keyframes.length && h("div", { className: "actions" }, btn("Try again", post("retry")))),
    d.video.compliance.length > 0 && h("div", { className: "alert" }, "This video does not meet Instagram's API specs:", h("ul", null, d.video.compliance.map((x) => h("li", null, x))), h("br"), btn("Create an Instagram-ready copy", async () => { toast("Converting. Long videos take a few minutes."); await post("convert", null, "Copy created. The original is unchanged.")(); })),
    h("div", { className: "detail" }, h("div", null, vid, h("div", { className: "frames" }, frames),
      d.version && !manual && h("p", { className: "muted" }, "Pick a frame to use it as the cover."),
      h("details", null, h("summary", null, "Video details"), h("dl", null, [["File", d.name], ["Length", m.duration && `${m.duration} s`], ["Size", m.width && `${m.width} × ${m.height} (${m.aspect_ratio})`], ["Frame rate", m.fps], ["Audio", m.duration && (m.has_audio ? "Yes" : "No")], ["File size", d.video.size && mb(d.video.size)], ["Source", d.video.source]].filter((x) => x[1]).map(([k, x]) => [h("dt", null, k), h("dd", null, String(x))])))),
    h("div", null,
      d.warnings.length > 0 && h("div", { className: "alert" }, "Check before approving:", h("ul", null, d.warnings.map((w) => h("li", null, w)))),
      !d.version && !locked && h("section", { className: "panel" }, h("h2", null, "No caption yet"), h("p", null, "Ask Claude Desktop to write it, or write it yourself below."), btn("Copy prompt for Claude", () => copy(`Use the JOO tools on content ${id}: look at the frames, save the analysis, then write and save the Reel draft.`), "primary")),
      d.version && d.generation_requested && h("div", { className: "alert" }, "A new caption was requested. ", btn("Copy prompt for Claude", () => copy(`Use the JOO tools to write a new draft for content ${id}, then save it.`))),
      decide,
      h("section", { className: "panel" }, h("h2", null, "Text"), field("hook", "Main hook"), field("alt_hook", "Alternative hook"), field("caption", "Caption", 11), field("cta", "CTA"), field("hashtags", "Hashtags", 2, (v.hashtags || []).join(" ")), field("cover_headline", "Cover headline"), field("pinned_comment", "Pinned comment (you pin it yourself in the app)", 2),
        h("div", { className: "actions" }, save, h("span", { className: "muted" }, counter)), d.approved && !locked && h("p", { className: "muted" }, "Changing the caption, CTA, hashtags or cover cancels the approval.")),
      !locked && d.version && h("section", { className: "panel" }, h("h2", null, "Ask for a new caption"), h("div", { className: "actions" }, note), h("br"), btn("Request new caption", () => post("regenerate", { text: note.value }, "Requested. Claude Desktop will see it when you ask it to check JOO.")())),
      d.final_caption && h("section", { className: "panel" }, h("h2", null, "Exactly what will be posted"), h("div", { className: "final" }, d.final_caption)),
      a && h("section", { className: "panel" }, h("h2", null, "Claude's analysis of the frames"), h("dl", null, [["Topic", a.main_topic], ["Exercise", a.exercise], ["Message", a.educational_message], ["Audience", a.target_audience], ["Hook opportunity", a.hook_opportunity], ["Key moments", a.visual_moments.join(" / ")], ["Title", a.suggested_title], ["Cover text", a.suggested_cover_text], ["CTA", a.suggested_cta], ["Not sure about", a.uncertainties]].filter((x) => x[1]).map(([k, x]) => [h("dt", null, k), h("dd", { dir: "auto" }, x)]))),
      h("section", { className: "panel" }, h("details", null, h("summary", null, "History"), eventRows(d.events)), d.versions.length > 1 && h("details", null, h("summary", null, "Earlier versions"), d.versions.slice(1).map((x) => h("div", null, h("p", { className: "muted" }, `Version ${x.number}, ${x.author}, ${when(x.created_at)}`), h("div", { className: "final" }, x.caption))))))) ];
  update();
  return el;
}

/* ---- shell ---- */
const ROUTES = { overview, library, approval, calendar, ideas, history, settings, item };
let current = location.hash, seq = 0;
async function render() {
  const [page, arg] = (location.hash.slice(1) || "overview").split("/");
  const n = ++seq;
  try {
    const content = await (ROUTES[page] || overview)(arg && decodeURIComponent(arg));
    if (n !== seq) return;
    view.replaceChildren(...content.flat(9).filter(Boolean));
  } catch (e) {
    if (n === seq) view.replaceChildren(h("h1", null, "Could not load this page"), h("p", null, e.message), btn("Try again", render));
  }
  shell(page);
}
async function shell(page) {
  let o = null;
  try { o = await api("GET", "/api/overview"); } catch { /* shown below */ }
  $("#nav").replaceChildren(...Object.entries(PAGES).map(([k, t]) => h("a", { href: `#${k}`, "aria-current": k === page ? "page" : null }, t, k === "approval" && o?.counts.PENDING_APPROVAL ? h("i", null, String(o.counts.PENDING_APPROVAL)) : null)));
  $("#notice").textContent = !o ? "The JOO app is not answering. Start it again." : !o.health.publishing_enabled && o.counts.SCHEDULED ? "Publishing is off, so automatic posts will be marked as missed. Turn it on in .env when you are ready." : "";
}
window.addEventListener("hashchange", () => {
  if (location.hash === current) return;
  if (dirty && !confirm("You have unsaved changes. Leave anyway?")) { history_restore(); return; }
  dirty = false; current = location.hash; scrollTo(0, 0); render();
});
function history_restore() { window.history.replaceState(null, "", current || "#overview"); }
window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
/* Refresh quietly, but never while you are typing or watching. */
setInterval(() => {
  const busy = dirty || document.hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || [...document.querySelectorAll("video")].some((v) => !v.paused || v.currentTime > 0) || document.querySelector("details[open]");
  if (!busy) render();
}, 20000);
render();

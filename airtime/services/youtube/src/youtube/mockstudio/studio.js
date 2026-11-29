// The mock Studio's pages: dashboard, upload dialog, video edit page, subtitles page, Advanced-mode
// analytics and the engagement report. Element names and ids follow the real Studio.
"use strict";

const CHANNEL = document.body.dataset.channel;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const api = (path, body) =>
  fetch(path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => r.json());

const LANGUAGES = ["Arabic", "Bengali", "Chinese", "Dutch", "English", "French", "German", "Hindi", "Indonesian", "Italian",
  "Japanese", "Korean", "Marathi", "Polish", "Portuguese", "Russian", "Spanish", "Tamil", "Telugu", "Turkish", "Vietnamese"];
const OPTIONS = {
  languages: LANGUAGES,
  certs: ["None", "This content has never aired on television in the U.S.",
    "This content has only aired on television in the U.S. without captions"],
  categories: ["Autos & Vehicles", "Comedy", "Education", "Entertainment", "Film & Animation", "Gaming", "Howto & Style",
    "Music", "News & Politics", "Nonprofits & Activism", "People & Blogs", "Pets & Animals", "Science & Technology",
    "Sports", "Travel & Events"],
};
const PLAYLISTS = ["Space Shorts", "Science Explained"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

// ---- shared widgets -------------------------------------------------------------------------
function radio(name, label, checked) {
  return `<tp-yt-paper-radio-button name="${name}" role="radio" aria-checked="${checked ? "true" : "false"}"${checked ? " checked" : ""}>${label}</tp-yt-paper-radio-button>`;
}
function trigger(options, text, attrs = "") {
  return `<ytcp-dropdown-trigger role="button" tabindex="0" data-options="${options}" ${attrs}><span class="dropdown-trigger-text">${esc(text)}</span></ytcp-dropdown-trigger>`;
}
function chip(tag) {
  return `<ytcp-chip><span class="chip-text">${esc(tag)}</span><ytcp-icon-button id="delete-icon" icon="close" role="button">×</ytcp-icon-button></ytcp-chip>`;
}

function editor(v) {
  const kids = v.made_for_kids;
  const altered = v.altered_content;
  return `
  <ytcp-video-metadata-editor-basics>
    <ytcp-social-suggestions-textbox id="title-textarea"><div class="label">Title (required)</div>
      <div id="textbox" contenteditable="true" role="textbox" aria-label="Add a title that describes your video">${esc(v.title)}</div></ytcp-social-suggestions-textbox>
    <ytcp-social-suggestions-textbox id="description-textarea"><div class="label">Description</div>
      <div id="textbox" contenteditable="true" role="textbox" aria-label="Tell viewers about your video">${esc(v.description)}</div></ytcp-social-suggestions-textbox>
    <ytcp-thumbnails-compact-editor-uploader><div class="label">Thumbnail</div>
      <input id="file-loader" type="file" accept="image/jpeg,image/png" hidden><span class="thumb-name">${esc(v.thumbnail || "")}</span>
    </ytcp-thumbnails-compact-editor-uploader>
    <ytcp-video-metadata-playlists><div class="label">Playlists</div>
      <ytcp-dropdown-trigger role="button" tabindex="0" class="playlist-trigger"><span class="dropdown-trigger-text">${esc((v.playlists || []).join(", ") || "Select")}</span></ytcp-dropdown-trigger>
    </ytcp-video-metadata-playlists>
    <div class="label">Audience</div>
    <tp-yt-paper-radio-group id="audience">
      ${radio("VIDEO_MADE_FOR_KIDS_MFK", "Yes, it's made for kids", kids === true)}
      ${radio("VIDEO_MADE_FOR_KIDS_NOT_MFK", "No, it's not made for kids", kids === false)}
    </tp-yt-paper-radio-group>
  </ytcp-video-metadata-editor-basics>
  <ytcp-button id="toggle-button" role="button">Show more</ytcp-button>
  <ytcp-video-metadata-editor-advanced hidden>
    <div class="label">Altered content</div>
    <tp-yt-paper-radio-group id="altered">
      ${radio("VIDEO_HAS_ALTERED_CONTENT_YES", "Yes", altered === true)}
      ${radio("VIDEO_HAS_ALTERED_CONTENT_NO", "No", altered === false)}
    </tp-yt-paper-radio-group>
    <div class="label">Tags</div>
    <ytcp-form-input-container id="tags-container">
      <div id="chip-bar">${(v.tags || []).map(chip).join("")}</div>
      <input id="text-input" aria-label="Tags" placeholder="Add tag">
      <ytcp-icon-button id="clear-button" role="button" aria-label="Clear"${(v.tags || []).length ? "" : " hidden"}>✕</ytcp-icon-button>
    </ytcp-form-input-container>
    <div class="label">Language and caption certification</div>
    <ytcp-form-language-input id="language-input"><div class="label">Video language</div>${trigger("languages", v.language || "Select")}</ytcp-form-language-input>
    <ytcp-form-select id="caption-certification"><div class="label">Caption certification</div>${trigger("certs", v.caption_certification || "None")}</ytcp-form-select>
    <div class="label">Category</div>
    <div id="category"><ytcp-select><ytcp-text-dropdown-trigger role="button" tabindex="0" data-options="categories"><span class="dropdown-trigger-text">${esc(v.category || "People & Blogs")}</span></ytcp-text-dropdown-trigger></ytcp-select></div>
  </ytcp-video-metadata-editor-advanced>`;
}

function today() {
  const d = new Date();
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function visibility(v) {
  const vis = v.visibility || "";
  return `
  <div class="label">Save or publish</div>
  <tp-yt-paper-radio-group id="privacy-radios">
    ${radio("PRIVATE", "Private", vis === "private")}
    ${radio("UNLISTED", "Unlisted", vis === "unlisted")}
    ${radio("PUBLIC", "Public", vis === "public")}
  </tp-yt-paper-radio-group>
  <ytcp-button id="second-container-expand-button" role="button">Schedule</ytcp-button>
  <div id="second-container" hidden>
    <ytcp-datetime-picker>
      <ytcp-text-dropdown-trigger id="datepicker-trigger" role="button"><span class="dropdown-trigger-text">${today()}</span></ytcp-text-dropdown-trigger>
      <ytcp-form-input-container id="time-of-day-container"><tp-yt-paper-input><input class="time-input" value="12:00 AM" aria-label="Time"></tp-yt-paper-input></ytcp-form-input-container>
      <span class="timezone">${esc(TZ)}</span>
    </ytcp-datetime-picker>
  </div>`;
}

function collectDetails(root) {
  // innerText of a hidden element has no line breaks: read the pane while it is shown
  const wasHidden = root.hidden;
  root.hidden = false;
  try { return readDetails(root); } finally { root.hidden = wasHidden; }
}

function readDetails(root) {
  const checked = (group) => $(`${group} tp-yt-paper-radio-button[aria-checked="true"]`, root)?.getAttribute("name") || null;
  const triggerText = (sel) => $(`${sel} .dropdown-trigger-text`, root)?.textContent.trim() || null;
  const kids = checked("#audience");
  const altered = checked("#altered");
  const playlists = triggerText("ytcp-video-metadata-playlists");
  return {
    title: $("#title-textarea #textbox", root).innerText.trim(),
    description: $("#description-textarea #textbox", root).innerText.replace(/\n+$/, ""),
    thumbnail: $(".thumb-name", root).textContent || null,
    playlists: playlists && playlists !== "Select" ? playlists.split(", ") : [],
    made_for_kids: kids ? kids === "VIDEO_MADE_FOR_KIDS_MFK" : null,
    altered_content: altered ? altered === "VIDEO_HAS_ALTERED_CONTENT_YES" : null,
    tags: $$("#chip-bar .chip-text", root).map((e) => e.textContent),
    language: triggerText("#language-input") === "Select" ? null : triggerText("#language-input"),
    caption_certification: triggerText("#caption-certification"),
    category: triggerText("#category"),
  };
}
function collectVisibility(root) {
  if (!$("#second-container", root).hidden) {
    return { visibility: "scheduled",
      schedule: { date: $("#datepicker-trigger", root).innerText.trim(), time: $("#time-of-day-container input", root).value, tz: TZ } };
  }
  const name = $('#privacy-radios tp-yt-paper-radio-button[aria-checked="true"]', root)?.getAttribute("name");
  return { visibility: name ? name.toLowerCase() : null, schedule: null };
}

// One global listbox serves every dropdown (language, category, certification, add language).
let dropdownTarget = null;
function openDropdown(target, options, onPick) {
  const box = $("#dropdown");
  box.innerHTML = options.map((o) => `<tp-yt-paper-item role="option">${esc(o)}</tp-yt-paper-item>`).join("");
  box.hidden = false;
  dropdownTarget = { target, onPick };
}

// ---- event handling -------------------------------------------------------------------------
document.addEventListener("click", (ev) => {
  const t = ev.target;
  const hit = (sel) => t.closest(sel);
  let el;
  if ((el = hit("#create-icon"))) { $("#create-menu").hidden = !$("#create-menu").hidden; return; }
  if ((el = hit("#text-item-0"))) { $("#create-menu").hidden = true; openUploadDialog(); return; }
  if ((el = hit("#dropdown tp-yt-paper-item"))) {
    const pick = el.textContent.trim();
    $("#dropdown").hidden = true;
    const { target, onPick } = dropdownTarget || {};
    dropdownTarget = null;
    if (onPick) onPick(pick);
    else if (target) { $(".dropdown-trigger-text", target).textContent = pick; dirty(); }
    return;
  }
  if ((el = hit("[data-options]"))) { openDropdown(el, OPTIONS[el.dataset.options]); return; }
  if ((el = hit("tp-yt-paper-radio-button"))) {
    const group = el.closest("tp-yt-paper-radio-group") || el.parentElement;
    $$("tp-yt-paper-radio-button", group).forEach((r) => { r.setAttribute("aria-checked", "false"); r.removeAttribute("checked"); });
    el.setAttribute("aria-checked", "true");
    el.setAttribute("checked", "");
    if (group.id === "privacy-radios") { const sc = group.parentElement.querySelector("#second-container"); if (sc) sc.hidden = true; }
    dirty(); updateDoneLabel(); return;
  }
  if ((el = hit("#toggle-button"))) {
    const adv = $("ytcp-video-metadata-editor-advanced", el.parentElement);
    adv.hidden = !adv.hidden;
    el.textContent = adv.hidden ? "Show more" : "Show less";
    return;
  }
  if ((el = hit("#chip-bar #delete-icon"))) { el.closest("ytcp-chip").remove(); dirty(); return; }
  if ((el = hit("#tags-container #clear-button"))) { $("#chip-bar", el.parentElement).innerHTML = ""; el.hidden = true; dirty(); return; }
  if ((el = hit(".playlist-trigger"))) { openPlaylists(el); return; }
  if ((el = hit("ytcp-playlist-dialog #items label"))) {
    const box = $("ytcp-checkbox-lit", el);
    box.setAttribute("aria-checked", box.getAttribute("aria-checked") === "true" ? "false" : "true");
    return;
  }
  if ((el = hit("ytcp-playlist-dialog .done-button"))) {
    const dialog = el.closest("ytcp-playlist-dialog");
    const names = $$('#items label', dialog).filter((l) => $("ytcp-checkbox-lit", l).getAttribute("aria-checked") === "true")
      .map((l) => $(".label-text", l).textContent);
    $(".dropdown-trigger-text", dialog.owner).textContent = names.join(", ") || "Select";
    dialog.remove(); dirty(); return;
  }
  if ((el = hit("#second-container-expand-button"))) {
    const root = el.parentElement;
    $("#second-container", root).hidden = false;
    $$("#privacy-radios tp-yt-paper-radio-button", root).forEach((r) => { r.setAttribute("aria-checked", "false"); r.removeAttribute("checked"); });
    dirty(); updateDoneLabel(); return;
  }
  if ((el = hit("#datepicker-trigger"))) { openDatePicker(el); return; }
  // upload dialog
  if ((el = hit("ytcp-uploads-dialog #next-button"))) { setStep(upload.step + 1); return; }
  if ((el = hit("ytcp-uploads-dialog #back-button"))) { setStep(upload.step - 1); return; }
  if ((el = hit("ytcp-uploads-dialog #done-button"))) { finishUpload(); return; }
  if ((el = hit("ytcp-uploads-dialog #close-button"))) { closeUploadDialog(); return; }
  if ((el = hit("ytcp-video-share-dialog #close-button, ytcp-uploads-still-processing-dialog #close-button"))) {
    el.closest("ytcp-video-share-dialog, ytcp-uploads-still-processing-dialog").remove(); return;
  }
  // edit page
  if ((el = hit("ytcp-video-metadata-visibility #select-button"))) { openVisibilityPopup(el); return; }
  if ((el = hit("ytcp-video-visibility-select #save-button"))) {
    const popup = el.closest("ytcp-video-visibility-select");
    edit.visibility = collectVisibility(popup);
    $("ytcp-video-metadata-visibility .dropdown-trigger-text").textContent =
      edit.visibility.visibility === "scheduled" ? `Scheduled ${edit.visibility.schedule.date}` : edit.visibility.visibility;
    popup.hidden = true; dirty(); return;
  }
  if ((el = hit("ytcp-button#save"))) { if (!el.hasAttribute("disabled")) saveEdit(el); return; }
  // subtitles page
  if ((el = hit("#add-translations-button"))) {
    openDropdown(el, LANGUAGES, (lang) => { if (!translations.languages.includes(lang)) translations.languages.push(lang); renderRows(); });
    return;
  }
  if ((el = hit("ytgn-video-translation-row #metadata-add"))) { openMetadataDialog(el.closest("ytgn-video-translation-row").dataset.lang); return; }
  if ((el = hit("ytgn-video-translation-row #captions-add"))) { openCaptionsMenu(el.closest("ytgn-video-translation-row").dataset.lang); return; }
  if ((el = hit("#choose-upload-file"))) { openCaptionsDialog(el.closest("ytgn-captions-method-menu")); return; }
  if ((el = hit("ytgn-captions-upload-dialog #confirm-button"))) { captionsContinue(el.closest("ytgn-captions-upload-dialog")); return; }
  if ((el = hit("#publish-button"))) { publishTranslation(el); return; }
  // analytics
  if ((el = hit("#export-button"))) { $("#export-menu").hidden = false; return; }
  if ((el = hit("#export-menu tp-yt-paper-item"))) {
    $("#export-menu").hidden = true;
    if (el.dataset.format === "csv") {
      const a = document.createElement("a");
      a.href = "/__mock/export" + location.search;
      a.download = "";
      document.body.appendChild(a); a.click(); a.remove();
    }
  }
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.matches("#tags-container #text-input") && t.value.includes(",")) {
    const parts = t.value.split(",");
    t.value = parts.pop();
    const bar = $("#chip-bar", t.parentElement);
    parts.map((p) => p.trim()).filter(Boolean).forEach((p) => bar.insertAdjacentHTML("beforeend", chip(p)));
    $("#clear-button", t.parentElement).hidden = false;
  }
  dirty();
});

document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.matches("ytcp-uploads-file-picker input[type=file]") && t.files.length) startUpload(t.files[0]);
  if (t.matches("input#file-loader") && t.files.length) { $(".thumb-name", t.parentElement).textContent = t.files[0].name; dirty(); }
  if (t.matches("ytgn-captions-file-upload input[type=file]") && t.files.length) captionsFile(t.closest("ytgn-captions-upload-dialog"), t.files[0]);
});

document.addEventListener("keydown", (ev) => {
  const t = ev.target;
  if (ev.key !== "Enter") return;
  if (t.matches("ytcp-date-picker input")) {
    ev.preventDefault();
    if (/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(t.value.trim())) {
      $(".dropdown-trigger-text", datePickerOwner).textContent = t.value.trim();
      t.closest("ytcp-date-picker").remove(); dirty();
    } else t.setAttribute("aria-invalid", "true");
  }
  if (t.matches("#time-of-day-container input")) {
    ev.preventDefault();
    t.setAttribute("aria-invalid", /^\d{1,2}:\d{2} [AP]M$/.test(t.value.trim()) ? "false" : "true");
  }
  if (t.matches("#tags-container #text-input")) {
    ev.preventDefault();
    if (t.value.trim()) { $("#chip-bar", t.parentElement).insertAdjacentHTML("beforeend", chip(t.value.trim())); t.value = ""; }
  }
});

let datePickerOwner = null;
function openDatePicker(owner) {
  datePickerOwner = owner;
  document.body.insertAdjacentHTML("beforeend", `<ytcp-date-picker class="popup"><tp-yt-paper-dialog>
    <tp-yt-paper-input><input aria-label="Enter date" value="${esc(owner.innerText.trim())}"></tp-yt-paper-input>
    <div class="label">Mon D, YYYY</div></tp-yt-paper-dialog></ytcp-date-picker>`);
}

function openPlaylists(owner) {
  document.body.insertAdjacentHTML("beforeend", `<ytcp-playlist-dialog class="popup">
    <input id="search-input" aria-label="Search for a playlist">
    <div id="items">${PLAYLISTS.map((p) => `<label id="checkbox-label"><ytcp-checkbox-lit role="checkbox" aria-checked="false"></ytcp-checkbox-lit><span class="label-text">${esc(p)}</span></label>`).join("")}</div>
    <ytcp-button class="done-button" role="button">Done</ytcp-button></ytcp-playlist-dialog>`);
  const dialog = $("ytcp-playlist-dialog");
  dialog.owner = owner;
  $("#search-input", dialog).addEventListener("input", (e) => {
    $$("#items label", dialog).forEach((l) => { l.hidden = !l.textContent.toLowerCase().includes(e.target.value.toLowerCase()); });
  });
}

// ---- dashboard ------------------------------------------------------------------------------
function renderDashboard() {
  document.title = "Channel dashboard - YouTube Studio (mock)";
  $("#main").innerHTML = `<ytcd-channel-dashboard><h1>Channel dashboard</h1><div id="cards">Loading…</div></ytcd-channel-dashboard>`;
  setTimeout(() => {  // the cards load after the page, as in Studio
    $("#cards").innerHTML = `<ytcd-card><div class="metric-title">Current subscribers</div>
      <div class="metric-value">${$("#subscribers-template").textContent}</div></ytcd-card>`;
  }, 400);
}

// ---- upload dialog --------------------------------------------------------------------------
const upload = { step: 0, videoId: null, checksDone: false, timer: null };

function openUploadDialog() {
  $("#dialogs").innerHTML = `<ytcp-uploads-dialog><tp-yt-paper-dialog class="dialog">
    <div id="title-row"><h2 id="dialog-title">Upload videos</h2>
      <ytcp-icon-button id="close-button" aria-label="Close" role="button">✕</ytcp-icon-button></div>
    <ytcp-uploads-file-picker><p>Drag and drop video files to upload</p>
      <ytcp-button id="select-files-button" role="button">Select files</ytcp-button>
      <input type="file" name="Filedata" accept="video/*" hidden></ytcp-uploads-file-picker>
    <div class="error-area style-scope ytcp-uploads-dialog" hidden></div>
  </tp-yt-paper-dialog></ytcp-uploads-dialog>`;
  $("#select-files-button").addEventListener("click", () => $("ytcp-uploads-file-picker input").click());
}

async function startUpload(file) {
  const res = await api("/__mock/api/upload", { filename: file.name, size: file.size });
  const dialog = $("ytcp-uploads-dialog tp-yt-paper-dialog");
  if (res.error) { const area = $(".error-area", dialog); area.textContent = res.error; area.hidden = false; return; }
  upload.videoId = res.video_id; upload.step = 0; upload.checksDone = false;
  const v = { title: file.name.replace(/\.[^.]+$/, ""), description: "", tags: [] };
  dialog.innerHTML = `
    <div id="title-row"><h2 id="dialog-title">${esc(v.title)}</h2>
      <ytcp-icon-button id="close-button" aria-label="Close" role="button">✕</ytcp-icon-button></div>
    <ytcp-stepper>${["Details", "Video elements", "Checks", "Visibility"].map((s, i) => `<span id="step-badge-${i}" class="step">${s}</span>`).join(" › ")}</ytcp-stepper>
    <div class="pane" data-step="0"><h3>Details</h3>${editor(v)}</div>
    <div class="pane" data-step="1" hidden><h3>Video elements</h3><p>Add subtitles, an end screen, cards.</p></div>
    <div class="pane" data-step="2" hidden><h3>Checks</h3><p>We'll check your video for issues.</p></div>
    <div class="pane" data-step="3" hidden><ytcp-uploads-review><h3>Visibility</h3>${visibility({})}</ytcp-uploads-review></div>
    <ytcp-video-info><div class="label">Video link</div><div class="video-url-fadeable"><a class="ytcp-video-info" target="_blank"></a></div>
      <div class="label">Filename</div><div>${esc(file.name)}</div></ytcp-video-info>
    <div id="dialog-buttons">
      <ytcp-video-upload-progress><span class="progress-label ytcp-video-upload-progress">Uploading 0% …</span></ytcp-video-upload-progress>
      <ytcp-button id="back-button" role="button" hidden>Back</ytcp-button>
      <ytcp-button id="next-button" role="button">Next</ytcp-button>
      <ytcp-button id="done-button" role="button" hidden>Save</ytcp-button>
    </div>`;
  setTimeout(() => { $("ytcp-video-info a").href = `https://youtube.com/shorts/${res.video_id}`; $("ytcp-video-info a").textContent = `https://youtube.com/shorts/${res.video_id}`; }, 300);
  const total = res.upload_ms; const t0 = Date.now();
  upload.timer = setInterval(() => {
    const label = $("ytcp-uploads-dialog .progress-label");
    if (!label) return clearInterval(upload.timer);
    const p = (Date.now() - t0) / total;
    if (p < 0.5) label.textContent = `Uploading ${Math.round(p * 200)}% … ${Math.ceil((total * 0.5 - (Date.now() - t0)) / 1000)} seconds left`;
    else if (p < 0.75) label.textContent = "Upload complete … Processing will begin shortly";
    else if (p < 1) label.textContent = "Processing up to HD … Checking for issues";
    else { label.textContent = "Checks complete. No issues found."; upload.checksDone = true; clearInterval(upload.timer); }
  }, 100);
}

function setStep(n) {
  upload.step = Math.max(0, Math.min(3, n));
  $$("ytcp-uploads-dialog .pane").forEach((p) => { p.hidden = Number(p.dataset.step) !== upload.step; });
  $("ytcp-uploads-dialog #back-button").hidden = upload.step === 0;
  $("ytcp-uploads-dialog #next-button").hidden = upload.step === 3;
  $("ytcp-uploads-dialog #done-button").hidden = upload.step !== 3;
  updateDoneLabel();
}

function updateDoneLabel() {
  const done = $("ytcp-uploads-dialog #done-button");
  if (!done) return;
  const vis = collectVisibility($("ytcp-uploads-review")).visibility;
  done.textContent = vis === "scheduled" ? "Schedule" : vis === "public" ? "Publish" : "Save";
}

async function finishUpload() {
  const dialog = $("ytcp-uploads-dialog");
  const vis = collectVisibility($("ytcp-uploads-review"));
  if (!vis.visibility) return;  // Studio keeps the button disabled until a visibility is chosen
  const details = collectDetails($('ytcp-uploads-dialog .pane[data-step="0"]'));
  await api(`/__mock/api/videos/${upload.videoId}`, { ...details, ...vis, status: vis.visibility, uploaded: true });
  dialog.remove();
  const done = upload.checksDone;
  $("#dialogs").insertAdjacentHTML("beforeend", done
    ? `<ytcp-video-share-dialog><tp-yt-paper-dialog class="dialog"><h2>Video ${vis.visibility === "public" ? "published" : "saved"}</h2>
         <a href="https://youtube.com/shorts/${upload.videoId}">https://youtube.com/shorts/${upload.videoId}</a>
         <ytcp-button id="close-button" role="button">Close</ytcp-button></tp-yt-paper-dialog></ytcp-video-share-dialog>`
    : `<ytcp-uploads-still-processing-dialog><tp-yt-paper-dialog class="dialog"><h2>Video processing</h2>
         <ytcp-button id="close-button" role="button">Close</ytcp-button></tp-yt-paper-dialog></ytcp-uploads-still-processing-dialog>`);
}

async function closeUploadDialog() {
  clearInterval(upload.timer);
  if (upload.videoId) await api(`/__mock/api/videos/${upload.videoId}`, { status: "draft", visibility: "private" });
  $("ytcp-uploads-dialog").remove();
}

// ---- edit page ------------------------------------------------------------------------------
const edit = { video: null, visibility: null };
function dirty() { const save = $("ytcp-button#save"); if (save && edit.video) save.removeAttribute("disabled"); }

async function renderEdit(id) {
  const res = await fetch(`/__mock/api/videos/${id}`);
  if (!res.ok) { $("#main").innerHTML = `<h1>Video not found</h1>`; return; }
  const v = await res.json();
  document.title = "Video details - YouTube Studio (mock)";
  $("#main").innerHTML = `<ytcp-video-details-section>
    <div id="page-title"><h1>Video details</h1><ytcp-button id="save" role="button" disabled>Save</ytcp-button></div>
    ${v.broken ? '<div class="error-message">Processing abandoned</div>' : ""}
    <ytcp-video-metadata-editor>${editor(v)}</ytcp-video-metadata-editor>
    <ytcp-video-metadata-visibility><div class="label">Visibility</div>
      <ytcp-dropdown-trigger id="select-button" role="button"><span class="dropdown-trigger-text">${esc(v.visibility || "private")}</span></ytcp-dropdown-trigger>
    </ytcp-video-metadata-visibility>
    <ytcp-video-info><div class="video-url-fadeable"><a href="https://youtube.com/shorts/${id}">https://youtube.com/shorts/${id}</a></div></ytcp-video-info>
  </ytcp-video-details-section>`;
  edit.video = v;
}

function openVisibilityPopup(owner) {
  let popup = $("ytcp-video-visibility-select");
  if (!popup) {
    document.body.insertAdjacentHTML("beforeend", `<ytcp-video-visibility-select class="popup">${visibility(edit.video)}
      <ytcp-button id="save-button" role="button">Done</ytcp-button></ytcp-video-visibility-select>`);
    popup = $("ytcp-video-visibility-select");
  }
  popup.hidden = false;
}

async function saveEdit(button) {
  const patch = collectDetails($("ytcp-video-metadata-editor"));
  if (edit.visibility) Object.assign(patch, edit.visibility, { status: edit.visibility.visibility });
  await api(`/__mock/api/videos/${edit.video.video_id}`, patch);
  button.setAttribute("disabled", "");
  document.body.insertAdjacentHTML("beforeend", `<div id="toast">Changes saved</div>`);
}

// ---- subtitles page -------------------------------------------------------------------------
const translations = { video: null, languages: [] };

async function renderTranslations(id) {
  const res = await fetch(`/__mock/api/videos/${id}`);
  if (!res.ok) { $("#main").innerHTML = `<h1>Video not found</h1>`; return; }
  translations.video = await res.json();
  const v = translations.video;
  translations.languages = [...new Set([v.language || "English", ...Object.keys(v.localizations), ...Object.keys(v.captions)])];
  document.title = "Video subtitles - YouTube Studio (mock)";
  $("#main").innerHTML = `<ytgn-video-translations-section><h1>Video subtitles</h1>
    <ytcp-button id="add-translations-button" role="button">Add language</ytcp-button><div id="rows"></div></ytgn-video-translations-section>`;
  renderRows();
}

function renderRows() {
  const v = translations.video;
  const original = v.language || "English";
  $("#rows").innerHTML = translations.languages.map((lang) => {
    const meta = lang === original || v.localizations[lang];
    const caps = v.captions[lang];
    return `<ytgn-video-translation-row role="row" data-lang="${esc(lang)}">
      <div class="language-cell">${esc(lang)}${lang === original ? " (Video language)" : ""}</div>
      <div class="metadata-cell">${meta ? '<span class="status">Published</span>' : '<ytcp-button id="metadata-add" role="button" aria-label="Add title and description">Add</ytcp-button>'}</div>
      <div class="captions-cell">${caps ? '<span class="status">Published</span>' : '<ytcp-button id="captions-add" role="button" aria-label="Add subtitles">Add</ytcp-button>'}</div>
    </ytgn-video-translation-row>`;
  }).join("");
}

function openMetadataDialog(lang) {
  const v = translations.video;
  $("#dialogs").innerHTML = `<ytgn-metadata-editor-dialog data-lang="${esc(lang)}"><tp-yt-paper-dialog class="dialog">
    <h2>${esc(lang)}: title and description</h2>
    <div class="label">Original title</div><div>${esc(v.title)}</div>
    <ytcp-form-textarea id="translated-title"><div class="label">Title</div><textarea></textarea></ytcp-form-textarea>
    <ytcp-form-textarea id="translated-description"><div class="label">Description</div><textarea></textarea></ytcp-form-textarea>
    <ytcp-button id="publish-button" role="button">Publish</ytcp-button></tp-yt-paper-dialog></ytgn-metadata-editor-dialog>`;
}

function openCaptionsMenu(lang) {
  $("#dialogs").innerHTML = `<ytgn-captions-method-menu class="popup" data-lang="${esc(lang)}">
    <ytcp-ve id="choose-upload-file" role="menuitem">Upload file</ytcp-ve>
    <ytcp-ve id="choose-auto-sync" role="menuitem">Auto-sync</ytcp-ve>
    <ytcp-ve id="choose-type-manually" role="menuitem">Type manually</ytcp-ve></ytgn-captions-method-menu>`;
}

function openCaptionsDialog(menu) {
  const lang = menu.dataset.lang;
  $("#dialogs").innerHTML = `<ytgn-captions-upload-dialog data-lang="${esc(lang)}"><tp-yt-paper-dialog class="dialog">
    <h2>Upload file</h2>
    <tp-yt-paper-radio-group>${radio("WITH_TIMING", "With timing", false)}${radio("WITHOUT_TIMING", "Without timing", false)}</tp-yt-paper-radio-group>
    <ytcp-button id="confirm-button" role="button">Continue</ytcp-button>
    <ytgn-captions-file-upload><input type="file" accept=".srt,.sbv,.sub,.vtt" hidden></ytgn-captions-file-upload>
    <div class="editor" hidden></div></tp-yt-paper-dialog></ytgn-captions-upload-dialog>`;
}

function captionsContinue(dialog) {
  if (!$('tp-yt-paper-radio-button[aria-checked="true"]', dialog)) return;
  $("ytgn-captions-file-upload input", dialog).click();  // Studio opens the file chooser here
}

async function captionsFile(dialog, file) {
  const text = await file.text();
  const editor = $(".editor", dialog);
  editor.innerHTML = `<pre>${esc(text.slice(0, 400))}</pre><ytcp-button id="publish-button" role="button">Publish</ytcp-button>`;
  editor.hidden = false;
  dialog.file = { name: file.name, text, timing: $('tp-yt-paper-radio-button[name="WITH_TIMING"]', dialog).getAttribute("aria-checked") === "true" };
}

async function publishTranslation(button) {
  const meta = button.closest("ytgn-metadata-editor-dialog");
  const caps = button.closest("ytgn-captions-upload-dialog");
  const v = translations.video;
  if (meta) {
    const lang = meta.dataset.lang;
    const title = $("#translated-title textarea", meta).value;
    if (!title.trim()) return;
    v.localizations[lang] = { title, description: $("#translated-description textarea", meta).value };
    await api(`/__mock/api/videos/${v.video_id}`, { localizations: { [lang]: v.localizations[lang] } });
    meta.remove();
  } else if (caps && caps.file) {
    const lang = caps.dataset.lang;
    v.captions[lang] = caps.file;
    await api(`/__mock/api/videos/${v.video_id}`, { captions: { [lang]: caps.file } });
    caps.remove();
  }
  renderRows();
}

// ---- analytics ------------------------------------------------------------------------------
function renderExplore() {
  const q = new URLSearchParams(location.search);
  document.title = "Channel analytics - YouTube Studio (mock)";
  $("#main").innerHTML = `<yta-explore-page><h1>Advanced mode: ${esc(q.get("dimension"))}</h1>
    <ytcp-icon-button id="export-button" role="button" aria-label="Export current view">⇩</ytcp-icon-button>
    <tp-yt-paper-listbox id="export-menu" class="popup" role="menu" hidden>
      <tp-yt-paper-item role="menuitem" data-format="sheets">Google Sheets</tp-yt-paper-item>
      <tp-yt-paper-item role="menuitem" data-format="csv">Comma-separated values (.csv)</tp-yt-paper-item></tp-yt-paper-listbox>
    <yta-explore-table><table><tr><th>${esc(q.get("dimension"))}</th><th>Views</th></tr><tr><td>Total</td><td>…</td></tr></table></yta-explore-table>
  </yta-explore-page>`;
}

async function renderEngagement(id) {
  $("#main").innerHTML = `<h1>Engagement</h1><div id="retention">Loading…</div>`;
  const data = await api("/youtubei/v1/yta_web/get_screen?alt=json", { video_id: id });
  $("#retention").textContent = `Audience retention: ${data.cards[0].audienceRetentionCard.retentionCurve.length} points`;
}

// ---- router ---------------------------------------------------------------------------------
(function route() {
  const p = location.pathname.replace(/\/$/, "");
  let m;
  if ((m = p.match(/^\/video\/([\w-]+)\/edit$/))) renderEdit(m[1]);
  else if ((m = p.match(/^\/video\/([\w-]+)\/translations$/))) renderTranslations(m[1]);
  else if ((m = p.match(/^\/video\/([\w-]+)\/analytics\/tab-engagement/))) renderEngagement(m[1]);
  else if (/^\/channel\/[\w-]+\/analytics\/.*\/explore$/.test(p)) renderExplore();
  else renderDashboard();
})();

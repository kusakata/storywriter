const DEFAULT_MODEL =
  "hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M";

const els = {
  pickFile: document.getElementById("pick-file"),
  fileName: document.getElementById("file-name"),
  scenes: document.getElementById("scenes"),
  scenesLabel: document.getElementById("scenes-label"),
  url: document.getElementById("url"),
  model: document.getElementById("model"),
  timeout: document.getElementById("timeout"),
  fresh: document.getElementById("fresh"),
  news: document.getElementById("news"),
  plotOnly: document.getElementById("plot-only"),
  quiet: document.getElementById("quiet"),
  noShift: document.getElementById("no-shift"),
  ending: document.getElementById("ending"),
  interactive: document.getElementById("interactive"),
  runWriter: document.getElementById("run-writer"),
  runAfterword: document.getElementById("run-afterword"),
  stop: document.getElementById("stop"),
  openOutput: document.getElementById("open-output"),
  status: document.getElementById("status"),
  log: document.getElementById("log"),
  tabs: document.getElementById("tabs"),
  viewLog: document.getElementById("view-log"),
  viewFile: document.getElementById("view-file"),
  fileView: document.getElementById("file-view"),
  askPanel: document.getElementById("ask-panel"),
  askKind: document.getElementById("ask-kind"),
  askBody: document.getElementById("ask-body"),
  askYes: document.getElementById("ask-yes"),
  askNo: document.getElementById("ask-no"),
  ollamaToggle: document.getElementById("ollama-toggle"),
  ollamaBody: document.getElementById("ollama-body"),
  lang: document.getElementById("lang"),
};

const state = {
  input: "",
  running: false,
  waitingAsk: false,
  activeTab: "log",
  files: {},
  statusKey: "statusPick",
  fileNameIsDefault: true,
};

function t(key) {
  return window.I18N.t(key);
}

function applyI18n() {
  document.documentElement.lang = window.I18N.lang;
  els.lang.value = window.I18N.lang;
  for (const node of document.querySelectorAll("[data-i18n]")) {
    const key = node.getAttribute("data-i18n");
    if (!key) {
      continue;
    }
    if (node === els.fileName && !state.fileNameIsDefault) {
      continue;
    }
    if (node === els.fileView && !els.fileView.classList.contains("empty")) {
      continue;
    }
    if (node === els.status) {
      continue;
    }
    if (node === els.scenesLabel) {
      continue;
    }
    node.textContent = t(key);
  }
  syncSceneLabel();
  setStatusKey(state.statusKey);
  renderFile();
}

function loadSettings() {
  try {
    const raw = localStorage.getItem("storywriter-gui");
    if (!raw) {
      return;
    }
    const data = JSON.parse(raw);
    if (data.input) {
      state.input = data.input;
      els.fileName.textContent = data.input;
      state.fileNameIsDefault = false;
    }
    if (data.scenes) {
      els.scenes.value = data.scenes;
    }
    if (data.url) {
      els.url.value = data.url;
    }
    if (data.model) {
      els.model.value = data.model;
    }
    if (data.timeout) {
      els.timeout.value = data.timeout;
    }
    els.fresh.checked = Boolean(data.fresh);
    els.news.checked = Boolean(data.news);
    els.plotOnly.checked = Boolean(data.plotOnly);
    els.quiet.checked = Boolean(data.quiet);
    els.noShift.checked = Boolean(data.noShift);
    els.ending.checked = Boolean(data.ending);
    els.interactive.checked =
      data.interactive === undefined ? true : Boolean(data.interactive);
    setOllamaOpen(Boolean(data.ollamaOpen));
  } catch (_err) {
    /* ignore broken local settings */
  }
}

function saveSettings() {
  localStorage.setItem(
    "storywriter-gui",
    JSON.stringify({
      input: state.input,
      scenes: els.scenes.value,
      url: els.url.value,
      model: els.model.value,
      timeout: els.timeout.value,
      fresh: els.fresh.checked,
      news: els.news.checked,
      plotOnly: els.plotOnly.checked,
      quiet: els.quiet.checked,
      noShift: els.noShift.checked,
      ending: els.ending.checked,
      interactive: els.interactive.checked,
      ollamaOpen: els.ollamaToggle.getAttribute("aria-expanded") === "true",
    }),
  );
}

function options() {
  return {
    input: state.input,
    scenes: Number(els.scenes.value),
    url: els.url.value.trim(),
    model: els.model.value.trim() || DEFAULT_MODEL,
    timeout: Number(els.timeout.value),
    fresh: els.fresh.checked,
    news: els.news.checked,
    plotOnly: els.plotOnly.checked,
    quiet: els.quiet.checked,
    noShift: els.noShift.checked,
    ending: els.ending.checked,
    interactive: els.interactive.checked,
  };
}

function setStatusKey(key, detail) {
  state.statusKey = key || "statusPick";
  const base = t(state.statusKey);
  els.status.textContent = detail ? `${base}: ${detail}` : base;
}

function setStatusText(message) {
  state.statusKey = "";
  els.status.textContent = message;
}

function setRunning(running) {
  state.running = running;
  els.runWriter.disabled = running;
  els.runAfterword.disabled = running;
  els.stop.disabled = !running;
  els.pickFile.disabled = running;
}

function hideAsk() {
  state.waitingAsk = false;
  els.askPanel.classList.add("hidden");
}

function showAsk(kind, body) {
  state.waitingAsk = true;
  els.askKind.textContent = kind;
  els.askBody.textContent = body;
  els.askPanel.classList.remove("hidden");
}

function appendLog(chunk) {
  els.log.textContent += chunk;
  if (els.log.textContent.length > 200000) {
    els.log.textContent = els.log.textContent.slice(-160000);
  }
  els.log.scrollTop = els.log.scrollHeight;
}

function renderFile() {
  if (state.activeTab === "log") {
    els.viewLog.classList.remove("hidden");
    els.viewFile.classList.add("hidden");
    return;
  }
  els.viewLog.classList.add("hidden");
  els.viewFile.classList.remove("hidden");
  const text = state.files[state.activeTab];
  if (text && text.trim()) {
    els.fileView.classList.remove("empty");
    els.fileView.textContent = text;
  } else {
    els.fileView.classList.add("empty");
    els.fileView.textContent = t("emptyFile");
  }
}

function setTab(name) {
  state.activeTab = name;
  for (const button of els.tabs.querySelectorAll(".tab")) {
    button.classList.toggle("active", button.dataset.tab === name);
  }
  renderFile();
}

async function refreshOutputs() {
  if (!state.input) {
    return;
  }
  const result = await window.storywriter.readOutputs(state.input);
  state.files = result.files || {};
  renderFile();
}

function syncSceneLabel() {
  els.scenesLabel.textContent = els.plotOnly.checked
    ? t("scenesPlotOnly")
    : t("scenes");
}

function setOllamaOpen(open) {
  els.ollamaToggle.setAttribute("aria-expanded", open ? "true" : "false");
  els.ollamaBody.classList.toggle("hidden", !open);
}

async function startJob(kind) {
  if (!state.input) {
    setStatusKey("statusPick");
    return;
  }
  saveSettings();
  hideAsk();
  if (kind === "writer" && els.fresh.checked) {
    const ok = window.confirm(t("confirmFresh"));
    if (!ok) {
      return;
    }
  }
  els.log.textContent = "";
  setTab("log");
  setRunning(true);
  setStatusKey("statusRunning");
  const result =
    kind === "writer"
      ? await window.storywriter.runWriter(options())
      : await window.storywriter.runAfterword(options());
  if (!result.ok) {
    setRunning(false);
    setStatusText(result.error || t("launchFailed"));
    appendLog(`${result.error || t("launchFailed")}\n`);
  }
}

els.pickFile.addEventListener("click", async () => {
  const selected = await window.storywriter.selectInput();
  if (!selected) {
    return;
  }
  state.input = selected;
  els.fileName.textContent = selected;
  els.fileName.title = selected;
  state.fileNameIsDefault = false;
  saveSettings();
  setStatusKey("loadedWorkDir");
  await refreshOutputs();
});

els.plotOnly.addEventListener("change", () => {
  syncSceneLabel();
  saveSettings();
});

els.ollamaToggle.addEventListener("click", () => {
  const open = els.ollamaToggle.getAttribute("aria-expanded") === "true";
  setOllamaOpen(!open);
  saveSettings();
});

els.lang.addEventListener("change", () => {
  window.I18N.setLang(els.lang.value);
  applyI18n();
});

for (const id of [
  "scenes",
  "url",
  "model",
  "timeout",
  "fresh",
  "news",
  "quiet",
  "no-shift",
  "ending",
  "interactive",
]) {
  document.getElementById(id).addEventListener("change", saveSettings);
}

els.runWriter.addEventListener("click", () => startJob("writer"));
els.runAfterword.addEventListener("click", () => startJob("afterword"));

els.stop.addEventListener("click", async () => {
  await window.storywriter.stop();
  hideAsk();
  setRunning(false);
  setStatusKey("statusStopped");
});

els.openOutput.addEventListener("click", async () => {
  const result = await window.storywriter.openOutput(state.input);
  if (!result.ok) {
    setStatusText(result.error || t("folderOpenFailed"));
  }
});

els.tabs.addEventListener("click", (event) => {
  const button = event.target.closest(".tab");
  if (!button) {
    return;
  }
  setTab(button.dataset.tab);
});

els.askYes.addEventListener("click", async () => {
  hideAsk();
  await window.storywriter.answer(true);
});

els.askNo.addEventListener("click", async () => {
  hideAsk();
  await window.storywriter.answer(false);
});

window.storywriter.onLog((chunk) => appendLog(chunk));
window.storywriter.onInteractive((payload) => {
  showAsk(payload.kind, payload.body);
  setStatusKey("statusAsk");
});
window.storywriter.onStatus((payload) => {
  const map = {
    running: "statusRunning",
    ask: "statusAsk",
    done: "statusDone",
    idle: "statusStopped",
    error: "statusError",
    accepted: "statusAccepted",
    rejected: "statusRejected",
  };
  const key = map[payload.state];
  if (key) {
    if (payload.state === "error" && payload.message) {
      setStatusText(`${t("statusError")}: ${payload.message}`);
    } else if (payload.state === "running" && payload.message) {
      setStatusText(payload.message);
    } else {
      setStatusKey(key);
    }
  } else if (payload.message) {
    setStatusText(payload.message);
  }
  if (payload.state === "running" || payload.state === "ask") {
    setRunning(true);
  }
  if (
    payload.state === "idle" ||
    payload.state === "done" ||
    payload.state === "error"
  ) {
    hideAsk();
    setRunning(false);
    refreshOutputs();
  }
});
window.storywriter.onOutputs((payload) => {
  state.files = payload.files || {};
  renderFile();
});

loadSettings();
applyI18n();
if (state.input) {
  refreshOutputs();
}

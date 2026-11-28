const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
} = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const ASK_MARKER = "この内容を採用しますか？ [y/n] ";
const OUTPUT_FILES = [
  "世界観.txt",
  "プロット.txt",
  "本編.txt",
  "あとがき.txt",
  "統計.txt",
  "時事.txt",
  "ベース.txt",
];

let mainWindow = null;
let child = null;
let pendingAsk = "";
let outputWatcher = null;
let outputPoll = null;

function projectRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "project");
  }
  return path.resolve(__dirname, "..");
}

function outputRoot() {
  if (process.env.STORYWRITER_OUTPUT) {
    return process.env.STORYWRITER_OUTPUT;
  }
  if (app.isPackaged) {
    return path.join(app.getPath("userData"), "output");
  }
  return path.join(projectRoot(), "output");
}

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 700,
    title: "Storywriter",
    icon: path.join(__dirname, "icon.svg"),
    backgroundColor: "#f3eee6",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
}

function pythonCommand() {
  if (process.env.STORYWRITER_PYTHON) {
    return process.env.STORYWRITER_PYTHON;
  }
  if (process.platform === "win32") {
    return "python";
  }
  return "python3";
}

function workDirFor(inputPath) {
  return path.join(outputRoot(), path.parse(inputPath).name);
}

function readOutputs(inputPath) {
  const dir = workDirFor(inputPath);
  const files = {};
  let exists = false;
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
    exists = true;
    for (const name of OUTPUT_FILES) {
      const filePath = path.join(dir, name);
      if (fs.existsSync(filePath)) {
        files[name] = fs.readFileSync(filePath, "utf8");
      }
    }
  }
  return { dir, exists, files };
}

function watchOutputs(inputPath) {
  stopWatch();
  const emit = () => send("outputs", readOutputs(inputPath));
  emit();
  outputPoll = setInterval(emit, 2000);
  const dir = workDirFor(inputPath);
  if (!fs.existsSync(dir)) {
    return;
  }
  try {
    outputWatcher = fs.watch(dir, { persistent: false }, emit);
  } catch (_err) {
    outputWatcher = null;
  }
}

function stopWatch() {
  if (outputPoll) {
    clearInterval(outputPoll);
    outputPoll = null;
  }
  if (outputWatcher) {
    outputWatcher.close();
    outputWatcher = null;
  }
}

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function parseAsk(before) {
  const text = before.replace(/\r/g, "").replace(/\s+$/, "");
  const match = text.match(/===== (.+?) =====\n([\s\S]*)\n===== \1 =====$/);
  if (!match) {
    return {
      kind: "Review",
      body: text.trim() || "(could not capture content)",
    };
  }
  return { kind: match[1], body: match[2].trim() || "(empty)" };
}

function feedAskBuffer(chunk) {
  pendingAsk += chunk;
  while (true) {
    const index = pendingAsk.indexOf(ASK_MARKER);
    if (index === -1) {
      if (pendingAsk.length > 4000) {
        pendingAsk = pendingAsk.slice(-200);
      }
      return;
    }
    const before = pendingAsk.slice(0, index);
    pendingAsk = pendingAsk.slice(index + ASK_MARKER.length);
    send("interactive", parseAsk(before));
    send("status", { state: "ask" });
  }
}

function stopChild(signal = "SIGTERM") {
  if (!child) {
    return false;
  }
  const proc = child;
  child = null;
  pendingAsk = "";
  try {
    proc.kill(signal);
  } catch (_err) {
    /* already gone */
  }
  return true;
}

function spawnScript(scriptName, extraArgs, inputPath) {
  if (child) {
    return {
      ok: false,
      error: "A job is already running. / すでに処理が実行中です。",
    };
  }
  if (!inputPath) {
    return {
      ok: false,
      error: "Select an input file. / 入力ファイルを選んでください。",
    };
  }
  const root = projectRoot();
  const scriptPath = path.join(root, scriptName);
  if (!fs.existsSync(scriptPath)) {
    return {
      ok: false,
      error: `${scriptName} not found. / ${scriptName} が見つかりません。`,
    };
  }
  pendingAsk = "";
  watchOutputs(inputPath);
  const args = ["-u", scriptPath, inputPath, ...extraArgs];
  const env = {
    ...process.env,
    PYTHONUNBUFFERED: "1",
    NO_COLOR: "1",
    STORYWRITER_OUTPUT: outputRoot(),
  };
  delete env.ELECTRON_RUN_AS_NODE;
  const proc = spawn(pythonCommand(), args, {
    cwd: root,
    env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  child = proc;
  send("status", {
    state: "running",
    message: `Running ${scriptName}`,
  });

  const onData = (buf) => {
    const text = stripAnsi(buf.toString("utf8"));
    if (text) {
      send("log", text);
      feedAskBuffer(text);
    }
  };
  proc.stdout.on("data", onData);
  proc.stderr.on("data", onData);
  proc.on("error", (err) => {
    if (child === proc) {
      child = null;
    }
    send("log", `\nFailed to start: ${err.message}\n`);
    send("status", { state: "error", message: err.message });
  });
  proc.on("close", (code, signalName) => {
    if (child === proc) {
      child = null;
    }
    pendingAsk = "";
    stopWatch();
    send("outputs", readOutputs(inputPath));
    if (signalName) {
      send("status", { state: "idle" });
      return;
    }
    if (code === 0) {
      send("status", { state: "done" });
    } else {
      send("status", {
        state: "error",
        message: `exit code ${code}`,
      });
    }
  });
  return { ok: true };
}

function writerArgs(options) {
  const args = [
    "-n",
    String(Math.max(1, Number(options.scenes) || 3)),
    "--url",
    options.url || "http://localhost:11434",
    "--model",
    options.model ||
      "hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M",
    "--timeout",
    String(Math.max(1, Number(options.timeout) || 1800)),
  ];
  if (options.fresh) {
    args.push("--fresh");
  }
  if (options.news) {
    args.push("--news");
  }
  if (options.plotOnly) {
    args.push("--plot-only");
  }
  if (options.quiet) {
    args.push("-q");
  }
  if (options.noShift) {
    args.push("--no-shift");
  }
  if (options.ending) {
    args.push("--ending");
  }
  if (options.interactive) {
    args.push("-i");
  }
  return args;
}

function afterwordArgs(options) {
  const args = [
    "--url",
    options.url || "http://localhost:11434",
    "--model",
    options.model ||
      "hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M",
    "--timeout",
    String(Math.max(1, Number(options.timeout) || 1800)),
  ];
  if (options.quiet) {
    args.push("-q");
  }
  return args;
}

app.setName("Storywriter");
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  stopChild("SIGTERM");
  stopWatch();
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  stopChild("SIGTERM");
  stopWatch();
});

ipcMain.handle("select-input", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Select novel text / 小説テキストを選択",
    defaultPath: app.isPackaged ? app.getPath("documents") : projectRoot(),
    properties: ["openFile"],
    filters: [
      { name: "Text / テキスト", extensions: ["txt", "md"] },
      { name: "All files / すべてのファイル", extensions: ["*"] },
    ],
  });
  if (result.canceled || !result.filePaths[0]) {
    return null;
  }
  return result.filePaths[0];
});

ipcMain.handle("run-writer", (_event, options) => {
  return spawnScript(
    "storywriter.py",
    writerArgs(options || {}),
    options && options.input,
  );
});

ipcMain.handle("run-afterword", (_event, options) => {
  return spawnScript(
    "afterword.py",
    afterwordArgs(options || {}),
    options && options.input,
  );
});

ipcMain.handle("stop", () => {
  const stopped = stopChild("SIGTERM");
  if (stopped) {
    send("log", "\nStopped.\n");
    send("status", { state: "idle" });
  }
  return { ok: stopped };
});

ipcMain.handle("answer", (_event, yes) => {
  if (!child || !child.stdin.writable) {
    return {
      ok: false,
      error: "Nothing waiting for confirmation. / 確認待ちの処理がありません。",
    };
  }
  child.stdin.write(yes ? "y\n" : "n\n");
  send("status", { state: yes ? "accepted" : "rejected" });
  return { ok: true };
});

ipcMain.handle("read-outputs", (_event, inputPath) => {
  if (!inputPath) {
    return { dir: "", exists: false, files: {} };
  }
  return readOutputs(inputPath);
});

ipcMain.handle("open-output", async (_event, inputPath) => {
  if (!inputPath) {
    return {
      ok: false,
      error: "Select an input file. / 入力ファイルを選んでください。",
    };
  }
  const dir = workDirFor(inputPath);
  if (!fs.existsSync(dir)) {
    return {
      ok: false,
      error: "Work folder does not exist yet. / 作業フォルダがまだありません。",
    };
  }
  const result = await shell.openPath(dir);
  if (result) {
    return { ok: false, error: result };
  }
  return { ok: true };
});

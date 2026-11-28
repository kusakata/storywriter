const STRINGS = {
  ja: {
    brandKana: "ものがたりの続きを書く",
    manuscript: "原稿",
    inputFile: "入力ファイル",
    pickFile: "選ぶ",
    noneSelected: "未選択",
    scenes: "シーン数",
    scenesPlotOnly: "プロットへ追加するシーン数",
    model: "モデル",
    timeout: "タイムアウト（秒）",
    writeOptions: "執筆オプション",
    fresh: "最初から生成する",
    news: "時事ネタを織り込む",
    plotOnly: "プロットのみ追加",
    quiet: "進捗表示を抑える",
    noShift: "場面転換の促しを外す",
    ending: "締めくくりとして書く",
    interactive: "採用を確認する",
    runWriter: "続きを執筆",
    runAfterword: "あとがきを作成",
    stop: "停止",
    openOutput: "作業フォルダを開く",
    tabLog: "ログ",
    tabWorldview: "世界観",
    tabPlot: "プロット",
    tabBody: "本編",
    tabAfterword: "あとがき",
    tabStats: "統計",
    tabNews: "時事",
    statusPick: "入力ファイルを選んでください",
    askQuestion: "この内容を採用しますか？",
    askYes: "採用する",
    askNo: "採用しない（再生成）",
    emptyFile: "まだファイルがありません",
    confirmFresh:
      "既存の世界観・プロット・本編を削除して最初から生成します。よろしいですか？",
    loadedWorkDir: "作業フォルダを読み込みました",
    launchFailed: "起動に失敗しました",
    folderOpenFailed: "フォルダを開けませんでした",
    langLabel: "Language",
    statusRunning: "実行中",
    statusAsk: "採用する内容を確認してください",
    statusDone: "完了しました",
    statusStopped: "処理を停止しました",
    statusAccepted: "採用して続行します",
    statusRejected: "不採用のため再生成します",
    statusError: "エラー",
  },
  en: {
    brandKana: "Continue your story",
    manuscript: "Manuscript",
    inputFile: "Input file",
    pickFile: "Browse",
    noneSelected: "None selected",
    scenes: "Scenes",
    scenesPlotOnly: "Scenes to add to the plot",
    model: "Model",
    timeout: "Timeout (seconds)",
    writeOptions: "Writing options",
    fresh: "Start from scratch",
    news: "Include current events",
    plotOnly: "Add plot only",
    quiet: "Quiet progress output",
    noShift: "Disable scene-shift prompts",
    ending: "Write as an ending",
    interactive: "Confirm before saving",
    runWriter: "Continue writing",
    runAfterword: "Create afterword",
    stop: "Stop",
    openOutput: "Open work folder",
    tabLog: "Log",
    tabWorldview: "Worldview",
    tabPlot: "Plot",
    tabBody: "Body",
    tabAfterword: "Afterword",
    tabStats: "Stats",
    tabNews: "News",
    statusPick: "Select an input file",
    askQuestion: "Accept this content?",
    askYes: "Accept",
    askNo: "Reject (regenerate)",
    emptyFile: "No file yet",
    confirmFresh:
      "Delete existing worldview, plot, and body, then start over?",
    loadedWorkDir: "Loaded the work folder",
    launchFailed: "Failed to start",
    folderOpenFailed: "Could not open the folder",
    langLabel: "Language",
    statusRunning: "Running",
    statusAsk: "Review the content to accept",
    statusDone: "Done",
    statusStopped: "Stopped",
    statusAccepted: "Accepted; continuing",
    statusRejected: "Rejected; regenerating",
    statusError: "Error",
  },
};

function detectLang() {
  const saved = localStorage.getItem("storywriter-lang");
  if (saved === "ja" || saved === "en") {
    return saved;
  }
  const nav = (navigator.language || "en").toLowerCase();
  return nav.startsWith("ja") ? "ja" : "en";
}

window.I18N = {
  lang: detectLang(),
  t(key) {
    const table = STRINGS[this.lang] || STRINGS.en;
    return table[key] || STRINGS.en[key] || key;
  },
  setLang(lang) {
    this.lang = lang === "ja" ? "ja" : "en";
    localStorage.setItem("storywriter-lang", this.lang);
  },
};

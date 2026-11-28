# storywriter

[Ollama](https://ollama.com/) を使って、既存の小説本文の続きを執筆します。コマンドラインのほか、Electron の画面からも実行できます。

入力テキストから世界観とプロットを抽出し、指定した数のシーンを本編として書き足します。`--plot-only` を付けると本編は書かず、プロットへこれから書くシーンだけを追加します。Python スクリプトは標準ライブラリのみで動作します（3.10 以降）。

For English documentation, see [README.md](README.md).

## 必要環境

- Python 3.10 以降
- [Ollama](https://ollama.com/) が起動していること
- 使用するモデルが Ollama に入っていること

デフォルトモデル:

```text
hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M
```

```bash
ollama pull hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M
ollama serve
```

## CLI の使い方

```bash
python storywriter.py 小説.txt
python storywriter.py 小説.txt -n 6
python storywriter.py 小説.txt --fresh
python storywriter.py 小説.txt --news
python storywriter.py 小説.txt --plot-only -n 6
python storywriter.py 小説.txt -q
python storywriter.py 小説.txt --no-shift
python storywriter.py 小説.txt --ending
python storywriter.py 小説.txt -i
```

同じ入力を再指定すると世界観・プロットを再利用して本編に追記します。やり直すときだけ `--fresh` を付けてください（`統計.txt` と `prompt/` は残ります）。

### あとがき

```bash
python afterword.py 小説.txt
```

世界観とプロットから `output/<basename>/あとがき.txt` を作ります。

### オプション

| オプション | 説明 | デフォルト |
|---|---|---|
| `input` | 入力テキスト（`.txt` / `.md`、必須） | — |
| `-n`, `--scenes` | 本編シーン数（`--plot-only` 時はプロット追加数） | `3` |
| `--url` | Ollama API URL | `http://localhost:11434` |
| `--model` | モデル名 | 上記参照 |
| `--timeout` | API タイムアウト（秒） | `1800` |
| `--fresh` | 世界観・プロット・本編を作り直す | オフ |
| `--news` | まいどなニュースを新しいプロットへ織り込む | オフ |
| `--plot-only` | プロットだけ追加する | オフ |
| `-q`, `--quiet` | 生成・進捗表示を抑える | オフ |
| `--no-shift` | 繰り返し禁止・場面転換の促しを外す | オフ |
| `--ending` | 締めくくりとして書く | オフ |
| `-i`, `--interactive` | これから書くプロットと本文の採用を確認する | オフ |

## デスクトップアプリ

```bash
cd app
npm install
npm start
```

UI は **日本語** と **English** に対応しています（サイドバーの言語切替）。対話モードでは、これから書くプロットと本編の保存前に採用／不採用を選べます。

### リリース

[GitHub Releases](https://github.com/kusakata/storywriter/releases) から OS 別パッケージを入手できます。

- Linux: `.AppImage` / `.tar.gz`
- Windows: portable `.exe` / `.zip`
- macOS: `.zip`（公開時）

ホストに Python 3.10+ と Ollama が必要です。パッケージ版は `PATH` 上の `python3` / `python` を使います（`STORYWRITER_PYTHON` で上書き可）。

### Linux の `.desktop`

`storywriter.desktop` をそのままコピーしないでください（個人PC向けの絶対パスは書きません）。アプリ本体の場所からインストールスクリプトを実行すると、そのマシン向けのパスで登録されます。

```bash
chmod +x app/launch.sh app/install-desktop.sh
./app/install-desktop.sh
# 削除: ./app/install-desktop.sh --uninstall
```

## 出力

`output/<入力ファイルの basename>/` に次が作られます。

| ファイル | 内容 |
|---|---|
| `ベース.txt` | 入力本文のコピー |
| `世界観.txt` | 世界観メモ（約 1000 字） |
| `プロット.txt` | 1 行 1 シーン（`[既出]` / `[済]` / `[未]`） |
| `本編.txt` | 生成した続き |
| `統計.txt` | 実行記録 |
| `prompt/` | プロンプトログ |
| `時事.txt` | `--news` 時のニュース見出し |
| `あとがき.txt` | `afterword.py` のあとがき |

`STORYWRITER_OUTPUT` で出力先を上書きできます（パッケージ版デスクトップアプリが使用）。

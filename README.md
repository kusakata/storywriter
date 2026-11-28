# storywriter

Continue an existing novel with [Ollama](https://ollama.com/). Use the Python CLI or the Electron desktop UI.

The tool extracts worldview and plot from your manuscript, then writes the next scenes. With `--plot-only` it only extends the plot. Python scripts use the standard library only (3.10+).

[日本語の説明は README.ja.md を参照してください。](README.ja.md)

## Requirements

- Python 3.10+
- A running [Ollama](https://ollama.com/) instance
- The model you want to use must be available in Ollama

Default model:

```text
hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M
```

```bash
ollama pull hf.co/bartowski/Ateron_Gemma-4-Novelist-Eclipse-31B-GGUF:Q4_K_M
ollama serve
```

## CLI usage

```bash
python storywriter.py novel.txt
python storywriter.py novel.txt -n 6
python storywriter.py novel.txt --fresh
python storywriter.py novel.txt --news
python storywriter.py novel.txt --plot-only -n 6
python storywriter.py novel.txt -q
python storywriter.py novel.txt --no-shift
python storywriter.py novel.txt --ending
python storywriter.py novel.txt -i
```

Re-running the same input reuses worldview/plot and appends to the body. Use `--fresh` to rebuild those files (`stats.txt` and `prompt/` are kept).

### Afterword

```bash
python afterword.py novel.txt
```

Writes `output/<basename>/あとがき.txt` from worldview and plot.

### Options

| Option | Description | Default |
|---|---|---|
| `input` | Input text (`.txt` / `.md`, required) | — |
| `-n`, `--scenes` | Body scenes to write (`--plot-only`: plot scenes) | `3` |
| `--url` | Ollama API URL | `http://localhost:11434` |
| `--model` | Ollama model name | see above |
| `--timeout` | API timeout (seconds) | `1800` |
| `--fresh` | Rebuild worldview/plot/body | off |
| `--news` | Fold Maidona News headlines into new plot | off |
| `--plot-only` | Add upcoming plot scenes only | off |
| `-q`, `--quiet` | Suppress generation/progress output | off |
| `--no-shift` | Remove anti-repetition / scene-shift prompts | off |
| `--ending` | Steer plot/body toward a satisfying ending | off |
| `-i`, `--interactive` | Confirm upcoming plot and body before saving | off |

## Desktop app

```bash
cd app
npm install
npm start
```

The UI supports **English** and **日本語** (language switcher in the sidebar). Interactive mode shows accept/reject buttons before saving upcoming plot scenes and body text.

### Releases

Download OS packages from [GitHub Releases](https://github.com/kusakata/storywriter/releases):

- Linux: `.AppImage` / `.tar.gz`
- Windows: portable `.exe` / `.zip`
- macOS: `.zip` (when published)

You still need Python 3.10+ and Ollama on the host. Packaged builds look for `python3` / `python` on `PATH` (override with `STORYWRITER_PYTHON`).

### Linux `.desktop`

Do not copy `storywriter.desktop` as-is (it has no machine-specific paths). Install from the app directory or an unpacked Linux release so paths resolve on that machine:

```bash
chmod +x app/launch.sh app/install-desktop.sh
./app/install-desktop.sh
# remove with: ./app/install-desktop.sh --uninstall
```

## Output

Files are written under `output/<input basename>/`:

| File | Contents |
|---|---|
| `ベース.txt` | Copy of the input |
| `世界観.txt` | Worldview memo (~1000 chars) |
| `プロット.txt` | One scene per line (`[既出]` / `[済]` / `[未]`) |
| `本編.txt` | Generated continuation |
| `統計.txt` | Run statistics |
| `prompt/` | Prompt logs |
| `時事.txt` | News digest when `--news` is on |
| `あとがき.txt` | Afterword from `afterword.py` |

`STORYWRITER_OUTPUT` can override the output directory (used by the packaged desktop app).

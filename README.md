# Faceless Studio

A Mac app for making animated shorts: script, voice, scenes, storyboard, render and posting kit. It runs only on your own computer, at `127.0.0.1:4977`.

| Folder | What it is |
|---|---|
| `studio/` | The app: server, pages, scene template, sound and cover tools |
| `studio/memory.md` | Channel memory that Claude reads before each request |
| `hotel-tv/` | The render engine (Remotion + Three.js) |
| `assets/` | The CC0 models, textures and sounds the app uses |

Each video gets its own folder next to these. Videos, recordings and renders are **not** in this repository: `.gitignore` ignores everything that isn't listed in it.

## Set up on another Mac (Apple silicon)
Needs [Homebrew](https://brew.sh) and [Claude Code](https://claude.com/claude-code) signed in with a Claude plan (`claude auth login`). Then, in this folder:

```bash
brew install node ffmpeg python@3.12
(cd hotel-tv && npm ci)
python3.12 -m venv ~/.faceless-shorts/venv && ~/.faceless-shorts/venv/bin/pip install faster-whisper numpy
python3.12 -m venv ~/tools/chatterbox-venv && ~/tools/chatterbox-venv/bin/pip install numpy scipy pyloudnorm pillow
bash studio/install.sh
```

Open **Faceless Studio** from `~/Applications`. The first voice check downloads a small speech model.

## Check it
```bash
node studio/test.mjs
```

## Credits
All CC0: models and textures from [Poly Haven](https://polyhaven.com), sounds from [Kenney](https://kenney.nl) and [OpenGameArt](https://opengameart.org).

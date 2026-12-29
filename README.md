# Faceless Studio

An app for making animated shorts on Mac and Windows: script, voice, scenes, storyboard, render and posting kit. It runs only on your own computer, at `127.0.0.1:4977`.

| Folder | What it is |
|---|---|
| `studio/` | The app: server, pages, scene template, voice and sound tools |
| `studio/memory.md` | Channel memory that Claude reads before each request |
| `hotel-tv/` | The render engine (Remotion + Three.js) |
| `assets/` | The CC0 models, textures and sounds the app uses |

Each video gets its own folder next to these. Videos, recordings and renders are **not** in this repository: `.gitignore` ignores everything that isn't listed in it.

Each computer needs a graphics card (the built-in one in most computers is enough; virtual machines usually have none) and [Claude Code](https://claude.com/claude-code) installed with its own installer (not npm) and signed in with your own Claude plan (`~/.local/bin/claude auth login --claudeai`) for the Claude buttons.

## Set up on Windows
For 64-bit Windows with an Intel or AMD processor. Setup, voice matching and video making are tested on a clean Windows computer, but not yet the 3D drawing, because that computer has no graphics card. In PowerShell:

```powershell
winget install Git.Git OpenJS.NodeJS.LTS Python.Python.3.12 Gyan.FFmpeg
```

Close PowerShell, open it again in the folder where you want the app, then:

```powershell
git clone https://github.com/nandaydas/faceless-studio.git
cd faceless-studio\hotel-tv; npm.cmd ci; cd ..
py -3.12 -m venv "$HOME\.faceless-shorts\venv"; & "$HOME\.faceless-shorts\venv\Scripts\pip" install faster-whisper numpy
py -3.12 -m venv "$HOME\tools\chatterbox-venv"; & "$HOME\tools\chatterbox-venv\Scripts\pip" install numpy scipy pyloudnorm
powershell -ExecutionPolicy Bypass -File studio\install.ps1
```

Open **Faceless Studio** from the Start menu.

## Set up on a Mac
Tested on Apple silicon. Needs [Homebrew](https://brew.sh). In Terminal:

```bash
brew install node ffmpeg python@3.12
git clone https://github.com/nandaydas/faceless-studio.git && cd faceless-studio
(cd hotel-tv && npm ci)
python3.12 -m venv ~/.faceless-shorts/venv && ~/.faceless-shorts/venv/bin/pip install faster-whisper numpy
python3.12 -m venv ~/tools/chatterbox-venv && ~/tools/chatterbox-venv/bin/pip install numpy scipy pyloudnorm
bash studio/install.sh
```

Open **Faceless Studio** from `~/Applications`.

The first voice check downloads a small speech model (about 500 MB). The first Hindi one downloads a bigger one (about 1.6 GB).

## Check it
```bash
node studio/test.mjs
```

`node studio/smoke.mjs voice.wav` makes a real short video. The **Check on Windows** action on GitHub does the setup and makes a video on a clean Windows computer, without the 3D scene.

## Credits
All CC0: models and textures from [Poly Haven](https://polyhaven.com), sounds from [Kenney](https://kenney.nl) and [OpenGameArt](https://opengameart.org).

## License
The code is [MIT](LICENSE). The app also installs [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md), which has its own license: free for individuals and small teams, paid for larger companies.

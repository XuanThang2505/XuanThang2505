"""
Put recorded Vietnamese lines into the app (public/audio/vi), so every child hears them.

Two kinds of input:
  python scripts/import_vi.py space-atlas-giong-viet.json   # file saved from the iPad (parent settings › 🎙 › 📤)
  python scripts/import_vi.py recordings/                    # folder of <file name>.wav/.m4a/.mp3 (see scripts/vi_lines.ts)

Every clip is converted to mono 64 kbit/s MP3 with the same loudness as the English clips, and listed
in public/audio/vi/manifest.json. Needs ffmpeg. Only use recordings you have the right to publish
(your own voice, or a voice actor with a written agreement).
"""
import base64, json, os, subprocess, sys, tempfile

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio", "vi")
os.makedirs(OUT, exist_ok=True)
manifest_path = os.path.join(OUT, "manifest.json")
manifest = json.load(open(manifest_path)).get("clips", {}) if os.path.exists(manifest_path) else {}


def convert(src: str, slug: str):
    mp3 = os.path.join(OUT, slug + ".mp3")
    # trim silence at both ends, even loudness, mono 64 kbit/s like the English clips
    flt = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", flt, "-ac", "1", "-ar", "24000", "-b:a", "64k", mp3], check=True)
    manifest[slug] = slug + ".mp3"
    print("ok", slug)


src = sys.argv[1]
if os.path.isdir(src):
    for name in sorted(os.listdir(src)):
        slug, ext = os.path.splitext(name)
        if ext.lower() in (".wav", ".m4a", ".mp3", ".aac", ".webm", ".mp4"):
            convert(os.path.join(src, name), slug)
else:
    data = json.load(open(src))
    assert data.get("kind") == "vi-voice", "not a Space Atlas voice file"
    with tempfile.TemporaryDirectory() as tmp:
        for c in data["clips"]:
            ext = ".webm" if "webm" in c["mime"] else ".m4a"
            p = os.path.join(tmp, c["slug"] + ext)
            open(p, "wb").write(base64.b64decode(c["data"]))
            convert(p, c["slug"])

json.dump({"voice": "recorded", "clips": dict(sorted(manifest.items()))}, open(manifest_path, "w"), indent=1, ensure_ascii=False)
print(len(manifest), "Vietnamese clips in", manifest_path)

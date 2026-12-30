"""Build missing assets in stages. A single worker owns each kind of output."""
import json
import os
import subprocess
import sys
from voice import scripts, output, pages
from seminar import curriculum, signature, root


def main(ids):
    sources = dict(scripts())
    expanded = curriculum()
    assert set(expanded) == {k for k,p in pages.items() if p['title']!='Trang bìa'}
    assert set(sources) == set(pages)
    if not ids:
        # A published video and matching script do not require a rendering cache.
        for key, script in sources.items():
            metadata = output / (key + ".json")
            if metadata.exists() and (output / (key + ".mp4")).exists():
                lesson = json.loads(metadata.read_text("utf8"))
                if key in expanded:
                    if lesson.get("version")==signature(expanded[key]):
                        continue
                elif [(c["text"], c["region"]) for c in lesson["cues"]] == script:
                    continue
            ids.append(key)
    assert set(ids) <= set(pages), "Unknown page"
    voice_python = os.environ.get("PIPER_PYTHON", "D:/Anaconda/envs/torch.cuda.12.6/python")
    for detailed in [False, True]:
        jobs = [k for k in ids if (k in expanded)==detailed]
        env = {**os.environ, 'LECTURE_CACHE':str(root) if detailed else '.ocr/lectures'}
        narration = ['tools/lectures/seminar.py','speak'] if detailed else ['tools/lectures/voice.py']
        commands = [
            [voice_python, "-X", "utf8", *narration],
            ["node", "tools/lectures/render.mjs"],
            [sys.executable, "-X", "utf8", "tools/lectures/encode.py"],
        ]
        for i in range(0, len(jobs), 8):
            for command in commands:
                subprocess.run(command + jobs[i:i+8], env=env, check=True, timeout=320)
    print("Updated", len(ids), "lessons.")


if __name__ == "__main__":
    main(sys.argv[1:])

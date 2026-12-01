# Brief: launch-film

- **What it makes:** a clean, editorial launch / feature / demo video for any repository, built from the product's REAL running UI (or a code/terminal stage when there is no UI), with burned-in typography, optional voiceover and an original score, exported per platform.
- **Who uses it:** the builder (Aaryan) and anyone who installs the skill, inside Claude Code (Opus) in the repo being launched.
- **Process the builder asked for (verbatim intent):**
  1. Before making anything, ask in-depth, specific questions: storytelling, reach, the main platform.
  2. Ask repo-specific questions: what to include, structure.
  3. Produce a script / understanding of how the video will look.
  4. Take changes; then make the video.
- **Quality bar:** the VISUALIZE launch film made in this session (dist/launch/visualize-launch-1080p.mp4 in the Visualize repo) and the three thread clips. Builder: "the latest video you made is amazing".
- **Builder taste (confirmed in-session):** no AI slop (no glows, sparkles, whooshes, gradient blobs, emoji, fake numbers); clean sharp type; editorial serif captions (Times New Roman, no italics) + Playfair Display SC wordmark; minimal technical drawing-sheet background that never distracts; light theme; real product footage built "from the ground up"; voiceover "as real as possible"; background music.
- **Where it lives (assumed):** user-level skill at ~/.claude/skills/launch-film so it works in every repo.
- **Assumed:** Kokoro (local, offline) is the default voice; ElevenLabs or the user's own recording only with explicit consent / files. Music is synthesized in code (no licences). macOS + Homebrew ffmpeg + Google Chrome are present.

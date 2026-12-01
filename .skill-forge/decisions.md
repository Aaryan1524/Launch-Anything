# Decision table

| Decision | Default | Ask? |
|---|---|---|
| Platform & format | ask; presets x / linkedin / youtube / vertical / square / web-hero | **Ask** (round 1) |
| Goal & call to action | ask (star, install, sign up, waitlist, hire) | **Ask** (round 1) |
| Story spine | recommend from the repo (Problem→One action→Build→Proof→Play→Line→Mark) | **Ask** to choose among 3 drafted options |
| Features to show / never show | infer candidates from README, examples, CLI help; user picks | **Ask** (round 3) |
| Length | from platform: X 30–60 s, LinkedIn 45–90 s, vertical 20–40 s, YouTube 60–150 s, web-hero 10–20 s | confirm |
| Capture source per shot | ladder: running UI → built HTML/demo → terminal (real output) → code card → still image | infer, show in script |
| Look | "editorial" preset (paper #f6f5f0, Times captions, Playfair SC wordmark, Plex Mono, ember accent, drawing-sheet grid) | confirm (round 4) |
| Emphasis | none (single caption font) in editorial; serif italic in "modern" | follows look |
| Theme | light, no mid-film theme switch | no |
| Voiceover | Kokoro af_heart 0.95, local; user's own recording or ElevenLabs only with files/consent | **Ask** (on/off, voice) |
| Music | original synthesized score, calm, D major, 92 bpm, ducked −6 dB under VO | confirm on/off |
| Captions | always burned in (feeds autoplay muted) | no |
| Loudness | −16 LUFS integrated, TP ≤ −1.5 dBFS | no |
| Resolution | render 2× device pixels, deliver 1× (1080-class) + 2× master | no |
| Claims | only what a file or command output proves | no (rule) |
| Output location | `<repo>/launch/<film-id>/` (sources, renders, stems) — never temp | no |

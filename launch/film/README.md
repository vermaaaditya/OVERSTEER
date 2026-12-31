# Oversteer / Bloodshot trailer sources

Two independent Blood films for a 1920×1080, 60 fps timeline. The LinkedIn cut runs 54 seconds (3,240 frames). The X cut runs 15 seconds (900 frames). Both place captions and a moving progress stripe over game captures. The Blood films still need compiler verification. The local Windows machine did not have a working Blood toolchain during authoring.

## Footage

Supply the following nine gameplay plates in one capture directory. Each must be at least 6.0 seconds of 16:9 landscape, progressive SDR Rec.709 H.264 MP4 with square pixels, no rotation metadata and a constant frame rate. Use 60 fps where captured. The long edit uses the first six seconds of each clip. The short edit starts at 1.5 seconds within each source except victory, which starts at 3.4 seconds. Keep the lower left clear for the mode card.

| Source | LinkedIn seconds | X seconds | Action |
| --- | --- | --- | --- |
| night.mp4 | 0–6 | 0–1.5 | Pinecrest Endless at night |
| sprint.mp4 | 6–12 | 1.5–3.2 | Frostpeak sprint against two AI cars |
| mud.mp4 | 12–18 | 3.2–4.6 | Blackwater lake crossing |
| coast.mp4 | 18–24 | 4.6–6 | Azure Coast cliff or tunnel |
| circuit.mp4 | 24–30 | 6–7.6 | Ember Ring with lap count visible |
| solo.mp4 | 30–36 | 7.6–9.3 | Solo time trial, optionally finishing on the daily challenge panel |
| duel.mp4 | 36–42 | 9.3–11 | Private duel lobby or genuine connected race, with room code hidden |
| radio.mp4 | 42–48 | 11–12.5 | Garage detailing and radio station picker |
| victory.mp4 | 48–54 | 12.5–15 | Finish-line camera through the result reveal |

## Windows setup and render

Use a separate checkout of [Bloodshot](https://github.com/anomalyco/bloodshot). Windows support is experimental. Follow the project's [platform prerequisites](https://github.com/anomalyco/bloodshot/blob/dev/docs/setup.md) for Git, LLVM 19+, Visual Studio C++ Build Tools and the Windows SDK. The commands assume PowerShell, FFmpeg on PATH, and an OversteerFilm checkout beside Oversteer. Run from the game root. Set $takes to your capture directory if it differs.

```powershell
$game = (Get-Location).Path
$takes = Join-Path $game 'test-output/reel'
Set-Location ../OversteerFilm
.\scripts\windows-setup.ps1
.\scripts\bloodshot.cmd verify copper_relay
if ($LASTEXITCODE -ne 0) { throw 'Check the Bloodshot installation' }
New-Item -Type Directory -Force assets/oversteer | Out-Null
Copy-Item "$game/launch/film/*.blood" src/examples/flagship/
foreach ($shot in 'night','sprint','mud','coast','circuit','solo','duel','radio','victory') {
    Copy-Item "$takes/$shot.mp4" assets/oversteer/ -ErrorAction Stop
}
foreach ($cut in 'oversteer_launch','oversteer_x') {
    $length = if ($cut -eq 'oversteer_launch') { 54 } else { 15 }
    $fade = $length - 1
    ffmpeg -hide_banner -y -i "$game/music/tunnel.mp3" -t $length -af "afade=t=out:st=${fade}:d=1" -ar 48000 -ac 2 -c:a pcm_s16le "assets/oversteer/$cut.wav"
    if ($LASTEXITCODE -ne 0) { throw 'Audio preparation failed' }
    .\scripts\bloodshot.cmd verify $cut
    if ($LASTEXITCODE -ne 0) { throw 'Resolve film verification before rendering' }
    .\scripts\bloodshot.cmd render $cut "target/$cut.mp4"
    if ($LASTEXITCODE -ne 0) { throw 'Render failed' }
}
```

Blood handles shot selection, timing, compositing, titles and soundtrack placement. The audio preparation command trims the game's original Midnight Drive track “Tunnel Vision”. Stage.video uses picture only. To include car sounds, substitute a final stereo 48 kHz WAV mix matching the edit before verification. Do not include personal playlists.

Watch each export muted and with audio. Check the cut times above, caption legibility on a phone, clean looping into the first frame, correct gameplay claims, no private room code and the final game URL. Keep captured sources and rendered files outside the game repository.

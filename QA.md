# KodeAI checks

## Browser tests

Ran the actual static site in headless Chromium with software WebGL, a local HTTP server, desktop layout and touch emulation. These tests cover specific cases and do not guarantee all model output.

| Test | Observed result |
| --- | --- |
| Launch | First Code request opened Qwen automatically from the 22 included model parts. |
| Workspace | Closed the right panel, reloaded, confirmed it stayed hidden and reopened it through a file card. |
| AI and delivery | Asked Chat for a Roblox Luau script. The app chose Code, generated a .server.lua attachment and allowed a direct download. Compiled and executed the source. It printed 1, 4, 9, 16 for squares of 1 through 4. |
| Streaming | The longest live message in the tested generation was 43 characters. The worker run observed 2,617 animation frames and no interval longer than 100 ms. Total generation time was about 44 seconds including cold loading under test conditions. Device speed and concurrent work affect these timings. |
| Incomplete responses | Downloaded an unfinished script during inference and interrupted generation. A later request could start. |
| Older response | Loaded an old chat containing 198,008 bytes of source. Recovered and downloaded the file while keeping the message collapsed. |
| Output handling | Checked raw Luau, blocks with and without a language label, an unfinished fence, two named scripts, prose wrapping, a wrongly labeled block and a simulated 100,000-update burst. |
| Roblox | A door example initially used an invalid event and wrote to the prompt. A different draft skipped the event. Both now trigger warnings. Repaired examples compiled and ran against stand-in Luau objects. They left the door unchanged until the test signal fired, then changed its transparency to 0.5. |
| Creation | The bundled model wrote Python to print the same four squares. The Python preview returned the expected values. A Lua statement in a Python file failed the syntax check. A separate HTML button changed on tap. |
| Artifacts | Generated a metal texture and jump sound, exported the project ZIP and reopened the browser project with all four test files. |
| Touch | Ten rapid taps retained scale 1. Controls suppressed simulated context menu and selection events. Text areas still allowed both. A tap on clay saved a brush stroke. |
| Geometry | Exported the initial stag beetle, edited both mandibles, exported again and compared accessor bounds. Each mandible grew by exactly 30% along its length axis. Other group lengths stayed unchanged. Generated a seven-board wooden crate and a separate flask through Mesh mode. |
| Settings | Highest combination displayed 140× effort. The five distinct model files each produced a reply during local model testing. |
| References | Exercised public data requests for all five modes with a command-line HTTP transport, including Creator Docs. Image, SFX and music queries each returned eight CC0 listings. Browser CORS or rate limits can still block third-party services. No external recordings are included. |

## Limits

No physical iPad, Safari or Roblox Studio was available. Validate imported scale, collisions, live events, networking, API access and game logic in Studio. No sustained performance claim is made for the optional larger models. A syntax pass cannot prove gameplay behavior. Output quality varies. A small model may require a correction or a more explicit follow-up.

After the first local inference, an offline reload restored the mesh and the browser generated and compiled another Luau script with the cached model. The glTF validator reported zero errors and zero warnings for the original and edited beetle, the wooden crate and the flask. The three unedited sample GLBs are included at the root alongside five screenshots.

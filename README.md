# KodeAI 2

A local Roblox project workspace for desktop and iPad. Describe what to build, review the generated files and check them before use. The app sets no paid plans, message quotas or API key requirements.

## Publish your copy

Extract the ZIP. Put all the files together at the root of your GitHub Pages publishing branch, including every numbered model part. Choose **Deploy from a branch** and **/(root)** in Pages. Open the published HTTPS URL. Opening index.html in a file manager cannot start the module workers.

For a quick local test on a computer with Python, run `python -m http.server 8080 --bind 127.0.0.1` inside the extracted directory and visit [localhost](http://127.0.0.1:8080/). There is no build step. When updating a previously published version, reload the hosted page once more after the new service worker takes control. Use the project menu to export a backup first.

The first AI request automatically reads the 491 MB Qwen model included with the site. The browser still transfers the data from the host. Give it time on the first run. When available, private browser storage keeps the model for later. Larger models load on demand from Hugging Face. Try the smallest model on iPad first. Browser memory, storage eviction and device speed can limit larger models. The site shell and cached weights can work offline after a successful first use. Disable Web when working offline or with private prompts. Third-party data and hosting services have their own limits.

## Working with KodeAI

- **Chat** handles conversations. Direct requests for Roblox systems or scripts can route to Code automatically.
- **Code** defaults to Roblox Studio and Luau. Name objects and services exactly. Attach scripts with the paperclip. A compact progress indicator replaces streaming source. Tap **Save** beside a result to download it, or select its name to edit. During longer code requests, an unfinished draft can be saved. Stop keeps the latest partial output if one reached the screen.
- **Mesh** plans parts with the selected model. The geometry tools build solid shapes, curved profiles, limbs, surfaces and plank assemblies. Drag to orbit. Use pinch or scroll for the 3D view. Choose **Sculpt** for inflate, push, pinch, flatten, smooth or grab. Use **New clay** for a dense blank surface. Adjust the target part, size and power, mirror strokes and undo changes. Try “make the horns 30% longer.” **Shape edits** also accepts numerical dimensions and a JSON array of solids. Export the displayed geometry as GLB or use the camera for a PNG.
- **Learn** searches public sources when Web is on. Open the references to verify claims. Without sources it reports that the lookup failed. Turning Web off allows unverified explanations.
- **Creation** makes files for websites, games and scripts. Ask for a self-contained HTML game or a Python file. Use **Artifacts** to edit, preview or package files. MicroPython supports a subset of Python. Its optional game loop is `frame(x, y, pressed, dt)` returning a list of drawing commands for a 480 by 300 canvas. Supported commands are `["rect", x, y, w, h, color]`, `["circle", x, y, r, 0, color]` and `["text", x, y, text, fontSize, color]`. Game files can include a separate generated sound effect. The ZIP includes a browser runner for Python files.

Press **X** or Escape to close the workspace. **Workspace** brings it back. The project menu saves instructions, exports backups, imports and resets. Browser autosave is local to this site and device. If storage is full, export your work before closing the page. Use **Tools** for procedural textures, sound effects, imports and Openverse media links. Search filters for CC0 metadata. Confirm licensing on the source page. The app does not automatically fetch or embed third-party recordings.

## What runs

| Display name | Qwen model | Data | Effort weight |
| --- | --- | --- | --- |
| Qwen | Qwen2.5-Coder 0.5B Instruct Q4_K_M | 491 MB included | 0.7 |
| Kode-1 | Qwen2.5-Coder 1.5B Instruct Q4_K_M | 1.12 GB | 1 |
| Kode-1 Eclipse | Qwen3 1.7B Q8_0 | 1.83 GB | 1.8 |
| Kode-1.1 | Qwen2.5-Coder 3B Instruct Q4_K_M | 2.10 GB | 3 |
| Kode-1.2 Eclipse | Qwen3 4B Instruct 2507 Q4_K_M | 2.50 GB | 5 |

KodeAI supplies the interface, tools, instructions and checks. Its five profiles use existing model weights. The labels and effort weights describe user preferences. They do not measure relative accuracy, intelligence or elapsed time.

Low, Medium, High, Extreme and Ultra use effort weights of 1, 2, 3.5, 5.5 and 8. Slow targets half speed and weighs 3.5, Normal weighs 1 and Fast targets double speed with a chosen effort weight of 0.75. The highest combination displays 140×. These settings change generation length, history, research depth, mesh detail, review and repair budgets. The context window still applies. Settings also lets you choose a personality, custom instructions and optional WebGPU.

## Checks and limits

The Luau compiler checks syntax locally. Rule-based checks flag some common Roblox mistakes against a bundled API index. **Run** executes trusted plain Luau with a timeout. Play-test services, scripts, replication, UI and imported meshes in Studio. HTML previews run in a sandbox with network restrictions. Preview only trusted code. Exported games run outside the preview sandbox.

Open-ended shape plans are experimental. The small model can miss parts or produce rough forms. Specialized surface and joinery routines improve some subjects. These and direct edits are procedural. Older backups can restore their original shapes. There is no trained text-to-3D model or general image generator. Mesh output is static geometry without a rig.

The local model can produce incorrect facts or code. Check the actual result. With Web enabled, public keywords from the prompt can go to the Roblox documentation host, Wikipedia and DuckDuckGo. Attached file contents stay local. Media searches send the entered terms to Openverse. Browser restrictions and service availability can prevent a lookup. Review the licenses and QA notes included here.

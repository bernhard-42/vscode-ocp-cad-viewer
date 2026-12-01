# Change Log

All notable changes to the "OCP CAD Viewer" extension will be documented in this file.

## 4.4.0

- **Viewer changes**

    - **Features**
        - Agents: an agent CLI that runs MCP servers over stdio, Claude Code for example, can work with the user through the viewer: read what the user selected, mark faces and edges, read and change the view, render images and measure. Install `ocp-viewer-core[mcp]` into the environment the scripts run in and register `<python> -m ocp_viewer_core.mcp` with the agent, e.g. `claude mcp add --scope user ocp-viewer -- /path/to/python -m ocp_viewer_core.mcp` ([ocp-viewer-core's README](https://github.com/bernhard-42/ocp-viewer-core#agents-the-mcp-server))

    - **Changes**
        - `ocp_vscode` depends on `ocp-viewer-core[cli]>=1.3.0,<1.4.0` (was `>=1.2.0,<1.3.0`): ocp-viewer-core 1.3.0 brings the MCP server
        - The viewer uses three-cad-viewer 5.2.2 (was 5.2.1) and ocp-viewer-core JavaScript 1.3.0 (was 1.2.0)
        - Fix: with the VS Code extension **Python Environments** managing the interpreter selection, the extension uses the interpreter VS Code has selected, to check the installed libraries and to start the backend. It used an earlier selection stored by the Python extension. With Python Environments disabled nothing changes
        - Fix: with Python Environments enabled, selecting another interpreter in VS Code is noticed: the viewer closes, and the next start checks the libraries of the new interpreter and starts the backend with it
        - The "OCP CAD Viewer Log" names the version of the Python extension, whether the Python Environments extension is enabled, and the value of `python.useEnvironmentsExtension`, so that a copy of the log shows which extension manages the interpreter selection
        - Fix: the viewer's command server, which `show`, `status` and the measurement backend talk to, listens on `127.0.0.1` only. It listened on every network interface, so other machines on the same network could reach it. A Python that reached the extension through the network, e.g. from a container to VS Code on the host, can no longer connect; with Remote-SSH, WSL and Dev Containers the extension runs beside the Python and nothing changes
        - Fix: the command server refuses connections from web pages (any request with an `Origin` header) with `403`. Python, its only client, sends none. Before, any web page in a browser could read the viewer's status, send models, replace the measurement backend or have the viewer's PNG written to any path

- **Inherited changes**
    - **from ocp-viewer-core 1.3.0** (was 1.2.0)
        - The MCP server for agents, `python -m ocp_viewer_core.mcp`, installed with the extra `mcp`
        - `edge_ids`, `face_ids` and `vertex_ids` in `ocp_viewer_core.selectors`: the viewer's indices of given build123d or CadQuery shapes, the inverse of `select_edges`, `select_faces` and `select_vertices`
        - `status()` reports `model_seq`, the number of models the viewer has shown
    - **from three-cad-viewer 5.2.2** (was 5.2.1)
        - The agent's captures aim at the model's centre, look from any direction, frame given faces, edges or objects, zoom, and can copy the user's view; the user's hover highlight stays. Nothing changes in the user's own view

## 4.3.0

- **Viewer changes**

    - **Features**
        - To measure a plugin's objects in VS Code, install the plugin in the Python interpreter the extension starts the backend with
        - `cursor_pivot` and `zoom_to_cursor` switch rotating around and zooming towards the cursor off separately, with `show`, `set_defaults`, `set_viewer_config` and the settings `OcpCadViewer.view.cursor_pivot` and `OcpCadViewer.view.zoom_to_cursor`
        - A changed viewer setting reaches an open viewer at once, e.g. a pan speed or `cursor_pivot`; reopening the viewer is no longer needed. Settings an open viewer cannot take (ticks, tessellation tolerances, default colors) apply with the next model

    - **Changes**
        - `ocp_vscode` depends on `ocp-viewer-core[cli]>=1.2.0,<1.3.0` (was `>=1.1.3,<1.2.0`): ocp-viewer-core 1.2.0 runs on ocp-tessellate 3.7, which brings the kernel plugins, and has the two cursor options

- **Inherited changes**
    - **from ocp-tessellate 3.7.0** (was 3.6.3)
        - Objects of CAD kernels other than OCCT are shown when the kernel's plugin is installed, alone or mixed with build123d, CadQuery and OCCT objects ([CAD kernel plugins](https://bernhard-42.github.io/ocp_viewer_docs/plugins/overview/)). The first plugin is [ocp-viewer-smlibpy](https://github.com/bernhard-42/ocp-viewer-smlibpy) for SMLib. Nothing changes for OCCT objects
        - An object nothing can draw is left out, passed directly or inside a list, tuple or dict, and its type is named once per show, e.g. `show: skipped smlibpy.shapes.Part (no kernel plugin installed?)`. `None` and other builtin values stay silent, like numbers and strings
        - Finding shared shapes no longer slows down with the square of their number
        - Fix: a face that cannot be meshed no longer shifts the ids of the faces and edges after it, so clicking a face or edge reports that one and the Properties tool measures that one
        - Fix: edges and vertices inside a located assembly are measured where they are drawn, not at the origin, and the view fits them where they are
        - Fix: a build123d builder (`BuildPart`, `BuildSketch`, `BuildLine`, `BuildSheet`) shown with `colors` is drawn in that color, not in its default color, and a part, sketch or sheet also takes the given `alphas`
    - **from ocp-viewer-core 1.2.0** (was 1.1.3)
        - The Distance and Properties tools measure objects of other kernels from that kernel's own geometry, through the kernel's plugin of the measurement backend. A distance between shapes of two kernels is one row saying so
        - `cursor_pivot` and `zoom_to_cursor` switch rotating around and zooming towards the cursor off separately; they are arguments of `show`, `show_object`, `show_objects`, `set_defaults` and `set_viewer_config`, and carry over from show to show
        - `set_viewer_config(shape_filter=...)` sets the topology filter, `"none"` (all), `"vertex"`, `"edge"`, `"face"` or `"solid"`, as the dropdown and the keys `a` / `v` / `e` / `f` / `s` do. Every new model resets it to `"none"`
        - A selection copied with the select tool holds the indices for one object and one kind as before, e.g. `6,16,7,17`. For several objects or kinds it holds one labelled line per object and kind, `# <object path> <kind>` followed by its indices, where it used to mix them into one list that selected the wrong shapes
        - `status()` reports the current selection (`selected`) and the last double-click pick (`lastPick`), each with a counter (`selection_seq`, `pick_seq`) that moves with every new one; a new model clears the last pick
        - A `show` with nothing it can draw prints `show: No CAD objects to show` and sends nothing, so the viewer keeps its model
        - Fix: the Properties tool and the Distance tool's center-to-center put the center of a cylinder or cone face on its axis at the face's middle, not at an end of the surface such as the top of a hole; the center of a planar face is its center of mass, not one of its corners
        - Fix: the Properties tool shows the vertex of a hyperbola, not its center
        - Fix: `progress=None` in `show`, `show_object`, `show_objects` and `show_all` shows no progress, as documented; it printed the default progress
        - Fix: `modes=Render.FACES` (one mode, not a list) applies to every object, as documented; it failed with "object of type 'Render' has no len()"
    - **from three-cad-viewer 5.2.1** (was 5.1.3)
        - A rotate drag that starts on the model turns the camera around the point under the cursor, one that starts on the background around the centre of the visible objects; a small black sphere marks the pivot while dragging. The wheel, trackpad pinch and middle-button drag zoom towards the cursor. Both are on by default; Reset and Recenter put the camera target back ([three-cad-viewer#48](https://github.com/bernhard-42/three-cad-viewer/pull/48), by @Xapphire13)
        - On a touchscreen, a one-finger drag rotates around the point under the finger; two fingers zoom and pan
        - The Info box lists the control type and how it rotates and zooms, and logs each change
        - A double-click picks what the hover highlights: it follows the topology filter (All / Vertex / Edge / Face / Solid), and the bounding box wraps the picked face or edge. A vertex gets a marker, and the info panel names the picked element and shows a vertex's coordinates. A second double-click on the same element removes the box. With the filter on All and the cursor on or near an edge, the edge is picked (vertices before edges, edges before faces); hide (`meta`) and isolate (`shift`) still act on the whole object
        - `lastPick` has the new fields `component`, the full path of what was picked, and `point`, the world coordinates of the double-clicked point, and it is sent on every double-click
        - **Breaking:** `lastPick.boundingBox` and `lastPick.boundingSphere` describe the picked face, edge or vertex, no longer its object; a vertex has a box of size zero. With the filter on Solid, for hide and isolate, for objects that are faces, edges or vertices themselves, and for clicks in the tree they are the object's box as before
        - With `cursor_pivot` on, `shift` + `meta` + double-click on the model no longer sets the camera target, since every rotation already turns around the point under the cursor; with `cursor_pivot` off it does, as before
        - Image faces and the back sides of faces and open shells can be clicked, highlighted and copied like any face ([vscode-ocp-cad-viewer#248](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/248))
        - The status line shows the clicked point with the platform's copy key (`Cmd+C` on macOS, `Ctrl+C` elsewhere)
        - Selected vertices are drawn larger (8 px instead of 4), also while hovered
        - The help names the platform's modifier keys (`Cmd` / `Option` on macOS, `Win` on Windows, `Super` on Linux) and shows keys in code style
        - Geometry types in the status line and the Properties panel read `B-spline surface` instead of `bspline` or `BSplineSurface`, and `Surface of revolution` instead of `surface of revolution`
        - three.js r187 (was r184), postprocessing 6.39.6
        - Trackball: holding `a`, `s` or `d` no longer changes a drag to rotate, zoom or pan; these keys also reacted to typing elsewhere on the page, and `a` and `s` changed the shape filter at the same time
        - Fix: the topology filter keys `a` / `v` / `e` / `f` / `s` and the select tool's Escape and Backspace act only when the viewer has focus: Cmd-V, or a `v` typed elsewhere such as in a notebook cell, no longer sets the filter to Vertex, and Backspace in a text field no longer removes a selected element
        - Fix: the measurement panel stays fully inside the viewer when it reopens at its previous position after a new model, a smaller viewer or a larger result
        - Fix: turning the select tool off or pressing Escape reports the empty selection
        - Fix: toolbar tooltips and the grid menu are no longer cut off at the toolbar's bottom edge in Safari and other WebKit browsers ([three-cad-viewer#47](https://github.com/bernhard-42/three-cad-viewer/pull/47), by @Xapphire13)
        - Fix: object names containing `<`, `"` or `\` are shown literally, and their tree rows keep working
        - Fix: the view no longer jumps at the first rotation after a `quaternion` that is not exactly unit length, nor again after every Reset
        - Fix: switching the Studio background from a solid color back to Environment draws the environment again
        - Fix: the help names the filter key for all object types correctly, `a`, and shows scrollbars only when it does not fit
        - Fix: a two-finger pinch no longer rotates the view with the holroyd trackball
        - Fix: a long press on the viewer no longer selects it in Safari on iPad and iPhone
        - Fix: Escape with the filter dropdown open closes only the dropdown; the next Escape clears the selection or stops the animation. It used to clear the selection as well, and without a tool it did not close the dropdown

## 4.2.0

- **Features**
    - New setting `OcpCadViewer.render.python_enumeration` (default `true`) and keyword `python_enumeration` of `show`, `show_object`, `show_objects` and `set_defaults` ([#242](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/242)): repeated object names are numbered from 0 like Python indices - `Solid(0)`, `Solid(1)`, `Solid(2)` instead of `Solid`, `Solid(2)`, `Solid(3)`. `false` restores the former names
    - Measured angles show their supplement as well, `60.000 (120.000)`: the distance tool's angle, and the properties tool's angle to XY of a face and of an edge's ends ([#236](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/236)). A cone's half angle stays one number
    - `ColorMap.golden_ratio(..., hue_offset=0.0)` shifts where the golden-ratio color sequence starts, as a fraction of the colormap from 0 to 1; 0 gives the colors as before ([#222](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/222))
    - `save_screenshot(..., timeout_s=2)` sets how long to wait for the file, in seconds
    - nanocct support (ocp-tessellate 3.6): `show()` handles shapes of build123d or CadQuery running on nanocct, and OCP and nanocct objects can be shown together. Where nanocct is installed it is the binding for everything that does not bring its own OCCT object, as in the other libraries of the ecosystem
    - **three-cad-viewer 5.1.3** (was 5.0.6)
        - Hovering a row of the tree highlights that object, or everything below a group: the faces of solids and faces, the edges of objects that have only edges, the vertices of objects that have only vertices ([#218](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/218))
        - Ctrl/Cmd-C over the model copies the point under the mouse to the clipboard as `x, y, z` (4 decimals), and the status line shows `copied: x, y, z`. It follows the topology filter (All / Vertex / Edge / Face / Solid) and needs no click into the viewer first; it is off in explode mode, with a z-scale other than 1, and while an animation has moved the parts (Play or the time slider; Stop turns it back on, Pause does not); the extension writes the point to the clipboard itself, so it arrives where the webview's own clipboard access is refused ([#243](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/243))
        - Clip caps are hatched: neighbouring solids alternate the direction and spacing of the lines, which stay fixed to the clip plane while the view moves
        - Clip caps are outlined in the edge color while the Clip tab is active, also where caps of touching solids meet and, seen from behind, along the cut contour on the faces. The outline is drawn once the camera has been still for 150 ms
    - A warning when the Python Environments extension activates terminals by command (`python-envs.terminal.autoActivationType`, its default), which can abort the viewer's backend and the Quickstart installs; it offers the setting and the troubleshooting page ([#241](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/241))

- **Changes**
    - `ocp_vscode` depends on `ocp-viewer-core[cli]>=1.1.2,<1.2.0` (was `>=1.0.11,<1.1.0`): ocp-viewer-core 1.1 runs on ocp-tessellate 3.6, and 1.1.2 brings ocp-tessellate 3.6.2 (`render_mates` works where nanocct is installed) and `pbr_to_vis_material(..., like=)`. The floor is 1.1.2 because pip's default upgrade strategy keeps an installed core that still satisfies the range
    - The native-tessellator toggles are gone: `enable_native_tessellator()`, `disable_native_tessellator()`, `is_native_tessellator_enabled()` and `init_native_tessellator()` are no longer exported, `NATIVE_TESSELLATOR` in the environment no longer means anything, and importing `ocp_vscode` no longer prints "Found and enabled native tessellator.". ocp-tessellate dropped its native tessellator and `ocp_addons`, and ocp-viewer-core the toggles with it
    - Breaking: repeated object names are numbered from 0 by default (`python_enumeration`, above), so a tree path such as `/Group/Solid(2)` now names the third `Solid`, not the second. Animation tracks, saved states and selections that address such paths need the new names, or `python_enumeration=False` - as the setting, through `set_defaults` or as a show keyword - which restores the former names
    - Breaking, for scripts that import from the libraries directly: `ocp_tessellate` no longer re-exports OCCT classes (`ocp_tessellate.ocp_utils.TopoDS_Shape`, `ocp_tessellate.tessellator.gp_Pnt`, ...), import them from OCP or nanocct; `ocp_viewer_core.measure.get_center` returns `(x, y, z)` instead of a vertex
    - The `native_tests` make target and `NATIVE_TESSELLATOR=0` in `make tests` are removed

- **Fixes**
    - The center distance between two build123d parts works; wires, shells, compsolids and compounds failed. The properties tool reports the length of a wire and the area of a shell
    - Reference points (centers of mass) of vertices, edges and compounds of faces, edges or vertices are right; they came out at the origin
    - An unknown matplotlib colormap name (`"mpl:nonexistent"`) is reported as unknown instead of as "not a linear segmented colormap"
    - An object whose `is_empty` is true is shown as the empty placeholder, like an empty list
    - A loaded animation no longer keeps the viewer redrawing the scene on every display frame until it is cleared - also while paused, stopped or never started - which cost constant CPU and GPU time in an idle viewer (three-cad-viewer 5.1.3, [three-cad-viewer #44](https://github.com/bernhard-42/three-cad-viewer/issues/44)). Resuming after a pause no longer jumps ahead by the time spent paused
    - Clearing or replacing a model no longer leaks the orientation marker's graphics resources (three-cad-viewer 5.0.7)

## 4.1.0

OCP CAD Viewer is now a host of [ocp-viewer-core](https://github.com/bernhard-42/ocp-viewer-core): the show pipeline, config semantics, camera policy, viewer page logic, colour catalogue, selectors, animation and the measurement backend are the core's, shared with OCP Viewer (standalone), Jupyter CadQuery and build123d Studio, so all four viewers behave the same. The extension and `ocp_vscode` keep only what is theirs - the VS Code transport, the settings, the managers. Documentation lives on the joint site: https://bernhard-42.github.io/ocp_viewer_docs/

- **Features**
    - **ocp-viewer-core adoption**
        - `ocp_vscode` depends on `ocp-viewer-core[cli]>=1.0.11,<1.1.0` and nothing else; `ocp_tessellate`, `websockets`, `questionary`, `pillow` and `threejs-materials` come with the core. `flask`, `flask_sock`, `click`, `pyperclip`, `pyaml`, `requests` and `pygltflib` are gone.
        - Every public name is unchanged: `show`, `show_object`, `show_all`, `show_clear`, `set_defaults`, `get_defaults`, `reset_defaults`, `set_viewer_config`, `status`, `workspace_config`, `save_screenshot`, `Animation`, the colormaps, the selectors and the enums are bound from the core and keep their signatures, hover and completion. The historic deep imports (`from ocp_vscode.animation import Animation`, `ocp_vscode.colors`, `ocp_vscode.ocp_selectors`, `ocp_vscode.utils`) keep working through compat modules. `from ocp_vscode import *` is declared via `__all__` rather than accidental.
        - The extension and `ocp_vscode` must agree on major.minor; a patch-level difference is accepted (the version check used to demand an exact match). The viewer page checks the core's JavaScript against the core's Python on every show and reports a major.minor mismatch to the console.
        - `ImageFace`, `enable_native_tessellator()`, `disable_native_tessellator()`, `is_native_tessellator_enabled()` and `init_native_tessellator()` come from `ocp_viewer_core.tessellator` and always exist; the toggles are in `__all__` for the first time.
        - The standalone viewer (`python -m ocp_vscode` without `--backend`) moved to its own package, [ocp_viewer](https://pypi.org/project/ocp_viewer/); running the module without arguments says so.
        - `set_viewer_config()` applies the eleven `studio_*` keys, which the webview used to drop; `modifier_keys` can be set at runtime.
        - The values of `reset_camera`, `collapse`, `theme`, `up`, `orbit_control` and the other enumerated keys are validated when `show()`, `set_defaults()` or `set_viewer_config()` is called - a typo raises instead of vanishing. Keywords that belong to another viewer (`viewer`, `anchor`, `pinning`, `cad_width`, `height`) are refused with a message instead of being dropped in silence.
        - `show()` accepts a `cadquery.Material` on an assembly instead of failing with `Unknown material`: a material carrying a visualisation material (`wrapped_vis`, or one made with `ocp_viewer_core.materials.pbr_to_vis_material`) is rendered, one without is reported and ignored (addresses [#240](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/240); cadquery itself does not populate `wrapped_vis` yet).
        - Materials keep working with cadquery-ocp 8 (OCCT 8 dropped `gp_Vec3f`; the emissive term is skipped there).
    - **Extension**
        - `OcpCadViewer.view.modifier_keys` holds one map per platform, `macOS` and `default` (Windows, Linux), so a synced `settings.json` serves every machine: on Windows and Linux the Win/Super key belongs to the desktop, so `meta` is `altKey` there and `alt` is `metaKey`. A flat map, the setting's previous shape, is still taken as it is.
        - `OcpCadViewer.view.grid_font_size` is declared (default 12); the extension always read it but never offered it, so nobody could set it.
        - The Library Manager lists `ocp_viewer_core`, so the core can be upgraded from the sidebar; `ocp_tessellate` and `ocp_viewer_core` are not listed in the Viewer Manager.
        - The paste-import snippets work without a running viewer and paste only the configured snippet (no `set_port` line); `ocp_vscode`'s snippet is `from ocp_vscode import *`, `cadquery_ocp`'s is `import OCP`.
        - `README.md` is reduced to install and first steps and `docs/` is gone; everything is on the joint documentation site.
    - **three-cad-viewer 5.0.6** (was 5.0.1)
        - Measure and select tools are available in Clip mode.

- **Fixes**
    - Removed deprecated keyword `OcpCadViewer.view.dark`; it had been converted to `OcpCadViewer.view.theme`. A settings file still carrying `dark` gets the theme default (`browser`).
    - Removed deprecated keywords `control` and `mate_scale` (use `orbit_control` and `helper_scale`)
    - Removed legacy option `up="L"`.
    - Standalone edges and vertices (shapes without faces) are hidden in Studio mode and come back in CAD mode; they used to stay hidden (three-cad-viewer 5.0.5, [#237](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/237)).
    - No startup popup "Cannot read properties of undefined (reading 'toString')" when the interpreter's `pip list` fails; the failure is logged to the output channel ([#233](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/233)).
    - The precedence of settings is fixed: VS Code settings < viewer state (toolbar) < `set_defaults()` < the call's keywords, with the built-in defaults only underneath. A stored setting that shares a key with the built-in table could never take effect before.
    - `reset_defaults(port=...)` resets the viewer it names; `show(orbit_control=..., up=...)` apply to that call only.
    - `Animation.add_track` validates action, times and values, and `Animation` built from the raw core class instead of `ocp_vscode` says which import to use.
    - A partial keymap (e.g. `modifier_keys`) no longer wipes the action shortcuts (three-cad-viewer 5.0.4).
    - Grid labels follow a resize of the CAD view (three-cad-viewer 5.0.3); leaving glass mode keeps the canvas inside the panel (5.0.6).
    - Installed packages whose names carry two dashes (`ocp-viewer-core`) are recognised as installed by the Library Manager; only the first dash was mapped before.
    - `uv pip list` runs without `-v`; the flag added nothing to the JSON and printed uv's DEBUG lines into the developer console on every start.
    - The `.vsix` no longer packages a stale core tarball, the `proper-lockfile` source tarball, `.clean_ttf/` and `.ruff_cache/`.
    - 4.0.1's `ocp-tessellate<3.5.0` ceiling made `ocp_vscode` uninstallable beside anything requiring ocp-tessellate 3.5.0; the requirement is the core's now (`>=3.5.0,<3.6.0`), and `ocp_vscode` declares none of its own.

## 4.0.1

- **Fixes**
    - Fix trackball view-flip after prolonged rotation (holroyd mode).

## 4.0.0

Major release — the picking/selection architecture has been rewritten in [three-cad-viewer](https://github.com/bernhard-42/three-cad-viewer), leading to chages for OCP CAD Viewer:

- **New picking system**
    - Replace the CPU `THREE.Raycaster` and the duplicated "exploded" scene graph with GPU **id-based picking** over a single compact scene graph, highlighting is GPU shader-driven.
    - Hover, selection, measurement and double-click resolve the component under the cursor from an offscreen id buffer, selection behavior is unchanged, with much better scaling to large models.
    - The topology filter (All / Vertex / Edge / Face / Solid) is always available for CAD models, enabling whole-solid hover highlighting without a tool.
    - Renamed the "None" option in object filters to "All".

- **New mesh based Measurement**
    - Add a built-in TypeScript mesh-based measurement backend so the measure tools (distance / properties) work without the external Python (`ocp_vscode`) backend
    - Computes real values (area, length, volume, bounding box, min/center distance, angle) from the tessellated mesh; `shape_type`/`geom_type` are exact (taken from the tessellation `face_types`/`edge_types`).
    - The distance measurement's mesh minimum-distance search uses a BVH (AABB-tree branch-and-bound) — exact and sub-quadratic, so measuring between large or finely-tessellated faces (spheres, helices/springs) do not freeze the viewer for many seconds (resolved in milliseconds).

- **New status bar**
    - Always-on hover preselection for CAD models: hovering a component (no active tool required) highlights it and shows a status line with its fixed attributes — geom type, mesh-estimated length/area/volume, and for circular edges (holes, fillets) the center and radius (`r ≈ …, c ≈ …`); edge start/end are the exact BRep vertices. Not enabled for GDS (dense, stacked layout data).

- **Other Features**
    - Hide-undo: cmd/meta-double-click on an object hides it, and now cmd/meta-double-click on empty space brings back the most recently hidden object (one per click, in reverse order). This restores hidden objects without the tree — handy in Studio mode, where the tree isn't shown.

- **Performance**
    - Initial load time on large models roughly halved (zebra-stripe initialization is deferred to first use, and the default clip-plane setup is batched into a single update instead of re-rendering once per setter).
    - Clipping section caps now scale to large assemblies. The per-solid stencil and cap meshes are culled each frame to the on-screen, large-enough solids (sub-pixel solids are skipped and the total is bounded by a budget, largest-first), and are drawn only while the Clip tab is active.

- **part_local, sketch_local, and line_Local support for build123d**
    - build123d now also supports `part_local` and `line_local`. The viewer can show the local versions llike it did in the past with `sketch_local`. As a consequence `show_sketch_local` (now deprecated) is renamed to `show_locals`

- **Fixes**
    - **Breaking:** Shortcuts (keymap) weren't unique and consistent. Changed so that default action shortcuts:
        - the lowercase keys drive the always-on topology filter (`a` = All, `v`/`e`/`f`, `s` = Solid)
        - Copy-IDs (select tool) `S` → `I`,
        - Studio `s` → `S`,
        - Axes `a` → `A`
        - Axes-at-origin `A` → `0`.
        - Button and tab tooltips reflect the configured keymap.
    - Rendering a new model now disables any active tool as the first step of `render()`; the incremental `addPart`/`updatePart`/`removePart` API keeps the tool.
    - Clipping section caps no longer leave stray "ghost" caps floating in empty space for non-watertight solids or for planes parked open — a cap is drawn only for a plane that actually cuts the solid.
    - Clip-plane sliders now use a finer, model-size-scaled step (e.g. 0.1 instead of 1 on a ~200-unit model), for more precise sectioning.
    - Studio: hiding a component with ⌘/double-click no longer leaves "ghost" edges behind after switching back to CAD.
    - The Clip and Studio tabs hide the measure and select tools (explode and z-scale remain available).
    - Clip settings are resolved purely from the options passed to `render()` — each provided field wins and missing fields fall back to defaults.
    - Fix color handling for builder objects to properly support `bp.part.color`, `bs.sketch.color`, and `bl.line.color`

## v3.4.0

**Features**

- Detect in `show` and in the extension when backend is not running and show a Pythen warning and a VS Code error message
- Keep the last active tab active, so iterating over a feature in clipping or studio is easier
- Reuse the viewer component across show commands (clear instead of restart), allowing to keep active tab smoothly
- Properties tool now also shows diameter of circle and ellipse [three-cad-viewer #39](https://github.com/bernhard-42/three-cad-viewer/issues/39)
- The `analysis_tool` parameter allows to activate a specific analysis tool (`AnalysisTool.PROPERTIES`, `AnalysisTool.DISTANCE`, `AnalysisTool.SELECT`). It is consistently available with all `show` commands and `set_viewer_config`. [#219](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/219)
- The `tab` parameter allows to activate a specific UI tab (`UiTab.TREE`, `UiTab.CLIP`, `UiTab.ZEBRA`, `UiTab.Material`, `UiTab.STUDIO`). It is consistently available with all `show` commands and `set_viewer_config`.
- `ShapeList`s are now expanded like normal lists to not hide the internal structure [#220](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/220)
- Adapt material support to latest changes in build123d
- Rework and significant enhancement of the docs

**Fixes**

- Clean up backend shutdown on closing VS Code window or on quitting VS Code (cmd-Q/ctrl-Q) [three-cad-viewer #40](https://github.com/bernhard-42/three-cad-viewer/issues/40)
- Edge, vertices and faces show color indicator in the navigation tree again [three-cad-viewer #41](https://github.com/bernhard-42/three-cad-viewer/issues/41)
- Error message explains to drop --backend as a parameter when added accidentially to the standalone startup command [#221](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/221)
- Lists and dicts of assemblies do not omit the label of the assembly when it has only one child [#224](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/224)
- The parameter `modes` of `show*` is now properly threaded through ocp-tessellate so that skipping non-CAD objects is properly handled [#226](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/226)
- Fixed race condition that could lead to a wrong dialog about missing ocp_vscode package in the current Python environment
- Document `ImageFace` handling [#223](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/223)

## v3.3.4

- Fix material wrapping in examples: use `Material.create("custom", pbr=...)` instead of assigning `PbrProperties` directly
- Update to three-cad-viewer 4.3.7 (fix a texture repeat bug for triplanare texture mapping)

## v3.3.3

**Features**

- Refactor material extraction to support multiple material types: `threejs-materials` `PbrProperties`, `pymat` `Material`, and `build123d` `Material`
- Add `create_shader_ball` utility for material previews
- Add `materialx` optional dependency group (`materialx>=1.39.4`, `openexr>=3.3`)
- Add `pygltflib` dependency for GLTF2 material loading

**Bug Fixes**

- Fix PBR examples and documentation
- Exclude unnecessary files from vsix package (~2.7MB size reduction)

**Dependencies**

- Update three-cad-viewer to 4.3.6
- Update ocp-tessellate to >=3.2.2
- Update threejs-materials to >=1.0.1

## v3.3.2

- Skipped

## v3.3.1

- PBR information now is searched at material.pbr
- Update to three-cad-viewer 4.3.0 ([changes](https://github.com/bernhard-42/three-cad-viewer/blob/master/Changes.md#v430))

## v3.3.0

**Features**

- Material assignment simplified:
    - Material objects from [threejs-materials](https://github.com/bernhard-42/threejs-materials) can now be assigned directly to `.material` on CAD objects or passed in the `materials` list — material definitions are auto-extracted
    - `material_definitions` parameter removed from `show()`, `show_object()`, and `show_objects()`
    - New approach `body.material = metal; show(body)`
- Browser auto-reconnect to server: the viewer automatically reconnects when the server restarts, with a disconnection warning displayed at the bottom. Uses negative `max_reconnect_attempts` values for infinite retries, with limited retries by default (PR #215)

**Bug Fixes**

- Fix `helper_scale` not working with `set_defaults`
- Rename `selectors.py` to `ocp_selectors.py` to avoid conflict with Python's `subprocess` module
- Logo accidentially set zoom_speed to 0.25. Changed back tpo 1.0

## v3.2.0

**Features**

- New PBR (physically based rendering) **Studio mode** using MaterialX materials from 3 public sources
    - Per-object PBR materials: Assign materials to shapes via a `material` string tag on CAD objects and a `materials` dictionary
        - Supports two formats: `"builtin:preset-name"` strings (31 built-in presets) and `MaterialXMaterial` objects (via the [threejs-materials](https://github.com/bernhard-42/threejs-materials))
        - Material presets: 31 built-in presets (polished/matte metals, plastics, glass, rubber, painted, natural) — usable as `"builtin:preset-name"` in the materials dictionary
        - Material Editor: Interactive PBR parameter tweaker for selected objects in Studio mode
    - Environment maps: Image-based lighting (IBL) via Poly Haven HDR presets (CC0 license)
        - 11 curated presets (studio, workshop, outdoor, architectural), loaded on demand from Poly Haven CDN (2K default resolution, 4k optional)
        - Procedural `RoomEnvironment` bundled as zero-network fallback
        - Custom HDR URL support via API
        - Environment rotation slider with synchronized shadow light positioning
    - Texture mapping: Triplanar shader injection for UV-less CAD geometry (default), with parametric fallback toggle
    - Background modes: gradient grey, gradient dark grey (default), white, environment, or transparent
    - Shadows: Two-pass blurred shadow system with depth masking with automatic shadow light placement from HDR environment analysis (light detection) and intensity and softness sliders
    - Ambient Occlusion: N8AO screen-space AO with depth-aware upsampling and user-controlled intensity
    - Tone mapping: PBR Neutral (default), ACES Filmic, or none — with exposure control
    - Anti-aliasing: SMAA via postprocessing library EffectComposer

- UI Improvements
    - Reordered tabs: Tree | Clip | Zebra | Material | Studio
    - Added reset buttons for Clip and Zebra tabs
    - Collapsible Tools and Info panels in glass mode with arrow toggle indicators (tools panel toggle also hides/shows orientation marker and animation/explode slider)

## v3.1.2

- Convert Montserrat to svg path for the side bar logo
- Increase logo png to 512x512
- Make default zoom faster again (regression from 4.1.1)
- Fix boundary color of colorful zebra for odd stripe count

## v3.1.1

**Fixes**

- Fix the zoom state residual issue beacuse of TrackballControls using dynamic damping (three-cad-viewer)

## v3.1.0

**Features**

- Viewer UI:
    - Based on a completely refactored [tcv-cad-viewer v4.1.0](https://github.com/bernhard-42/three-cad-viewer) and adapted to changes in API of tcv-cad-viewer v4.0.1
    - New Zebra tool with normal and reflective stripes
    - Measure tool
        - Unified angle computation at closest points via `BRepExtrema`, supporting all edge/face combinations (circles, splines, cylinders, spheres, …) ([#211](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/211))
        - Backend returns direction/normal vectors and context-aware labels (`line`, `face normal`, `tangent at P1`, `surface normal at P2`)
        - Measurement arrows adapt to point proximity: cones flip outward when points are close, and are hidden when coincident — preventing visual overlap
        - Backend returns grouped response format for distance and properties: metadata at top level, grouped data in `result` array. Measurement panels now render grouped backend responses with horizontal separators between groups (backend is info master)
    - Added keyboard shortcuts for toolbar buttons, camera presets, tab navigation, and animation control. Default bindings (only _key_ and _shift-key_ are supported. Modifier keys can only be mapped to mouse events):
        - Toggle: `a` axes, `A` axes0, `g` all grids, `G` xy-grid only, `p` perspective, `t` transparent, `b` blackedges, `x` explode, `L` zscale, `D` distance, `P` properties, `S` select
        - Views: (keypad cross): top: `8`, left: `4`, iso: `5`, right: `6`, bottom: `2`, front: `1`, rear: `3`
        - Reset: `r` resize, `R` reset
        - Tabs: `T` tree, `C` clip, `M` material, `Z` zebra
        - Other: `h` help, `Space` play/pause, `Escape` stop/close-help
    - Adapted to the new consistent notification system of three-cad-viewer v4
    - Refreshed logo to use font Montserrat instead of Futura
- Animation
    - Exposed `animation.set_relative_time` in 1/1000 steps to contol animation from within Python
    - New feature to save animation as animated gif with fps and loop settings
    - Animation now takes paths from actually shown object tree
    - Animation allows to show additional objects beside the animated assembly (but the paths change!)
- Extension status bar
    - The status bar entry for OCP CAD Viewer has been moved to the right where the Python status items live
    - The status bar entry now shows the currently used port (`OCP: 3939·DEBUG` / `OCP: 3939`), is only visible when the viewer is running
- Terminal
    - A new Workspace config `OcpCadViewer.advanced.shellCommandPrefix` allows to exclude commands from shell history for bash, zsh, ... ([#204](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/204))
    - The extension respects VS Code's automationProfile and defaultProfile terminal settings when creating terminals
      Order: `automationProfile` (if set), then `defaultProfile` → resolved via profiles (if set) then OS login shell ([#198](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/198))
- Python
    - The new default for the `reset_camera` parameter is `Camera.KEEP`. **Note that this can be changed in the VS Code settings for "OCP CAD Viewer"**
    - Added per-object render mode via `modes` parameter (`Render.ALL`, `Render.EDGES`, `Render.FACES`, `Render.NONE`). Deprecate `render_edges` in favor of `modes` ([#114](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/114))
    - Change the order how defaults (via set_defaults) and UI status (actual UI settings) are applied: the defaults set by `set_defaults` now take precedence over the viewer's current UI status
    - The library installation and quickstart commands have a new placeholder `{pip-install}` which will automatically be replaced by `uv pip` when a uv env is selected, else `pip`
    - Upgrade to websockets 16.0 for Python 3.14 and proxy autodetection support ([#210](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/210))
    - Quickstart commands now per fdefault install build123d via pip install git+https://github.com/gumyr/build123d (with ot without uv)
    - No support for Python 3.9 any more

**Fixes**

- Tessellator does not strip parent compound any more (when it only has a single child) ([#207](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/207))
- Removed 'text' wrapper from standalone status command result ([205](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/205))
- Setting timeit does not turn debug mode on any more ([#206](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/206))
- Fixed animation for Quaternion based tracks ([#208](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/208))
- Automatically detect uv environments and use uv pip install/list ([#214](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/214))
- Ensure that ~/.ocpvscode has services attribute ([#214](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/214))
- Fix race condition between extension activate and webview revive
- Ensure all output messages have a proper class/file.function prefix
- Ensure workspace folder is found even when no python file is open to save quickstart demo file
- Changed trackball panning speed to be more responsive
- Normalized control speed settings (pan, rotate, zoom) for consistent behavior across orbit and trackball modes.

## v3.0.1

**Fixes**

- Bring back explode tool and selection tool
- Ensure jupyter console can be launched when the path contains spaces
- Give the 'show' and 'get_defaults' parameter 'port' precedence over asking for a port
- The standalone server wirtes its port to ~/.ocpvscode for show to pick it up
- Reduced standalone output without --debug to a bare minimum
- Streamlined standalone debugging output
- VS Code only supports esm modules now, so replace proper-lockfile with own esm version of it

## v3.0.0

**Features**

- Viewer UI
    - The grids are now dynamic: Fonts rescale when zooming to keep them the same size and grid refines when zoom factor doubles (and vice versa)
    - Automatic theme switch (dark/bright) when theme of OS or browser is changed => NOTE: Unselect Ocp Cad Viewer > View:Dark in the VS Code settings!
    - The `tick` hint parameter now only refers to the positive axis and defaults to `5` (so overall it is still `10`), see [migration](./README.md#migration-from-v290-to-v30x)
    - Help dialog can be closed by clicking outside on the canvas
- `show` command
    - `reset_camera` now supports `Camera.ISO`, `Camera.TOP`, `Camera.BOTTOM`, `Camera.LEFT`, `Camera.RIGHT`, `Camera.FRONT`, and `Camera.BACK` as new orientation defaults for the viewer ([#189](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/189))
    - Joints are now shown with suffix `.joints` on the same level as the object they are attached to, in order to not change the overall assembly hierarchy needed for animation, ([#138](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/138))
    - Animation of joints now needs to provide `animate_joints` parameter (in synch with `render_joints`), see [migration](./README.md#migration-from-v290-to-v30x)
    - Trim infinite axes and planes to 10 x `helper_scale` ([#192](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/192))
    - `helper_scale < 1.0` is treated as a relative scale: the absolute `helper_scale` will be calculated as the relative value times max bounding box size, i.e. `helper_scale`s is a percentage of the max bounding box. For inifinite objects, helper_scale will be set to 1.0
    - Allow `tree_width` to be changed by each `show` command
    - List with unviewable objects only are not shown as empty objects any more but ignored
- Standalone
    - HTTP root redirect of http://localhost:8080 in standalone mode to show the viewer (no need of using http://localhost:8080/viewer any more)
- Library manager
    - The library manager will now install `ocp_vscode~={ocp_vscode_version}` per default, to simplifiy pure Python patch distribution (patch verions are compatible with the viewer). NOTE: Check your user/workspace settings.
    - Small restructuring of the Library Manager list (`editable` now is only visible when the package is editable, and then shows the project path)
    - Added `cadquery_ocp` to default install commands
- Support for pure `uv` environments without `pip`. The viewer now tries `/env/path/to/python -m pip list` for the library manager and if that fails it uses `uv pip list -p /env/path/to/python`. The install commands in the workspace settings need to change to use `uv add -p {python}`, see [here](./README.md#uv-config-for-settings) [#166](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/166)
- Support for [GDS chip design format](https://en.wikipedia.org/wiki/GDSII)
    - Add polygon renderer for GDS files
    - Add a z-scale tool for GDS files

**Fixes**

- Fix `tree_width` to be respected when `no_glass` is `false` ([#194](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/194))
- Fix error when project path contains spaces, especially for `pip list` ([#197](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/197))
- Add back default of 240 for `tree_width` to standalone viewer call ([#195](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/195), [#196](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/196), [#200](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/200))
- Bump questionary to fix VSplit error
- Properly add `alt` key to keymap
- Change body element to respect the selected theme
- Fix new behavior of VS Code in status bar handling to ensure status bar is always visible
- Properly check ports vor IPv4 and IPv6 for standalone to avoid using the same port twice, once for IPv4 and once for IPv6
- three-cad-viewer
    - Change memory management to a new paradigm using a global function deepDispose which works recursively
    - Fix setCameraTarget
    - Fix keymapping regression where keymaps were not used any more

## v2.9.0

- The viewer now supports widths of < 815px with shrunken toolbar (using ellipsis). From 815px width the toolbar is fully visible ([#187](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/187))
- The view preset buttons in the toolbar now respect shift and will center the to all visible objects only ([#185](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/185))
- Brought back restoring the OCP Viewer when VS Code is restarted ([#177](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/177))
- Reworked measure mode ([#175](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/175))
    - Changed shift modifier in distance measure mode to distinguish between min and center distance
    - Removed angle measure button, it is integrated in distance measure now, and simplified filter management without angle measure in the UI

## v2.8.9

**Fixes**

- Add a robust port-in-use detection to Windows

## v2.8.8

**Fixes**

- Fix regression of wrong level for continue statement leading to show_all crashing

## v2.8.7

**Fixes**

- Startup now checks all visible python files for trigger statements. If any has, autostart kicks in.
- More than two Viewer columns are supported
- Fixed a bug where an empty `~/.ocpvscode` file crashed `show` [#183](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/183)
- Fixed calling jupyter console
- Moved all `show_all` warnings behind `debug=True` parameter

## v2.8.6

**Features**

- Fixed blank viewer issue by resolving a race condition properly ([#171](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/171))
- Made statements that trigger OCP CAD Viewer to start editable in settings (`Ocp Cad Viewer > Advanced : Autostart Triggers`). They now default to `import ocp_vscode` and `from ocp_vscode import` and don't include "build123d" and "cadquery" any more
- Set backend precision to 3 ([#179](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/179))
- Clicking on a tree label with shift+meta hides all others without change of location ([#178](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/178))
- Hid the `show_all` warnings about non viewable types. Can still be seen with the `debug` parameter
- Added a button to the quickstart welcome screen to change the environment

**Fixes**

- Fix broken check for ocp_vscode when it is installed in user site-packages ([#181](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/181))
- Ensured to refresh library and viewer manager at VS Code start, even when build123d is not imported ([#177](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/177))
- Fix broken helix discretizing ([#176](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/176))
- Ensure that lines and arrows for measurements are initialized once only to remove memory leaks ([#29](https://github.com/bernhard-42/three-cad-viewer/issues/29))
- Disable text selection of UI elements except info box
- Fix isolate mode when there are only 1-dim objects in the viewer ([#178](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/178))
- Keep camera position when "Isolate element" action is taken ([#174](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/174))

## v2.8.5

**Fixes**

- Clean up viewerStarting flag in error case
- Fix broken handling of mirrored curve in ocp-tessellate ([#170](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/170))
- Remove deviding line deflection by 100 ([#172](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/172))

## v2.8.4

**Fixes**

- Add handling of view log mesage forwarding to standalone mode

## v2.8.3

**Fixes**

- Fix dual stack port detection on Linux ([#171](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/171))
- Close old viewer window if exists on viewer start

## v2.8.2

**Features**

- Add clear and update params to push_object
- Add removal and update of an individual part in show_object
- Introduce shortcuts select_face, select_edge, select_vertex for the selection mode

**Fixes**

- Rewrite port check and add more debug info
- Ensure to wait for all async functions at startup
- Fix grid_xz / grid_yz mix-up in standalone mode
- Improve logging during viewer start

## v2.8.1

**\*Fixes**

- Fixed typos in doc strings and everywhere else
- Fixed a f-string issue with broken quotes
- Enhanced port running check to tcp4 and tcp6
- Documented visual debugging with pdb ([#164](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/164))

## v2.8.0

**Features**

- Add a color marker behind the node name of the navigation tree showing the object color
- New "select objects" mode that allows to retrieve stable object indices that can be used in python code to selct objects
- Removed the need of an open workspace. If the extension cannot identify a Python environment with ocp_vscode, it asks for it. ([#160](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/160), [#163](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/163))
- Simplified port detection. Every viewer stores its port into `~/.ocpvscode`. If mode than one active port is detected, show let's you select the right one ([#163](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/163))
- Improve startup reliability and performance
- Allow setting port in launch.json
- Add `include` argument to `show_all`
- Add `push_object` and `show_objects` to control showing objects in a lazy manner
- Bump to three-cad-viewer 3.4.0

**Fixes**

- Clean up startup sequence and fix start issues with Jupyter interactive window
- Fix disposing all viewer objects on closing the viewer
- Ensure revive of viewer is not used in autostart mode
- Improve pip list parsing
- Start backend with a temp folder instead of work directory
- Fix naming `vertex0` to `vertex_0` (and so on) in exploded mode (three-cad-viewer)
- Fix clear and dispose behavior (three-cad-viewer [#27](https://github.com/bernhard-42/three-cad-viewer/issues/27))
- Fix `save_screenshot` throwing an error ([#162](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/162))

## v2.7.1

**Fixes**

- Use three-cad-viewer 3.3.4 (omit non used Javacscript packages)
- Fix is_jupyter_cadquery condition

## v2.7.0

**Features**

- Stabilized the panel for measurement and fixed arrow cone size ([#159](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/159))
- Extended measurements to 3 digits ([#159](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/159))
- Adapted backend, config and show modules to also work as client for Jupyter Cadquery
- Support for OCCT's CompSolids (ocp-tessellate)
- Add support for ShapeLists of Compounds ([#149](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/149), ocp-tessellate)
- `show_object` now needs keyword args for `name` and `options` if provided
- Measure backend can now be started via `python -m ocp_vscode --backend [--backend 3939]`

**Fixes**

- Fixed issue when loading snippets ([#157](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/157))
- Fixed top and bottom view to be exact ([#158](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/158))
- Fixed a bug when the viewer goes blank when a new object is to be shown while the dimension tool is active ([#156](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/156))
- Fixed top level bounding box when clicking on the top level label in the navigation tree
- Fixed highlighting of cad tree node to prevent scrolling of parent container

## v2.6.4

Re-release due to release issues

## v2.6.3

**Fixes:**

- Bump version of ocp-tessellate in pyproject.toml to >=3.0.10

## v2.6.2

**Fixes:**

- Installation now uses pip on all platforms - see also "Breaking changes" ([#68](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/68))
- Removed special handling of installations on Apple Silicon ([#84](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/84))
- Print enter/return after tessellation ([#120](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/120))
- Eliminate requirement for `set_port(3939)` in "standalone" mode ([#121](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/121))
- Started fixing memory leak - about 90% done ([#123](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/123))
- Remove XYZ axes from bottom left corner of save_screenshot ([#124](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/124))
- Fixed rendering a compound made of multiple object types ignoring labels and colors ([#125](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/125))
- Fixed double clicking a vertex or edge throwing an error in Javascript ([#129](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/129))
- The help dialog is height restricted and uses vertical scrollbars on too small screens ([#131](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/131))
- Fixed an issue in visual Debugging ([#134](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/134))
- Fixed an issue that nested compounds did not render properly ([#135](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/135))
- Ensure objects are properly centered when tools are disabled. ([#136](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/136))
- ImageFace is shown again with `show_all()` ([#137](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/137))
- Ensure that `reset_camera=Camera.CENTER` properly centers the object ([#139](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/139))
- Quickstart and libraries now install from pypi and not any more from git - see also "Breaking changes" ([#143](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/143))
- Fixed incorrect display of moved compounds ([#145](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/145))
- Added a warning for standalone when browser hasn't been refresh after restart ([#146](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/146))
- Fixed `save_screenshot` for standalone server ([#147](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/147))

**New features:**

- Introduced a VS Code setting for OCP CAD Viewer reset_camera=Camera.KEEP the default behavior ([#144](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/144))

**Docs**

- Provide better documentation for show_all ([#142](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/142))

**Breaking changes:**

- The install commands for libraries and the quickstart commands have been simplified. There is just one configurable command now that uses `pip`. For any other package manager, the command needs to be outdated in settings.
  Open `settings.json` and remove the old configuration. Then use the VS Code preferences to change the new defaults to your linking.
  The extension identifies the situation where updated configurations are loaded from the local `settings.json` and provides these error messages:
    - "Your installCommands are outdated. Please update them in your settings.json ('OcpCadViewer.advanced.installCommands')"

    - "Your Quickstart is outdated. Please update them in your settings.json ('OcpCadViewer.advanced.quickstartCommands')"

- Until cadquery 2.6 is on pypy: When you want to install build123d and cadquery in parallel, you first need to change the cadquery install command to

    ```bash
    [
      "{unset_conda} {python} -m pip install --upgrade git+https://github.com/CadQuery/cadquery.git"
    ]
    ```

## v2.6.1

**Fixes:**

- Standalone viewer can listen to other IP addresses of the machine than 127.0.0.1
- `show` now uses port 3939 as default when no port could be detected and a service listens to 3939
- Fixed a bug in ocp-tessellate for cadquery wires ([#116](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/116))
- Fixed a bug in backend for measures that prevented faces being inspected ([#115](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/115))
- Fixed a bug that shifted the orientation too high for the logo screen

## v2.6.0

**New features:**

- Standalone mode without VS Code: `python -m ocp_vscode`. This will start a Flask server and the viewer can be reached under `http://127.0.0.1/viewer`.

**Fixes:**

- Fix that `show_all` doesn't ignore `_123` and similar variable names

## v2.5.3

- Fix regression that backend couldn't start on Windows (wrong quotes)

## v2.5.0

**New features**

- New click-to-center feature: shift-meta left-click at any point will take this point projected on the objects as the viewing target ([#95](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/95))
- Measure selections can be fully deselected on right mouse click ([#94](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/94))
- The command `show` now warns only when viewer is not running to allow export objects without viewing ([#98](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/98))

**Fixes:**

- Change `reset_camera=Camera.KEEP` to adapt zoom so that view doesn not "jump" ([#105](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/105))
- Use cachetools 5.5.0 to support Python 3.12. Additionally the resize button will now always resize to zoom level 1.0 ([#107](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/107))
- Python paths in the extension are now quoted to allow paths with spaces ([#102](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/102))
- The viewer window was slightly shifted to the left and did not fit the VSCode window ([#101](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/101))

## v2.4.1

- Fix colormap handling to keep color of objects when .color attribute is set
- show() ends gracefully and empty lists are treated correctly

## v2.4.0

**New features**

- Removed `measure_tools` parameter and integrated switching between normal and measure mode into the [three-cad-viewer](https://github.com/bernhard-42/three-cad-viewer/blob/master/src/treeview.js) ([#58](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/58)).
- Rewrote the CAD view tree to use lazy loading (switching to measure mode can increase number of nodes by more then 100 times). This changed the input format for the viewer component (states integrated into object tree now), which is a breaking change if you use threee-cad-viewer directly, but no changes for users of vscode-ocp-cad-viewer.
- Rewrote converter of [ocp-tessellate](https://github.com/bernhard-42/ocp-tessellate/blob/main/ocp_tessellate/convert.py) to be more consistent and easier to maintain. All solids and faces can now be instances. Breaking changes if you use ocp_tessellate directly, but no changes for users of vscode-ocp-cad-viewer.
- Added `center_grid` to workspace configuration to ensure grid planes always go through world origin ([#77](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/77)).
- Added `save_screenshot(filename)` to save a PNG of the currently shown object(s). Canvas only, no CAD tools ([#86](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/86)).
- Support viewing of build123d `LocationList`s.

**Fixes**

- Fixed the mini-build123d `Location` class used by measurement backend.
- Measure mode cannot work on clipped object, so disabled clipping tab when measure mode is turned on ([#55](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/55), [#70](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/70))
- Removed using `to_tuple` for build123d Color objects ([#69](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/69)).
- Made color handling more consistent (sometime `color` or `alpha` was ignored).
- Fixed opening duplivcate Jupyter notebooks ([#78](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/78)).
- Fixed measure tool related regression. ([#81](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/81), [82](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/82),).
- Fixed ImageFace aspect ratio bug ([#83](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/83)).
- Fixed `show_all` failing on empty ShapeList ([#90](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/90)).
- Fixed to display ShapeList of Compound correctly ([#91](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/91)).
- Fixed ShapeList containing different object types ([#92](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/92)).
- Fixed measure tools to work with 1D objects ([#93](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/93)).

## v2.3.3

- Fix regression that visual debug hangs
- Fix regression that build123d sketches are not draw correctly any more (fix in ocp-tessellate)

## v2.3.2

- Fix regression that Python script hang in threading before exit ([#73](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/60))

## v2.3.1

- Add latest ocp-tessellate to fixed regression with handling instances
- Make native default if ocp-addons exists

## v2.3.0

Fine tune communication to ensure the memory view of buffers will be passed through to javascript for performance (\*)
Use of the new protocol v3 of three-cad-viewer
Fix show_all regressions https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/71. It should also properly catch exceptions now to not interrupt viausl debugging
Add newest ocp-tessellate to allow using native tessellator from ocp_addons

## v2.2.2

- Fix regression in measure tools

## v2.2.1

- Fix: Wrong back material color for faces
- Improve parameters of Imageface
- Improve clipping when faces are deselected

## v2.2.0

- Clipping now works with caps (default: red, green, blue cap faces). For assemblies the cap faces can use the associated object colors
- Grid now can be centered (parameter: `center_grid=True`):
  With axes0==True centered at the origin `(0,0,0)`, i.e absolute units
  With axes0==False centered at the center of mass, i.e relative units
- Grid now has numbers at the gridlines serving as a ruler ([#60](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/60))
- `ocp_vscode` now has a class `ImageFace`. It works like an OCP rectangle, but can get an image path and a location ([#28](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/28)).
  Usage: `plane = ImageFace(image_path, width, location=Location((x, y, z), (ax, ay, az)))`
- The CAD tree changed behavior: The eye icon toggles both faces and edges. The mesh icon toggles the mesh (edges) only ([#56](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/56))
  This can be switched back to old behavior in the VS Code workspace settings _"OCP CAD Viewer > View:New_tree_behavior"_
- New parameter `show_locals`: when set to `False`, `build123d` local sketches will not be shown (works eith `set_defaults`) ([#59](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/59))
- New parameter _"OCP CAD Viewer > Advanced:Autohide Terminal"_ in the VS Code workspace settings to control whether terminal will be hid when the viewer starts or not ([#61](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/61))
- Viewer keeps clipping settings when `reset_camera` is set to `Camera.KEEP`or `Camera.CENTER` ([#43](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/43))
- Material configurator now has a reset button "R" to get back to initial values
- `show_all` now converts nested dicts and lists into viewer hierarchies
- `set_viewer_config` is documented in README
- Fix: `show_parent` now supported by `show_defaults` ([#64](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/64))
- Fix: `show_all()` now works in non visual debugging mode (removed `force` parameter from `show_all`)
- Fix: `show_all()` now doesn't break when an array of `Colors` is in the `locals` variable list ([#45](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/45))
- Fix: `show_all` now ignores unknown types in lists or dicts without raising an error and only printing a warning ([#67](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/67))
- Fix: The `serialize` and `deserialize` commands don't crash on Windows any more ([#65](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/65))
- Fix: Status notifications for grid work again ([#66](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/66))

## v2.1.1

- Fix Jupyter Console for non-workspace mode
- Enforce using latest ocp-tesellate 2.0.6

## v2.1.0

- Introduce a minimum version of build123d for backend.py to remove the Python dependency on buidl123d.
- Changed the state handling: instead of distributed `.ocp_vscode` files, there is now one central `$HOME/.ocpvscode` file.
- Experimental Jupyter console support: When starting an interacive session, the kernel connection file will be writte to `$HOME/.ocpvscode`.
  This file will be used in the Viewer Manager under _jupyter console_ to open the jupyter console as another client for the kernel
- Use a VS Code Terminal for the backend so that it is no black box any more
- Enforce using latest ocp-tesellate 2.0.5
- Streamline the vsix to be <1MB

## v2.0.13

- Fix shortcut boolean parameter for grid
- Update dependencies for installing build123d on Apple Silicon
- Ensure terminal is shown during installations
- Refactor getCurrentFolder
- Create demo file in current folder instead of temp folder
- Use new environment API to get Python path
- Handle showing empty CAD objects with show_all
- Ensure to set ocp_vscode_version for quick install
- Add python 3.11 for Apple Silicon machines

## v2.0.6

- Add three-cad-viewer 2.1.2 to fix black edges issue in measure mode and remove angle tool resizing

## v2.0.4

- Fix regression of ocp-tessallate version

## v2.0.3

- Fix regression in port detection
- Added missing dependencies for build123d on Apple Silicon

## v2.0.2

- Fix .ocp_vscode detection on Windows
- Fix showing ShapeList[Vector]
- Viewer now starts when VS Code opens with a build123d/cadquery Python file

## v2.0.1

- Introduce a workspace configuration `initialPort` for OCP CAD Viewer
- Change the warning about used port to an auto vanishing info

## v2.0.0

- Introduce measure mode. Use `set_defaults(measure_tools=True)` or `show(obj, measure_tools=True)` or the global workspace confiv of OCP CAD Viewer to turn it on. This release added a Python backend process that communicates with the viewer for providing correct BRep measurement info.
- Autostart viewer: When opening or saving a Python file that includes `import cadquery`, `import build123d`, `from cadquery import` or `from build123d import`, the viewer gets started if it is not already running. Use `OcpCadViewer.autostart` configuration of workspace config to turn this feature off.
- Environment variable OCP_PORT is supported. It will be used by the viewer and the `show*` clients as the port for OCP CAD Viewer. This variable can be set on the command line or in `launch.json` (`"env": {"OCP_PORT": "3999"}`).
- `CAMERA.KEEP` and `CAMERA.CENTER` now persist the viewer across execution sessions. If you want to reset at every beginning, use `show(objs, reset_camer=Camera.RESET)` as the first show command.
- Modifier keys can now be remapped `key={"shift": "shiftKey", "ctrl": "ctrlKey", "meta": "metaKey"}`. Valid keys are `shift`, `ctrl` and `meta`. Valid values are `shiftKey`, `ctrlKey`, `metaKey` (command on Mac and Windows on Windows) and `altKey` (option on Mac and Alt on Windows).
- The tool bar of the viewer is now icons only.
- The icons of he extension are SVG now, and hence follow the black/white style of VS Code.
- `show_all` has a parameter `force=True` to override the skipping behavior it has for visual debugging.
- Apple Silicon build123d install command is updated.

## v1.2.2

- Replace the boolean values for `reset_camera` with the `Camera` enum; `reset_camera` now supports `Camera.RESET` (works like `True` before), `Camera.CENTER` (works like `False` before) and `Camera.KEEP` (additionally keeps the pan location). See best practices for details.
- Replace the values for `collapse` with the `Collapse` enum: `Collapse.ALL` (was `"C"`), `Collapse.None` (was `"E"`), `Collapse.LEAVES` (was `"1"` or `1`) and `Collapse.Root` (was `"R"`)
- Added a button to toggle the output panel for OCP CAD Viewer
- Visual debug is on by default now (workspace setting `WatchByDefault` to `true`)
- Changed behavior of ` show` during debug session: `show` will be executed, however, visual debug step omitted
- Do not show Jupyter variables `_`, `__`, `_1`, `_2`, ... in `show_all`
- Fix an error where the orientation marker was partly or fully moved outside its view due to panning of the object ([vscode-ocp-cad-viewer issue #22](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/22))

## v1.2.1

- XYZ labels for orientation marker ([vscode-ocp-cad-viewer issue #13](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/13))
- Support for metalness and roughness ([three-cad-viewer issue #9](https://github.com/bernhard-42/three-cad-viewer/issues/9))
- New "Material" configurator tab in the viewer UI
- Port 3939 will automatically incremented by 1 for 2nd, 3rd, ... viewer
- Fix: OCP_Part can be shown now ([vscode-ocp-cad-viewer issue #20](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/20))
- Fix: reset_camera respects panning ([vscode-ocp-cad-viewer issue #19](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/19))
- Fix: `collapse="C"` also collapses single item trees ([vscode-ocp-cad-viewer issue #18](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/18))
- Fix: Show_all supports having a sketch that uses face as a workplane ([vscode-ocp-cad-viewer issue #17](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/17))
- Fix: `_config==undefined` is handled properly ([vscode-ocp-cad-viewer issue #12](https://github.com/bernhard-42/vscode-ocp-cad-viewer/issues/12))

## v1.1.3

- Fix racing conditions that prevented having more than one viewer window
- No need to add port for next viewer any more. The default port 3939 will be incremented until a free port is found
- Use ocp-tessellate 1.1.1 (fixes axis helper scale)

## v1.1.2

- Added Visual debugging (including a toggle switch in the status bar)
- Added function `show_all` and `show_clear` for the visual debugging
- New (opinonated) Quickstart modes to install ever for build123d or CadQury with one click
- Websocket communication between Python and the VS Code extension
- Remove IPython support and introduce Jupyter / ipykernel support
- Rename ColorMap to BaseColorMap and CM to ColorMap
- Check versions of the viewer and the Pyhton module ocp_vscode are the same at OCP Viewer start
- Support OCCT Shells
- Bump three-cad-viewer 1.7.12
- Fix two race conditions at viewer start (missing awaits)

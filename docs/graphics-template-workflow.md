# DRIX Studio graphics templates: motion, live output and packages

## Motion graphics
Every editable template supports an entrance preset: none, fade, slide-up, slide-left or zoom. Duration is configurable from 150 to 2,500 ms in the designer. The preview animates the selected entrance. Live Studio runs the same timing when a template is loaded into Preview and when it is taken to Program. Taking a template off air runs the corresponding reverse transition.

## Live Program workflow
1. Open Templates → Graphics Studio and customise a template.
2. Select Send to Live. The designer writes a versioned handoff to same-origin browser storage and opens/reuses the Live Studio tab.
3. Live Studio validates the package and displays the design on its Preview canvas.
4. Press TAKE TO PGM in the Custom Template Deck to composite the design into the Program canvas.
5. Press TAKE OFF AIR to run its exit animation.

The Program canvas is the source for recording, RTMP and NDI output, so the custom graphic is included in those outputs while it is on air. The Preview canvas remains independent. This first handoff is local to the same browser profile/origin; it is not a remote-control or cloud collaboration feature.

## Template packages
Use Export Template to create a .drixgraphic.json package. It contains the editable template schema, brand colours, font family, layout values, animation preset and an optional embedded PNG/JPEG/WebP logo. Import accepts supported package JSON and validates the schema, colours, animation, dimensions, font length and embedded image type/size before applying it.

SVG export remains available for vector artwork. A JSON package is the portable editable format; SVG is the rendered artwork format. Sharing a package means sending the exported file to another DRIX Studio user. Cloud template libraries, team permissions, online share URLs and version history are not part of this milestone.

## Safety and operational notes
- Imported packages are capped at 1.2 MB; embedded logo data is restricted to PNG/JPEG/WebP data URLs.
- The live compositor uses Canvas 2D and the Program canvas output path; it does not create a DOM overlay.
- Full-screen templates intentionally cover the camera picture while on air.
- The Live Studio handoff is browser-local and same-origin. Use the same browser profile for Graphics Studio and Live Studio.

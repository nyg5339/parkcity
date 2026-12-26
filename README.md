# Park City

Run `npm start` with Node.js 22 or newer, then open http://127.0.0.1:4173. Set PORT to change the local port. Run `npm test` to check feed parsing. Browser dependencies are bundled.

The Node server reads Park City Mountain's public terrain page on request. Its embedded feed format may change. The client checks every five minutes, on return to the page and on manual refresh. Cached reports show the resort timestamp. The service worker saves the schematic map, routes and app shell.

The schematic is based on the 2026/27 winter trail map © Vail Resorts. The route data stores cubic Bézier curves and line segments extracted from the resort PDF, with manual tracing and connections across printed text. These are approximate diagram positions, unsuitable for GPS navigation. The terrain backdrop is illustrative. Locations with no clear path are shown as approximate areas or marked unmapped. Trail names must match the resort report.

The initial filters select open, groomed runs. Solid green, blue, charcoal and purple runs indicate difficulty or terrain parks. Dashed lines show runs without confirmed grooming. Closed trails are red. Gray trails are outside the active filters. Tap a route or list item for details. Follow posted signs and official closures.

## Route planning

Tap a trail to see the approach, or select an open lift to reach its loading area. The suggested start is a village chosen by destination, without using GPS. Tap From to select another terminal or landmark. A selected starting point persists until cleared or the page reloads.

The planner uses a manually curated, partial directed graph of named connections on the resort diagram. Paths are illustrative, with some shared loading areas and approximate junctions. Only reported-open links are considered. Difficulty and grooming are preferences for connectors, so check each step. Up to three options are displayed. A missing route means the app could not find a mapped open connection. Posted signs and closures take precedence.

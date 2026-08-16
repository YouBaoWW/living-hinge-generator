# Living Hinge Generator

## Project Introduction

Living Hinge Generator is a browser-based tool for creating parametric living hinge patterns for laser-cut sheet materials. It is designed for makers, product designers, laser-cutting users, model builders, woodworking projects, enclosure design, curved boxes, lamp shades, panels, and other fabrication workflows where a normally rigid sheet needs a flexible cut zone. Instead of manually drawing dozens or hundreds of repeated cut lines in a vector editor, the tool generates the pattern directly from a small set of geometric inputs.

The project runs entirely as static HTML, CSS, and JavaScript. It does not require a build step, a server-side application, a database, or an external API. The same project files can be hosted on GitHub Pages, any ordinary static web host, or an Nginx document root. The interface is responsive for desktop and mobile use, and Progressive Web App support allows the application shell to be cached for later access.

## What It Does

The generator provides two sizing workflows. **Target Bend** mode starts from the finished geometry: bend angle, inside radius, material thickness, hinge height, and laser kerf. It calculates the flexible-zone width from the material centerline arc length. **Manual Size** mode lets the user enter the hinge-zone width directly when the dimensions are already known from a CAD drawing.

Users can generate four cut styles: Straight, Diamond, Cross, and Wave. Pattern controls include cut length, cut spacing, bridge width, and edge margin. Every valid change updates a live SVG preview and reports useful result data such as hinge width, number of cut paths, number of line segments, and selected pattern type.

The generated geometry can be downloaded as SVG or DXF. SVG is useful for vector-editing and laser-cutting software that accepts web vector graphics, while DXF provides line entities suitable for many CAD/CAM workflows. A separate **Generate Test Swatches** action creates six spacing variations in one SVG file so users can cut physical samples and compare pattern behavior on their actual material and machine setup.

## How To Use

1. Open the generator in a modern browser.
2. Choose **Target Bend** when you know the desired bend angle and inside radius, or choose **Manual Size** when you already know the hinge-zone width.
3. Select millimeters or inches. Changing units converts the current linear values so the design remains consistent.
4. Enter the hinge height, material thickness, laser kerf, and the geometry required by the selected sizing mode.
5. Select Straight, Diamond, Cross, or Wave as the pattern style.
6. Adjust cut length, spacing, bridge width, and edge margin. The preview updates as the inputs change.
7. Use **Download SVG** or **Download DXF** to export the current design.
8. Use **Copy SVG** when you want the SVG source text on the clipboard.
9. Use **Generate Test Swatches** to export six spacing variants for a practical material test.
10. Import the resulting file into the laser-cutting or CAD software used in your workflow and place it into the larger design as needed.

## Supported Formats

The main generator exports **SVG** and **DXF**. SVG output contains the living hinge paths in a `CUT` group and uses explicit physical dimensions together with a matching `viewBox`. The DXF output contains line geometry in an `ENTITIES` section so the generated pattern can be read by software that supports standard 2D DXF line entities.

The test-swatch generator exports SVG. Each swatch includes the cut geometry, an outer sample boundary, and a label identifying the spacing value. The labels make it easier to compare physical samples after cutting.

## Technical Details

The project uses ES modules with a deliberately small internal architecture. `js/geometry.mjs` contains the centerline arc-length calculation, validation rules, four pattern generators, path statistics, and test-swatch variation logic. `js/exporters.mjs` converts the generated path model into SVG and DXF text. `js/app.mjs` connects the geometry engine to the form, live preview, unit conversion, download actions, clipboard action, reset behavior, and service-worker registration.

In Target Bend mode, the tool calculates the centerline radius as:

`center radius = inside radius + material thickness / 2`

It then calculates the hinge-zone width as:

`hinge width = center radius × bend angle in radians`

Pattern generation is separate from that sizing calculation. This separation keeps the geometry engine reusable and makes it easy to add new pattern families later.

The Progressive Web App uses `manifest.webmanifest` and `sw.js`. The service worker precaches all runtime application assets during installation. On later requests it uses a **network-first** strategy: it first requests the newest resource from the server and updates the cache when the request succeeds; when the network request fails, it serves the previously cached response. Navigation requests also fall back to the cached `index.html` when available.

The application has no runtime framework dependency and no package manager requirement. Automated tests use Node.js's built-in `node:test` module, so the core geometry and exporters can be checked without installing third-party test libraries.

## Project Structure

```text
living-hinge-generator/
├── index.html
├── style.css
├── manifest.webmanifest
├── sw.js
├── README.md
├── LICENSE
├── repo.config.json
├── icons/
│   ├── favicon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   └── apple-touch-icon.png
├── js/
│   ├── app.mjs
│   ├── geometry.mjs
│   └── exporters.mjs
└── tests/
    ├── geometry.test.mjs
    └── exporters.test.mjs
```

## Deployment

No build command is required. For GitHub Pages, publish the repository from the `main` branch using the repository root as the Pages source. The configured production homepage is:

`https://yeshan-jun.github.io/living-hinge-generator/`

For Nginx or another static server, copy the project files into the selected web root and serve `index.html` normally. Because all production asset references are relative, the project works correctly under the GitHub Pages repository subdirectory as well as under an equivalent static path on another host.

When testing the PWA locally, use an HTTP server rather than opening `index.html` directly with a `file://` URL. Service workers require an eligible web origin, with localhost accepted for development.

## Repository

The intended repository is:

`https://github.com/yeshan-jun/living-hinge-generator`

Repository metadata is also provided in `repo.config.json`, including the public visibility setting, GitHub Pages homepage, relevant topics, default branch, README creation setting, and static source stack.

## Privacy

All normal pattern calculations and file generation happen in the browser. The project does not require an account, a database, or a server-side calculation API. Geometry entered into the form is processed by the local JavaScript application to generate the preview and downloadable files.

## License

> This project is released under the MIT License.

See the included `LICENSE` file for the complete license text.

## reference

The implementation and product design were informed by established living-hinge and kerf-bending workflows, including browser-based living hinge generators, maker community pattern tools, and open-source living-hinge projects. Useful reference projects and resources include:

- Living Hinge Generator: `https://livinghingegenerator.com/`
- VectoSolve Living Hinge Generator: `https://vectosolve.com/living-hinge-generator`
- LazSpot Living Hinge tool: `https://toolbox.lazspot.com/en/hinge`
- DataIO Hinge Generator: `https://dataio.rs/hng.html`
- buxtronix/living-hinge: `https://github.com/buxtronix/living-hinge`
- DEFPROC lattice hinge bend-radius analysis: `https://www.defproc.co.uk/analysis/lattice-hinge-design-minimum-bend-radius/`

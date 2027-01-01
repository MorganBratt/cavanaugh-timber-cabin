# Cavanaugh cabin designs

Each design has its own folder and its own page. Folders share no files, so changing one design can't affect another.

- `index.html`: the page that lists the designs.
- `timber-cabin/`: the 12 x 16 ft timber cabin. `cabin.js` holds the framing, lumber takeoff and load checks, `app.js` is the 3D viewer, and `files/` has the build drawings (PDF), model (STL, inches) and cut list (CSV).
- `dzong/`: the one-story dzong-style cabin, laid out the same way. It has no build drawings yet.
- `stick-frame/`: the timber cabin's shape in conventional stud framing, laid out the same way. It has no build drawings yet.
- `lookout/`: a 14 x 14 ft fire lookout after the Forest Service's L-4 cab, laid out the same way. It has no build drawings yet.
- `log-cabin/`: a round-log cabin inspired by Dick Proenneke's, laid out the same way. It has no build drawings yet.
- `dovetail-cabin/`: a cabin of stacked, squared timbers with half-dovetail corners, laid out the same way. It has no build drawings yet.
- `minka/`: a gassho-style Japanese farmhouse in lumberyard sizes, laid out the same way. It has no build drawings yet.

To add a design, make a folder with its own `index.html`, scripts, files and `preview.jpg`, then add an entry to the list in the main `index.html`.

To run the site on your computer, start `python3 -m http.server` in this folder and open http://localhost:8000.

These are concept drawings. A structural engineer must review them before anyone orders lumber or builds.

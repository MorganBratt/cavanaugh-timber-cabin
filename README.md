# Cavanaugh cabin designs

Each design has its own folder and its own page. Folders share no files except the price list, so changing one design can't affect another.

- `index.html`: the page that lists the designs.
- `timber-cabin/`: the 12 x 16 ft timber cabin. `cabin.js` holds the framing, lumber takeoff and load checks, `app.js` is the 3D viewer, and `files/` has the build drawings (PDF), model (STL, inches) and cut list (CSV).
- `dzong/`: the one-story dzong-style cabin, laid out the same way.
- `stick-frame/`: the timber cabin's shape in conventional stud framing, laid out the same way.
- `hybrid/`: the stick-framed room on an open, braced timber base, laid out the same way.
- `lookout/`: a 14 x 14 ft fire lookout after the Forest Service's L-4 cab, laid out the same way.
- `log-cabin/`: a round-log cabin inspired by Dick Proenneke's, laid out the same way.
- `dovetail-cabin/`: a cabin of stacked, squared timbers with half-dovetail corners, laid out the same way.
- `minka/`: a gassho-style Japanese farmhouse in lumberyard sizes, laid out the same way.
- `hobbit/`: the hobbit-inspired cabin with a round front and a curved living roof, laid out the same way.
- `hobbit-alternate/`: the alternate hobbit cabin, an eight-sided hall with a dome, an entry tunnel and a nook, laid out the same way.
- `sylvan/`: the sylvan cabin, a small hall with a sweeping curved ridge timber, a lower entry and a window-seat bay, laid out the same way.
- `sylvan-elevated/`: the sylvan cabin raised on an open, braced timber base, laid out the same way.

- `prices/`: the one shared part. `prices.csv` is the price list for every design, `pricing.js` does the sums and `index.html` compares the designs.

## Updating prices

Edit `prices/prices.csv` on GitHub, or in a spreadsheet, and commit it. Every page then shows the new costs, and no code has to change.

- Change `price`, and set `checked` to the date (YYYY-MM-DD).
- `follows_lumber_percent` is how much of a change in lumber prices that item follows, from 0 to 100.
- The rows in the `Settings` group hold the sales tax, the likely range and the market scenarios.
- Keep the `id` column as it is. The designs look prices up by it.
- On any design's page you can type in your own quotes and press "Download prices (CSV)". That file can replace `prices.csv`.

The cost sheet at the end of each PDF shows the prices from the day the PDF was made. For a current one, press "Print this cost sheet" on the design's page.

Each design's `costs.js` lists what it needs besides lumber. Lumber amounts come from `cabin.js`.

To add a design, make a folder with its own `index.html`, scripts, files and `preview.jpg`, then add an entry to the list in the main `index.html`.

To run the site on your computer, start `python3 -m http.server` in this folder and open http://localhost:8000.

These are concept drawings. A structural engineer must review them before anyone orders lumber or builds.

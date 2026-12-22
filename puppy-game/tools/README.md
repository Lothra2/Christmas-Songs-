# Light baker

`light/*.png` holds the light of every place in the game, one pixel per vertex of `sets.js`.
**Any change to `sets.js` needs a new bake**, or that place falls back to flat light.

    pip install embreex numpy scipy pillow
    node dump.js path/to/three.min.js /tmp/sets          # three.js r128
    python3 bake.py /tmp/sets ../light 220 living kitchen bath salon bedroom shelter park beach camp sky arena

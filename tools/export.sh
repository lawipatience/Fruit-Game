#!/bin/sh
# Split the default Blender render into small transparent game assets.
set -eu
mkdir -p art
n=0
for name in nia pip apple gold tree maple shrub flowers cottage mill jam blades bee pumpkin fence; do
  convert /tmp/toys.png -crop "448x448+$((n%4*448))+$((n/4*448))" +repage -trim +repage -quality 93 "art/$name.webp"
  n=$((n+1))
done
# Render the stride poses with WALK=1 blender -b -t 4 -P tools/orchard.py
n=0
for name in nia1 nia2 pip1 pip2; do
  convert /tmp/walk.png -crop "448x448+$((n*448))+0" +repage -trim +repage -resize x230 -quality 89 "art/$name.webp"
  n=$((n+1))
done

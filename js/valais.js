// Each cell is 64 native pixels. The first row is the compass rose clockwise from north.
window.Valais = (() => {
  const dirNames = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const fps = 8;
  const path = file => "assets/valais/" + file + "?v=48";
  const load = file => {
    const image = new Image();
    image.src = path(file);
    return image.decode().then(() => image);
  };
  let images, anchors;
  const ready = Promise.all([
    load("frames.png"), load("regions.png"),
    fetch(path("anchors.json")).then(response => {
      if (!response.ok) throw new Error("Sheep frame anchors failed to load");
      return response.json();
    }),
  ]).then(([frames, regions, positions]) => {
    images = [frames, regions];
    anchors = positions;
  });
  function forEachFrame(visit) {
    anchors.forEach((row, y) => row.forEach((_, x) => visit(x, y)));
  }
  function anchor(frame, kind) {
    const points = anchors[Math.floor(frame / 16)][frame % 16];
    const i = kind === "head" ? 0 : 2;
    return {x: (points[i] - 32) * 2, y: (points[i + 1] - 64) * 2};
  }
  const cache = new Map();
  function sheet(pet) {
    const key = JSON.stringify([pet.wool, pet.face, pet.eyes, pet.dye]);
    if (!cache.has(key)) {
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(key, MyPetColor.recolorPetImage(images[0], pet, "sheep_valais", images[1]));
    }
    return cache.get(key);
  }
  function direction(dx, dy) {
    return (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8;
  }
  function cell(pose, dir, tick) {
    if (pose === "walk") return [tick % 8, dir + 1];
    if (pose === "run") return [tick % 8, 10];
    if (pose === "chew") return [Math.min(15, tick), 11];
    if (pose === "eat" || pose === "drink") return [tick % 8, 9];
    if (pose === "sleep") return [8, 9];
    return [dir, 0];
  }
  function draw(ctx, src, pose, dir, tick, size) {
    const [col, row] = cell(pose, dir, tick);
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, col * 64, row * 64, 64, 64, 0, 0, size, size);
  }
  return {ready, path, sheet, direction, cell, draw, anchor, forEachFrame, fps, dirNames};
})();

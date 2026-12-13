// Artifacts can't serve .glb, so the model ships as a script.
import { readFileSync, writeFileSync } from "node:fs";
writeFileSync("dist/model.js", `window.NIBO_GLB="${readFileSync("src/nibo.glb").toString("base64")}";\n`);
writeFileSync("dist/roommodel.js", `window.ROOM_GLB="${readFileSync("src/room.glb").toString("base64")}";\n`);
for (const f of ["light_a.png", "light_b.png"]) writeFileSync(`dist/${f}`, readFileSync(`src/${f}`));
writeFileSync("dist/local.html", '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + readFileSync("src/index.html", "utf8"));

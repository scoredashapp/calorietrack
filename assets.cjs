const sharp = require("sharp"),
  fs = require("fs"),
  dir = process.env.TMPDIR;
function crop(id, name, left, top, width, height) {
  sharp(
    dir +
      "/" +
      fs.readdirSync(dir).find((x) => x.startsWith("codex-clipboard-" + id)),
  )
    .extract({ left, top, width, height })
    .png()
    .toFile("public/" + name + ".png");
}
crop("0d99", "login", 0, 57, 941, 645);
crop("f423", "signup", 0, 70, 941, 545);
crop("0d99", "google", 245, 1493, 77, 74);
crop("9cd2", "logo", 277, 55, 386, 60);
crop("9cd2", "bowl", 44, 286, 359, 314);
[1056, 1163, 1268, 1375].forEach((y, i) => crop("9cd2", i, 56, y, 136, 86));
for (let name of "mail lock-keyhole eye user house utensils chart-no-axes-column-increasing target settings plus bell search chevron-right droplet footprints biceps-flexed wheat avocado flame moon calendar heart-pulse shield log-out pencil scale ruler volume-2 circle-help download x trash-2 arrow-left mic".split(
  " ",
)) {
  let p = "node_modules/lucide-static/icons/" + name + ".svg";
  if (!fs.existsSync(p)) {
    console.log(name);
    continue;
  }
  sharp(
    Buffer.from(fs.readFileSync(p, "utf8").replaceAll("currentColor", "#000")),
    { density: 300 },
  )
    .png()
    .toFile("public/" + name + ".png");
}

/**
 * Builds the iOS app icons (1024x1024, opaque RGB, square: iOS applies its own corner mask)
 * from the existing Android adaptive-icon layers, so iOS shows the same artwork as Android.
 *
 * For each icon: foreground composited over background, then the centre 72/108 of the
 * 108dp adaptive canvas is kept (the part Android launchers display). Nothing is redrawn.
 *
 *   node scripts/generate-ios-icons.js
 */
const fs = require('fs');
const path = require('path');
const Jimp = require('jimp-compact');
const { PNG } = require('pngjs');

const ROOT = path.resolve(__dirname, '..');
const RES = path.join(ROOT, 'modules/dqa-app-icon/android/src/main/res/mipmap-xxxhdpi');
const OUT = path.join(ROOT, 'assets/images/app-icon');

const ICONS = [
  {
    out: 'ios-default.png',
    background: path.join(OUT, 'android-background.png'),
    foreground: path.join(OUT, 'android-foreground.png'),
  },
  {
    out: 'ios-ramadan.png',
    background: path.join(RES, 'ic_launcher_ramadan_background.png'),
    foreground: path.join(RES, 'ic_launcher_ramadan_foreground.png'),
  },
  {
    out: 'ios-eid.png',
    background: path.join(RES, 'ic_launcher_eid_background.png'),
    foreground: path.join(RES, 'ic_launcher_eid_foreground.png'),
  },
];

const SIZE = 1024;
// The visible 72dp of the 108dp canvas is 2/3 of it: scale the canvas to 1536 and keep 1024.
const CANVAS = (SIZE * 3) / 2;
const INSET = (CANVAS - SIZE) / 2;

async function build({ out, background, foreground }) {
  const bg = await Jimp.read(background);
  const fg = await Jimp.read(foreground);
  if (bg.bitmap.width !== fg.bitmap.width || bg.bitmap.height !== fg.bitmap.height) {
    throw new Error(`${out}: layer sizes differ`);
  }
  const source = bg.bitmap.width;
  const image = bg
    .composite(fg, 0, 0)
    .resize(CANVAS, CANVAS, Jimp.RESIZE_BICUBIC)
    .crop(INSET, INSET, SIZE, SIZE);

  // Opaque RGB PNG (App Store icons must not carry an alpha channel).
  const png = new PNG({ width: SIZE, height: SIZE });
  image.bitmap.data.copy(png.data);
  for (let i = 3; i < png.data.length; i += 4) png.data[i] = 255;
  fs.writeFileSync(path.join(OUT, out), PNG.sync.write(png, { colorType: 2, inputHasAlpha: true }));
  console.log(`${out}: ${SIZE}x${SIZE} from ${source}px layers`);
}

(async () => {
  for (const icon of ICONS) await build(icon);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

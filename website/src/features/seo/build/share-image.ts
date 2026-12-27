// A page's share image: its title in the 3310's own fonts on the LCD's green, one LCD pixel to a
// 5 px square, with the favicon's phone in the corner.
import { deflateSync, inflateSync } from "node:zlib";
import { STOCK_FONTS } from "@heywood.dev/nokia-kit/ui/resources";
import { bitmapFromArt, Framebuffer, textWidth, type PixelFont } from "@heywood.dev/phone-screen";
import { SHARE_IMAGE_SIZE } from "../share-image-path";

const SCALE = 5;
const WIDTH = SHARE_IMAGE_SIZE.width / SCALE;
const HEIGHT = SHARE_IMAGE_SIZE.height / SCALE;
const MARGIN = 14;
const PAPER = [0xc7, 0xf0, 0xd8];
const INK = [0x43, 0x52, 0x3d];

/** The favicon's phone (`public/favicon.svg`), inked on the LCD instead of lit. */
const PHONE = bitmapFromArt([
  "######",
  "######",
  "#....#",
  "#....#",
  "#....#",
  "#....#",
  "#....#",
  "######",
  "######",
  "#.#.##",
  "######",
  "#.#.##",
  "######",
  "######",
]);
const PHONE_SCALE = 3;

/** Title settings from the largest down; the first one the title fits is used. */
const SETTINGS: readonly { font: PixelFont; scale: number }[] = [
  { font: STOCK_FONTS.large, scale: 3 },
  { font: STOCK_FONTS.large, scale: 2 },
  { font: STOCK_FONTS.small, scale: 2 },
  { font: STOCK_FONTS.large, scale: 1 },
];
const LEADING = 2;

function wrap(font: PixelFont, scale: number, text: string, width: number): string[] | undefined {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    if (textWidth(font, word, scale) > width) return undefined;
    const joined = `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && textWidth(font, joined, scale) <= width) {
      lines[lines.length - 1] = joined;
    } else lines.push(word);
  }
  return lines;
}

/** The image's pixels; throws on a title too long, or with a character the fonts lack. */
export function drawShareImage(title: string, siteName: string): Framebuffer {
  const image = new Framebuffer(WIDTH, HEIGHT);
  const footer = HEIGHT - MARGIN - PHONE.height * PHONE_SCALE;
  for (const { font, scale } of SETTINGS) {
    const lines = wrap(font, scale, title, WIDTH - 2 * MARGIN);
    const line = font.glyphHeight * scale + LEADING;
    if (lines === undefined || MARGIN + lines.length * line > footer) continue;
    lines.forEach((text, i) => image.drawText(font, text, MARGIN, MARGIN + i * line, { scale }));
    const small = STOCK_FONTS.small;
    image.drawText(small, siteName, MARGIN, HEIGHT - MARGIN - small.glyphHeight * 2, { scale: 2 });
    image.blitBitmap(PHONE, WIDTH - MARGIN - PHONE.width * PHONE_SCALE, footer, {
      scale: PHONE_SCALE,
    });
    return image;
  }
  throw new Error(`"${title}" is too long for a share image.`);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  let c = 0xffffffff;
  for (const byte of body) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE((c ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, body, crc]);
}

/** The PNG's scanlines before compression: a filter byte, then one bit a pixel. */
function scanlines(image: Framebuffer): Buffer {
  const rowBytes = 1 + SHARE_IMAGE_SIZE.width / 8;
  const rows = Buffer.alloc(rowBytes * SHARE_IMAGE_SIZE.height);
  for (let y = 0; y < SHARE_IMAGE_SIZE.height; y++) {
    for (let x = 0; x < SHARE_IMAGE_SIZE.width; x++) {
      if (image.getPixel(Math.floor(x / SCALE), Math.floor(y / SCALE)) === 1) {
        rows[y * rowBytes + 1 + (x >> 3)]! |= 0x80 >> (x & 7);
      }
    }
  }
  return rows;
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** `image` as a two-colour PNG. */
export function encodePng(image: Framebuffer): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SHARE_IMAGE_SIZE.width, 0);
  header.writeUInt32BE(SHARE_IMAGE_SIZE.height, 4);
  header.set([1, 3, 0, 0, 0], 8); // 1 bit, palette
  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("PLTE", Uint8Array.from([...PAPER, ...INK])),
    chunk("IDAT", deflateSync(scanlines(image), { level: 9 })),
    chunk("IEND", new Uint8Array()),
  ]);
}

/** Whether `png` (from `encodePng`) shows `image`. Its bytes also depend on Node's zlib. */
export function showsImage(png: Buffer, image: Framebuffer): boolean {
  const start = png.indexOf("IDAT");
  if (start < 0) return false;
  const data = png.subarray(start + 4, start + 4 + png.readUInt32BE(start - 4));
  return inflateSync(data).equals(scanlines(image));
}

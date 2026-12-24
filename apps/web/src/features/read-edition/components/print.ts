import { leanNib, nibOffset, typeBlocks } from "../edition/wordmark";
import stock from "../edition/stock.svg";

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function drawSeal(ctx: CanvasRenderingContext2D, art: HTMLElement) {
  const seal = art
    .querySelector<SVGSVGElement>(".polity-seal")
    ?.cloneNode(true);
  if (!(seal instanceof SVGSVGElement)) return;
  seal.setAttribute("width", "120");
  seal.setAttribute("height", "120");
  seal.setAttribute("color", "#151820");
  // SVG images cannot use the page’s downloaded font. Typeset the initial on canvas.
  const initial = seal.querySelector("text");
  const offset =
    initial?.parentElement?.getAttribute("transform") === "translate(0 -5)"
      ? -5
      : 0;
  initial?.remove();
  const src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(seal));
  const image = await loadImage(src);
  ctx.save();
  ctx.translate(948, 96);
  ctx.rotate(0.075);
  ctx.scale(1.15, 1.15);
  ctx.drawImage(image, -50, -50, 100, 100);
  if (initial) {
    ctx.textAlign = "center";
    ctx.font =
      "700 " +
      (initial.getAttribute("font-size") ?? "40") +
      "px " +
      (initial.getAttribute("font-family") ?? "serif");
    ctx.fillText(
      initial.textContent ?? "",
      Number(initial.getAttribute("x")),
      Number(initial.getAttribute("y")) + offset,
    );
  }
  ctx.restore();
}

// A shareable newspaper clipping. Only the public headline and aggregate tally travel.
export async function renderClipping(
  art: HTMLElement,
  {
    group,
    title,
    heading,
    footer,
    passed,
    outcome,
    tally,
    official,
  }: {
    group: string;
    title: string;
    heading: string;
    footer: string;
    passed: boolean;
    outcome: string;
    tally: string;
    official: boolean;
  },
) {
  if (typeof CanvasRenderingContext2D === "undefined")
    throw new Error("Missing canvas");
  const sheet = document.createElement("canvas");
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Missing canvas");
  function lines(text: string, font: string) {
    if (!ctx) return [];
    ctx.font = font;
    const rows: string[] = [];
    let line = "";
    for (const word of text.trim().split(/\s+/)) {
      if (line && ctx.measureText(line + " " + word).width > 934) {
        rows.push(line);
        line = "";
      }
      if (line) line += " ";
      for (const c of word) {
        if (ctx.measureText(line + c).width > 934) {
          rows.push(line);
          line = "";
        }
        line += c;
      }
    }
    return [...rows, line];
  }
  const display = official
    ? '620 62px "Newsreader",serif'
    : '840 88px "Big Shoulders Display Variable", sans-serif';
  const sub = official
    ? '700 31px "Courier New",monospace'
    : '610 32px "Geist Variable", sans-serif';
  await Promise.all([
    document.fonts.load(display),
    document.fonts.load(sub),
  ]).catch(() => undefined);
  await document.fonts.ready;
  const groups = lines(group, sub);
  const step = official ? 72 : 94;
  const headline = lines(official ? title : title.toUpperCase(), display);
  const base = 248 + groups.length * 42;
  const stamp = base + headline.length * step + 45;
  sheet.width = 1080;
  sheet.height = stamp + 192;
  ctx.fillStyle = "#f9f4de";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  const texture = await loadImage(stock).catch(() => null);
  const grain = texture && ctx.createPattern(texture, "repeat");
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
  }
  const shade = ctx.createLinearGradient(0, 0, 45, sheet.height);
  for (const [at, color] of [
    [0, "#ffffff33"],
    [0.43, "#ad864005"],
    [0.496, "#664e221c"],
    [0.5, "#ffffff66"],
    [0.58, "#ffffff00"],
    [1, "#73583110"],
  ] as const)
    shade.addColorStop(at, color);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = "#151820";
  await drawSeal(ctx, art).catch(() => undefined);
  ctx.save();
  ctx.translate(70, 72);
  ctx.scale(0.42, 0.42);
  for (const block of typeBlocks) ctx.fill(new Path2D(block), "evenodd");
  ctx.translate(nibOffset, 0);
  ctx.fill(new Path2D(leanNib));
  ctx.restore();
  ctx.font = sub;
  ctx.textAlign = "right";
  ctx.fillText(heading.toUpperCase(), 850, 118, 485);
  ctx.textAlign = "left";
  if (official) {
    ctx.fillStyle = "#97331a4d";
    ctx.fillRect(38, 0, 2, sheet.height);
    ctx.fillStyle = "#151820";
    ctx.fillRect(70, stamp - 14, 940, 1);
    ctx.fillRect(70, stamp + 100, 940, 1);
  }
  ctx.fillRect(70, 182, 940, official ? 2 : 5);
  ctx.fillRect(70, 193, 940, 2);
  groups.forEach((v, i) => ctx.fillText(v, 70, 244 + i * 42));
  ctx.font = display;
  headline.forEach((v, i) => ctx.fillText(v, 70, base + step - 12 + i * step));
  ctx.save();
  ctx.translate(68, stamp);
  if (!official) ctx.rotate(-0.021);

  ctx.font = '750 44px "Geist Variable", sans-serif';
  const result = outcome + "   /   " + tally;
  const width = Math.min(930, ctx.measureText(result).width + 50);
  ctx.globalCompositeOperation = "multiply";
  if (official) {
    ctx.fillStyle = "#151820";
    ctx.font = '600 42px "Newsreader",serif';
    ctx.fillText(tally, 0, 62, 605);
    ctx.translate(650, 8);
    ctx.rotate(-0.05);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ctx.fillStyle = passed ? "#224e68" : "#893527";
    ctx.strokeRect(0, 0, 274, 78);
    ctx.lineWidth = 1;
    ctx.strokeRect(5, 5, 264, 68);
    ctx.font = '700 38px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(outcome.toUpperCase(), 137, 52, 248);
  } else {
    ctx.fillStyle = "#ffda45";
    ctx.fillRect(0, 0, width, 94);
    ctx.fillStyle = "#151820";
    ctx.fillText(result, 25, 62, 880);
  }
  ctx.restore();
  ctx.font = '500 24px "Geist Variable", sans-serif';
  ctx.fillText(footer, 70, stamp + 150, 930);
  return sheet.toDataURL("image/png");
}

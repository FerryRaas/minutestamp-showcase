import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { svgDataUri } from "@/lib/certificate/ornament";
import { setParagraph, type SetParagraph } from "@/lib/certificate/text/layout";
import { parseTokens } from "@/lib/certificate/tokens";

// A proof sheet for the text setter, served by the development route /api/dev/text: Arabic,
// Arabic inside English, Latin inside Arabic, and Latin Extended names, drawn through
// next/og exactly as a certificate will be; Chinese and Japanese too, from fonts
// in slices, in their own forms, their lines broken with no spaces, and a Japanese name inside
// English. Development and Preview only.

const WIDTH = 1200;
const NBSP = " ";

export async function renderTextSample(): Promise<ArrayBuffer> {
  const tokens = parseTokens(await readFile(join(process.cwd(), "design", "tokens.css"), "utf8"));
  const ink = tokens["cert-classic-ink"];
  const dim = tokens["cert-classic-dim"];
  const accent = tokens["cert-classic-accent"];

  const blocks: SetParagraph[] = await Promise.all([
    setParagraph({
      typeface: "serif", size: 40, direction: "ltr", color: ink, maxWidth: 960, align: "center",
      spans: [{ text: "This entry records that " }, { text: "ليلى الحداد", weight: "bold", color: accent }, { text: " claimed minute 09:41 of 14 March 2027, the 582nd of that day’s 1440 minutes." }],
    }),
    setParagraph({
      typeface: "serif", size: 34, direction: "ltr", color: dim, maxWidth: 960, align: "center",
      spans: [{ text: "Łukasz Żółć · Zoë Brontë · Şeyma Güneş · Ngô Bảo Châu" }],
    }),
    setParagraph({
      typeface: "arabic-serif", size: 44, direction: "rtl", color: ink, maxWidth: 960, align: "center", lineHeight: 1.6,
      spans: [
        { text: `يُثبت هذا القيد تسجيل الدقيقة${NBSP}09:41 من يوم 14${NBSP}مارس${NBSP}2027 باسم ` },
        { text: "Laila Haddad", weight: "bold", color: accent },
        { text: `، وهي الدقيقة 582 من دقائق ذلك اليوم البالغة${NBSP}1440.` },
      ],
    }),
    setParagraph({ typeface: "arabic-sans", size: 24, direction: "rtl", color: dim, maxWidth: 960, align: "center", spans: [{ text: "رقم القيد · MS-000342" }] }),
    setParagraph({ typeface: "mono", size: 36, direction: "rtl", color: dim, maxWidth: 960, align: "center", spans: [{ text: "#582 من 1440" }] }),
    setParagraph({
      typeface: "serif", size: 40, direction: "ltr", color: ink, maxWidth: 960, align: "center", han: "zh",
      spans: [
        { text: `本记录证明，` },
        { text: "李娜", weight: "bold", color: accent },
        { text: `登记了${NBSP}2027${NBSP}年${NBSP}3${NBSP}月${NBSP}14${NBSP}日的${NBSP}09:41${NBSP}这一分钟，即当天${NBSP}1440${NBSP}分钟中的第${NBSP}582${NBSP}分钟。` },
      ],
    }),
    setParagraph({
      typeface: "serif", size: 40, direction: "ltr", color: ink, maxWidth: 960, align: "center", han: "ja",
      spans: [
        { text: "この記録は、" },
        { text: "山田はなこ", weight: "bold", color: accent },
        { text: "が2027年3月14日の09:41を登録したことを証します。その日の1440分のうち582番目の1分です。" },
      ],
    }),
    setParagraph({
      typeface: "serif", size: 40, direction: "ltr", color: ink, maxWidth: 960, align: "center", han: "ja",
      spans: [{ text: "This entry records that " }, { text: "𠮷田 花子", weight: "bold", color: accent }, { text: " claimed minute 09:41 of 14 March 2027." }],
    }),
    setParagraph({ typeface: "sans", size: 24, direction: "ltr", color: dim, maxWidth: 960, align: "center", spans: [{ text: "登记编号 · MS-000342" }] }),
    setParagraph({ typeface: "sans", size: 24, direction: "ltr", color: dim, maxWidth: 960, align: "center", han: "ja", spans: [{ text: "登録番号 · MS-000342" }] }),
  ]);

  const height = 80 + blocks.reduce((sum, block) => sum + block.height + 40, 0);
  const response = new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, paddingTop: 60, width: WIDTH, height, background: tokens["cert-classic-bg"] }}>
        {blocks.map((block, index) => (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements
          <img key={index} src={svgDataUri(block.svg)} width={block.width} height={block.height} alt="" />
        ))}
      </div>
    ),
    { width: WIDTH, height },
  );
  return response.arrayBuffer();
}

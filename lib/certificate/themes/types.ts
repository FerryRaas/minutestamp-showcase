/** A theme's colours, all read from design/tokens.css. */
export type Palette = {
  readonly bg: string;
  readonly ink: string;
  readonly dim: string;
  readonly accent: string;
  readonly faint: string;
  readonly grid: string;
  /**
   * Colours a design stripes its band with, rather than draws text in: a national day's
   * flag colours, from the generated design/flag-colours.css.
   */
  readonly stripes?: readonly string[];
};

/** A theme's art, as SVG fragments in the coordinates of the certificate being drawn. */
export type ThemeDrawing = {
  /** The pattern between the frame's two rules; clipped to that band by the caller. */
  readonly band: (spec: {
    readonly width: number;
    readonly height: number;
    readonly inset: number;
    readonly band: number;
    readonly scale: number;
    readonly palette: Palette;
  }) => string;
  /** The medallion at the head of the certificate, centred on (cx, cy) within radius r. */
  readonly emblem: (spec: {
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
    readonly palette: Palette;
    readonly minuteIndex: number;
  }) => string;
};

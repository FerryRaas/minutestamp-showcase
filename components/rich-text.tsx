import { Fragment, type ReactNode } from "react";

// Words with a link or an emphasis inside them: the copy marks the piece as
// `<name>…</name>`, and the page says what each name becomes. So a sentence keeps its own
// order in each language, and its link can sit wherever that language puts it. Pieces do
// not nest.

const PIECE = /<(\w+)>(.*?)<\/\1>/g;

export type RichParts = Readonly<Record<string, (children: string) => ReactNode>>;

/** `template` with each marked piece set as `parts` says; a name with no part is left as its words. */
export function richText(template: string, parts: RichParts): ReactNode[] {
  const nodes: ReactNode[] = [];
  let at = 0;
  for (const match of template.matchAll(PIECE)) {
    const [whole, name, children] = match;
    if (match.index > at) nodes.push(template.slice(at, match.index));
    const part = parts[name];
    nodes.push(<Fragment key={match.index}>{part === undefined ? children : part(children)}</Fragment>);
    at = match.index + whole.length;
  }
  if (at < template.length) nodes.push(template.slice(at));
  return nodes;
}

/** The marks taken out: what a reader, or the banned-word test, reads. */
export function plainText(template: string): string {
  return template.replace(PIECE, "$2");
}

export function RichText({ text, parts }: { text: string; parts: RichParts }) {
  return <>{richText(text, parts)}</>;
}

import {
  BlockquoteFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnderlineFeature,
  UnorderedListFeature,
  UploadFeature,
  convertMarkdownToLexical,
  editorConfigFactory,
  lexicalEditor,
} from "@payloadcms/richtext-lexical";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import type { SanitizedConfig } from "payload";
import { MEDIA } from "./options";

/**
 * One editor for every long text: posts, a member's About letter and project details. Subheadings,
 * bold, italic, underline, links, lists, quotes, dividers and pictures from the media library, with a
 * toolbar above the text and another on selection. Shift+Enter makes a line break inside a paragraph,
 * which is how a poem keeps its lines; an empty line (Enter) starts a new stanza.
 */
export const bodyFeatures = () => [
  ParagraphFeature(),
  HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
  BoldFeature(),
  ItalicFeature(),
  UnderlineFeature(),
  LinkFeature(),
  UnorderedListFeature(),
  OrderedListFeature(),
  BlockquoteFeature(),
  HorizontalRuleFeature(),
  UploadFeature({ collections: { [MEDIA]: { fields: [] } } }),
  FixedToolbarFeature(),
  InlineToolbarFeature(),
];

export const bodyEditor = () => lexicalEditor({ features: bodyFeatures });

let editor: ReturnType<typeof editorConfigFactory.fromFeatures> | undefined;

/**
 * Markdown as the editor's rich text (Lexical JSON). Used for the built-in content files and for AI
 * agents, which write Markdown. Needs the Payload config, not the database.
 *
 * With `lines` (poems), a single newline inside a paragraph is kept as a line break; otherwise
 * Markdown folds it into a space, as prose should.
 */
export async function markdownToBody(config: SanitizedConfig, markdown: string, { lines = false } = {}): Promise<SerializedEditorState> {
  editor ??= editorConfigFactory.fromFeatures({ config, features: bodyFeatures });
  const state = convertMarkdownToLexical({ editorConfig: await editor, markdown: lines ? markBreaks(markdown) : markdown }) as unknown as SerializedEditorState;
  return lines ? keepLineBreaks(state) : state;
}

type Node = { type: string; text?: string; children?: Node[]; [k: string]: unknown };

/** Stands in for a line break while the Markdown is converted (the converter folds "\n" into a space). */
const BR = " ";

/** Joins the lines of each plain paragraph with BR. Lists, headings, quotes, code and tables are left alone. */
function markBreaks(markdown: string): string {
  const block = /^\s*([-*+]\s|\d+[.)]\s|#|>|```|\||---|\*\*\*)/;
  return markdown
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((para) => {
      const lines = para.split("\n");
      return lines.length > 1 && !lines.some((l) => block.test(l)) ? lines.map((l) => l.replace(/\s+$/, "")).join(BR) : para;
    })
    .join("\n\n");
}

/** Splits text nodes on BR and puts a linebreak node between the pieces. */
function keepLineBreaks(state: SerializedEditorState): SerializedEditorState {
  const walk = (n: Node): Node => {
    if (!n.children) return n;
    const children: Node[] = [];
    for (const c of n.children) {
      if (c.type === "text" && typeof c.text === "string" && c.text.includes(BR)) {
        c.text.split(BR).forEach((part, i) => {
          if (i > 0) children.push({ type: "linebreak", version: 1 });
          if (part) children.push({ ...c, text: part });
        });
      } else children.push(walk(c));
    }
    return { ...n, children };
  };
  return { ...state, root: walk(state.root as unknown as Node) as never };
}

/** True when a rich text holds any words or pictures (a cleared editor keeps one empty paragraph). */
export function hasWords(s: SerializedEditorState | null | undefined): boolean {
  return Boolean(
    (s?.root?.children as Node[] | undefined)?.some((n) => n.type !== "paragraph" || (n.children?.length ?? 0) > 0),
  );
}

/** Words in a rich text, for reading times. */
export function wordCount(s: SerializedEditorState | null | undefined): number {
  let words = 0;
  const walk = (n: Node) => {
    if (n.type === "text" && typeof n.text === "string") words += n.text.split(/\s+/).filter(Boolean).length;
    n.children?.forEach(walk);
  };
  if (s?.root) walk(s.root as unknown as Node);
  return words;
}

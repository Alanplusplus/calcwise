/**
 * The "snapshot" of a calculator that the AI analysis reads: every input with its label and value,
 * plus the result text the visitor sees on screen.
 *
 * It is read straight from the calculator's DOM, so all calculators are covered without touching
 * their code, and the visitor can preview exactly what would be sent. The reader runs in the
 * browser only; the types and limits are shared with the API route.
 */

export interface AiField {
  label: string;
  value: string;
}

export interface AiSnapshot {
  fields: AiField[];
  results: string;
}

export const SNAPSHOT_LIMITS = {
  maxFields: 60,
  maxLabel: 80,
  maxValue: 80,
  maxResults: 5000,
  /** Rows kept from each results table (amortization schedules can run to hundreds of rows). */
  maxTableRows: 14,
} as const;

const SKIP_TAGS = new Set([
  "INPUT",
  "SELECT",
  "TEXTAREA",
  "OPTION",
  "BUTTON",
  "SCRIPT",
  "STYLE",
  "SVG",
  "LABEL",
  "NOSCRIPT",
  "CANVAS",
  "IFRAME",
]);

const BLOCK_TAGS = new Set([
  "DIV",
  "P",
  "LI",
  "UL",
  "OL",
  "DL",
  "DT",
  "DD",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "SECTION",
  "ARTICLE",
  "HEADER",
  "FOOTER",
  "FIGURE",
  "FIGCAPTION",
  "TABLE",
  "TR",
]);

const IGNORED_INPUT_TYPES = new Set(["hidden", "button", "submit", "reset", "file", "image"]);

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function labelFor(el: Control, root: HTMLElement): string {
  if (el.id) {
    const byFor = root.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (byFor) return clean(byFor.textContent);
  }
  const wrapping = el.closest("label");
  if (wrapping) {
    const text = clean(wrapping.textContent);
    if (text) return text;
  }
  const aria = clean(el.getAttribute("aria-label"));
  if (aria) return aria;
  const sibling = el.parentElement?.parentElement?.querySelector("label");
  if (sibling) return clean(sibling.textContent);
  return clean(el.getAttribute("placeholder")) || clean(el.getAttribute("name"));
}

/** Text of the prefix / suffix spans that InputField draws next to a number input (for example "$" or "%"). */
function affixes(el: Control): { prefix: string; suffix: string } {
  if (!(el instanceof HTMLInputElement)) return { prefix: "", suffix: "" };
  const spans = Array.from(el.parentElement?.children ?? []).filter(
    (node) => node.tagName === "SPAN" && !node.querySelector("input, select"),
  );
  let prefix = "";
  let suffix = "";
  for (const span of spans) {
    const text = clean(span.textContent);
    if (!text) continue;
    if (span.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) prefix = text;
    else suffix = text;
  }
  return { prefix, suffix };
}

function readFields(root: HTMLElement): AiField[] {
  const fields: AiField[] = [];
  const seen = new Map<string, number>();

  root.querySelectorAll<Control>("input, select, textarea").forEach((el) => {
    if (fields.length >= SNAPSHOT_LIMITS.maxFields) return;
    if (el instanceof HTMLInputElement && IGNORED_INPUT_TYPES.has(el.type)) return;

    let label = clip(labelFor(el, root) || "Input", SNAPSHOT_LIMITS.maxLabel);
    let value: string;

    if (el instanceof HTMLSelectElement) {
      value = clean(el.selectedOptions[0]?.textContent) || el.value;
    } else if (el instanceof HTMLInputElement && el.type === "checkbox") {
      value = el.checked ? "yes" : "no";
    } else if (el instanceof HTMLInputElement && el.type === "radio") {
      if (!el.checked) return;
      value = clean(el.value) || "selected";
    } else {
      const { prefix, suffix } = affixes(el);
      const raw = clean(el.value);
      value = raw ? `${prefix}${raw}${suffix ? ` ${suffix}` : ""}` : "(blank)";
    }

    const count = (seen.get(label) ?? 0) + 1;
    seen.set(label, count);
    if (count > 1) label = `${label} (#${count})`;

    fields.push({ label, value: clip(value, SNAPSHOT_LIMITS.maxValue) });
  });

  return fields;
}

/** The "$" / "%" / "years" spans InputField draws beside an input: already captured with the field, noise in the results. */
function isAffix(el: Element): boolean {
  return el.tagName === "SPAN" && !!el.parentElement?.querySelector(":scope > input, :scope > select");
}

/** The small help line InputField prints under an input: it repeats the label, so it adds nothing to the results. */
function isHelpText(el: Element): boolean {
  return el.tagName === "P" && !!el.previousElementSibling?.querySelector(":scope > input, :scope > select");
}

function isRendered(el: Element): boolean {
  return !(el instanceof HTMLElement && el.hidden) && el.getClientRects().length > 0;
}

function tableText(table: HTMLTableElement): string {
  const rows = Array.from(table.querySelectorAll("tr")).filter(isRendered);
  const lines = rows.slice(0, SNAPSHOT_LIMITS.maxTableRows).map((row) =>
    Array.from(row.querySelectorAll("th, td"))
      .map((cell) => clean(cell.textContent))
      .join(" | "),
  );
  if (rows.length > SNAPSHOT_LIMITS.maxTableRows) {
    lines.push(`(${rows.length - SNAPSHOT_LIMITS.maxTableRows} more rows not shown)`);
  }
  return lines.join("\n");
}

function walk(node: Node, out: string[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = clean(node.textContent);
    if (text) out.push(text, " ");
    return;
  }
  if (!(node instanceof Element)) return;
  if (SKIP_TAGS.has(node.tagName.toUpperCase()) || isAffix(node) || isHelpText(node) || !isRendered(node)) return;

  if (node instanceof HTMLTableElement) {
    out.push("\n", tableText(node), "\n");
    return;
  }

  const block = BLOCK_TAGS.has(node.tagName);
  if (block) out.push("\n");
  node.childNodes.forEach((child) => walk(child, out));
  if (block) out.push("\n");
}

function readResults(root: HTMLElement): string {
  const out: string[] = [];
  walk(root, out);
  const text = out
    .join("")
    .split("\n")
    .map((line) => clean(line))
    .filter(Boolean)
    .join("\n");
  return clip(text, SNAPSHOT_LIMITS.maxResults);
}

/** Read the visible inputs and results from a calculator widget. Browser only. */
export function readSnapshot(widget: HTMLElement): AiSnapshot {
  return { fields: readFields(widget), results: readResults(widget) };
}

/** Plain-text rendering of a snapshot, used for the "what gets sent" preview. */
export function snapshotPreview(snapshot: AiSnapshot): string {
  const inputs = snapshot.fields.map((f) => `${f.label}: ${f.value}`).join("\n");
  return `Inputs\n${inputs || "(none found)"}\n\nResults on screen\n${snapshot.results || "(none found)"}`;
}

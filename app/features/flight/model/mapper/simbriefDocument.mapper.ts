export function ofpHtml(content: string): string {
  return content
    .replace(/\\n/g, "<br />")
    .replace(/\\toHuman/g, "&nbsp;&nbsp;&nbsp;&nbsp;")
    .replace(/\\r/g, "");
}

export function runwayAnalysisHtml(text: string): string {
  return text.replaceAll(" ", "&nbsp;").replaceAll("\n", "<br />");
}

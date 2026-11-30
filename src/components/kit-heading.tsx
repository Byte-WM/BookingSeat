// A hero headline the design kit animates. motion.js splits the h1 into word spans for the entrance, which can
// happen before React hydrates a streamed hero; text set through dangerouslySetInnerHTML is not compared during
// hydration, so the kit's spans don't cause a mismatch. The text is always escaped here.
export function KitHeading({ id, text }: { id: string; text: string }) {
  return <h1 id={id} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: escapeHtml(text) }} />;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

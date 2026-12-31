export const graphemes = new Intl.Segmenter();

export function issueTitle(title: string) {
  const cutoff = Array.from(graphemes.segment(title))[120];
  return cutoff ? title.slice(0, cutoff.index).trimEnd() + "…" : title;
}

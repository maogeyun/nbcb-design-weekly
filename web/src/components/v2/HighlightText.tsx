import { splitHighlight } from '@/lib/search-highlight';

export function HighlightText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const parts = splitHighlight(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.hit ? (
          <mark className="v2-search-hit" key={`${part.text}-${index}`}>
            {part.text}
          </mark>
        ) : (
          <span key={`${part.text}-${index}`}>{part.text}</span>
        ),
      )}
    </>
  );
}

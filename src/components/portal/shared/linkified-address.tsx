import { ExternalLink } from "lucide-react";

export function LinkifiedAddress({ address }: { address: string }) {
  const segments = address.split(/(https?:\/\/[^\s]+)/gi);

  return (
    <span className="whitespace-pre-line">
      {segments.map((segment, index) => {
        if (!/^https?:\/\//i.test(segment)) {
          return segment;
        }

        const match = segment.match(/^(https?:\/\/.*?)([.,;!?)]+)?$/i);
        const href = match?.[1] ?? segment;
        const trailingText = match?.[2] ?? "";

        return (
          <span key={`${index}-${segment}`} className="inline-flex max-w-full items-baseline gap-1">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-accent underline underline-offset-2"
            >
              {href}
            </a>
            <ExternalLink
              aria-hidden="true"
              className="h-3 w-3 shrink-0 text-muted"
            />
            {trailingText}
          </span>
        );
      })}
    </span>
  );
}

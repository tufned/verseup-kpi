import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import type { BlogBlock } from "~/entities/blog";
import { headingId } from "../utils";

interface ArticleBodyProps {
  blocks: BlogBlock[];
}

const proseTextClass = "text-[color-mix(in_oklab,var(--foreground)_88%,transparent)]";
const listItemClass = `relative mt-[0.6rem] pl-7 ${proseTextClass}`;

export function ArticleBody({ blocks }: ArticleBodyProps) {
  let h2Index = 0;
  return (
    <div className="flex flex-col gap-[1.4em] text-[1.0625rem] leading-[1.7] text-foreground">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "lead":
            return (
              <p
                key={index}
                className="mb-4 text-[1.375rem] leading-[1.45] font-medium text-primary first-letter:float-left first-letter:pr-3 first-letter:pt-[0.35rem] first-letter:text-[4.6rem] first-letter:leading-[0.85] first-letter:font-semibold first-letter:italic first-letter:font-['Shantell_Sans'] first-letter:text-primary"
              >
                {block.text}
              </p>
            );
          case "h2": {
            h2Index += 1;
            return (
              <h2
                key={index}
                id={headingId(block.text, h2Index)}
                className="relative mt-8 mb-[0.4rem] pt-[1.4rem] text-[clamp(1.4rem,2.5vw,1.85rem)] leading-[1.15] font-semibold text-primary"
              >
                <AccentHeadline text={block.text} />
              </h2>
            );
          }
          case "h3":
            return (
              <h3 key={index} className="mt-6 text-lg font-semibold text-primary">
                {block.text}
              </h3>
            );
          case "p":
            return (
              <p key={index} className={proseTextClass}>
                {block.text}
              </p>
            );
          case "ul":
            return (
              <ul key={index} className="list-none pl-0">
                {block.items.map((item, i) => (
                  <li
                    key={i}
                    className={`${listItemClass} before:absolute before:left-1 before:top-[0.7em] before:size-[0.45rem] before:rounded-full before:bg-primary before:content-['']`}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={index} className="list-none pl-0">
                {block.items.map((item, i) => (
                  <li key={i} className={listItemClass}>
                    <span className="absolute top-[0.05em] left-0 text-xs font-bold tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {item}
                  </li>
                ))}
              </ol>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="border-l-2 border-primary py-[0.4rem] pr-0 pl-6 font-['Shantell_Sans'] text-2xl leading-tight font-medium text-primary italic"
              >
                <span>{block.text}</span>
                {block.cite && (
                  <cite className="mt-[0.85rem] block font-['Inter'] text-xs font-semibold not-italic uppercase text-text-secondary">
                    {block.cite}
                  </cite>
                )}
              </blockquote>
            );
          case "callout":
            return (
              <aside
                key={index}
                className="relative rounded-[1.25rem] bg-accent-secondary-color/12 px-[1.6rem] py-[1.4rem] [corner-shape:superellipse(1.25)]"
              >
                <p className="m-0 text-base font-medium leading-[1.55] text-accent-secondary-color">
                  {block.text}
                </p>
              </aside>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

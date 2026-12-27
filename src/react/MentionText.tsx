import { MENTION, mentionedTask } from "./taskMentions";

// Plain text with its task mentions turned into links.
export default function MentionText({ text, onOpenTask }: { text: string; onOpenTask: (task: string) => void }) {
  // Splitting on the pattern puts the mentions at the odd places.
  return text.split(MENTION).map((part, i) =>
    i % 2 === 0 ? (
      part
    ) : (
      <a
        key={i}
        href={`#task/${mentionedTask(part)}`}
        className="text-accent-400 underline"
        onClick={(event) => {
          // Leaves Ctrl+click and the like to the browser.
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onOpenTask(mentionedTask(part));
        }}
      >
        {part}
      </a>
    ),
  );
}

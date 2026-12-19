import { Extension } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// "#KIT-7" mentions the task KIT-7. A # inside a word or after a /, as in a web address, does not.
// The brackets keep the whole mention when text is split on it.
export const MENTION = /(?<![\w#/])(#[A-Za-z][A-Za-z0-9]{1,9}-\d+)\b/g;

export const mentionedTask = (mention: string) => mention.slice(1).toUpperCase(); // "KIT-7"

// Shows mentions in the editor as links. The text itself is left as it was typed.
export const TaskMentions = Extension.create({
  name: "taskMentions",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations({ doc }) {
            const links: Decoration[] = [];
            doc.descendants((node, position) => {
              if (node.type.spec.code) return false; // leave code blocks alone
              for (const match of node.text?.matchAll(MENTION) ?? []) {
                const task = mentionedTask(match[0]);
                const from = position + match.index;
                links.push(
                  Decoration.inline(from, from + match[0].length, {
                    nodeName: "a",
                    href: `#task/${task}`,
                    "data-task": task,
                    title: `Open ${task}`,
                  }),
                );
              }
              return true;
            });
            return DecorationSet.create(doc, links);
          },
        },
      }),
    ];
  },
});

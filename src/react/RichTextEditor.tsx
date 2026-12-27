import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useId, useRef, useState } from "react";
import { TaskMentions } from "./taskMentions";
import { uploadImage } from "./uploadImage";
import { TYPED_MENTION, useMentionPopup } from "./useMentionPopup";

type Props = {
  label: string;
  value: string; // Markdown
  onChange: (value: string) => void;
  className?: string; // the height of the writing area
  projectId?: number; // limits the tasks offered after a #
  onOpenTask?: (task: string) => void; // for a clicked mention; a new tab if missing
};

// The toolbar: what each button shows, its name, the mark or block it turns on, and how.
const TOOLS: [string, string, string, Record<string, unknown>, (editor: Editor) => void][] = [
  ["B", "Bold", "bold", {}, (e) => e.chain().focus().toggleBold().run()],
  ["I", "Italic", "italic", {}, (e) => e.chain().focus().toggleItalic().run()],
  ["S", "Strikethrough", "strike", {}, (e) => e.chain().focus().toggleStrike().run()],
  ["H", "Heading", "heading", { level: 3 }, (e) => e.chain().focus().toggleHeading({ level: 3 }).run()],
  ["• List", "Bulleted list", "bulletList", {}, (e) => e.chain().focus().toggleBulletList().run()],
  ["1. List", "Numbered list", "orderedList", {}, (e) => e.chain().focus().toggleOrderedList().run()],
  ["Quote", "Quote", "blockquote", {}, (e) => e.chain().focus().toggleBlockquote().run()],
  ["Code", "Code block", "codeBlock", {}, (e) => e.chain().focus().toggleCodeBlock().run()],
];

// A text box with formatting. The text is kept as Markdown, so it stays readable and searchable,
// and descriptions written as plain text still open.
export default function RichTextEditor({ label, value, onChange, className = "", onOpenTask, projectId }: Props) {
  const labelId = useId();
  const current = useRef(value); // what the editor holds, to tell outside changes from typing
  const change = useRef(onChange);
  change.current = onChange;
  const openTask = useRef(onOpenTask);
  openTask.current = onOpenTask;
  const mentionKeys = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const [uploading, setUploading] = useState(0); // images still on their way
  const [error, setError] = useState("");
  const editorRef = useRef<Editor | null>(null); // for the paste handler below

  // Saves each image, then puts it where the cursor is.
  async function addImages(files: File[]) {
    setError("");
    for (const file of files) {
      setUploading((count) => count + 1);
      try {
        const src = await uploadImage(file);
        const target = editorRef.current;
        // The empty paragraph puts the cursor after the image, ready for more.
        if (target && !target.isDestroyed) {
          target.chain().focus().insertContent([{ type: "image", attrs: { src } }, { type: "paragraph" }]).run();
        }
      } catch (problem) {
        setError(`Could not add the image. ${problem instanceof Error ? problem.message : ""}`);
      }
      setUploading((count) => count - 1);
    }
  }

  // True if these were images, so the usual pasting or dropping should not happen.
  function takeImages(data: DataTransfer | null) {
    const files = [...(data?.files ?? [])].filter((file) => file.type.startsWith("image/"));
    // Some programs add a picture of copied text. The text is what was wanted.
    if (files.length === 0 || data?.getData("text/plain")) return false;
    void addImages(files);
    return true;
  }

  const editor = useEditor({
    // breaks: a single new line stays a new line, as it did in a plain text box.
    extensions: [StarterKit, Image, TaskMentions, Markdown.configure({ markedOptions: { breaks: true } })],
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", "aria-labelledby": labelId },
      handleClick: (_view, _position, event) => {
        const task = (event.target as Element).closest("[data-task]")?.getAttribute("data-task");
        if (!task) return false;
        event.preventDefault();
        const newTab = event.ctrlKey || event.metaKey || !openTask.current;
        if (newTab) window.open(`#task/${task}`, "_blank");
        else openTask.current?.(task);
        return true;
      },
      handleKeyDown: (_view, event) => mentionKeys.current(event),
      handlePaste: (_view, event) => takeImages(event.clipboardData),
      handleDrop: (_view, event) => takeImages(event.dataTransfer),
    },
    onUpdate: ({ editor }) => {
      current.current = editor.isEmpty ? "" : editor.getMarkdown();
      change.current(current.current);
    },
  });

  editorRef.current = editor;

  // Shows a value set from outside, such as a chosen template.
  useEffect(() => {
    if (!editor || value === current.current) return;
    current.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  const active = useEditorState({
    editor,
    selector: ({ editor }) => TOOLS.map(([, , name, options]) => editor?.isActive(name, options) ?? false),
  });

  // The mention being typed, if any.
  const query = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor?.isFocused || !editor.state.selection.empty) return null;
      if (editor.isActive("code") || editor.isActive("codeBlock")) return null;
      const { $from, from } = editor.state.selection;
      const match = TYPED_MENTION.exec($from.parent.textBetween(0, $from.parentOffset, undefined, " "));
      if (!match) return null;
      const start = from - match[0].length;
      const { left, bottom } = editor.view.coordsAtPos(start);
      return { text: match[1], from: start, left, top: bottom };
    },
  });
  const mentions = useMentionPopup(query, projectId, (ref, from) => {
    if (!editor) return;
    const to = editor.state.selection.from;
    editor.chain().focus().insertContentAt({ from, to }, { type: "text", text: `#${ref} ` }).run();
  });
  mentionKeys.current = mentions.onKeyDown;

  return (
    <div className="text-sm">
      <span id={labelId} className="font-medium" onClick={() => editor?.commands.focus()}>
        {label}
      </span>
      <div className="mt-1 overflow-hidden rounded-md border border-gray-300 bg-gray-50 focus-within:border-accent-500">
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap gap-1 border-b border-gray-200 p-1">
          {TOOLS.map(([text, name, , , run], i) => (
            <button
              key={name}
              type="button"
              className={`min-w-8 rounded-md px-2 py-1 ${active?.[i] ? "bg-accent-100" : "text-gray-600 hover:bg-gray-100"}`}
              aria-label={name}
              aria-pressed={active?.[i] ?? false}
              title={name}
              onClick={() => editor && run(editor)}
            >
              {text}
            </button>
          ))}
        </div>
        <EditorContent editor={editor} className={`rich-text overflow-y-auto ${className}`} />
      </div>
      {mentions.popup}
      {uploading > 0 && (
        <p role="status" className="mt-1 text-gray-500">
          Adding image...
        </p>
      )}
      {error && <p className="mt-1 text-red-400">{error}</p>}
    </div>
  );
}

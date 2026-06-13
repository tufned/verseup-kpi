import {
  CheckListIcon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  LeftToRightBlockQuoteIcon,
  Link01Icon,
  MinusSignIcon,
  QuoteDownIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon
} from "@hugeicons/core-free-icons";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { EditorContent, type Editor, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { getLocale } from "~/paraglide/runtime";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { LinkBookmark } from "../lib/link-bookmark-node";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

const EMPTY_EDITOR_HTML = "<p></p>";
const DOUBLE_QUOTE_CHARACTER = String.fromCharCode(34);
const RICH_NOTE_HTML_PATTERN =
  /^\s*<(p|h[1-6]|ul|ol|li|blockquote|pre|hr|br|a|strong|em|u|s|code)(\s|>|\/)/i;

type EditorIcon = ComponentProps<typeof Icon>["icon"];

interface SimpleNoteEditorProps {
  value: string;
  placeholder: string;
  onChange?: (value: string) => void;
  isSaving?: boolean;
  editable?: boolean;
  decorateLinks?: boolean;
  containerClassName?: string;
  editorClassName?: string;
  minHeightClassName?: string;
}

interface ToolbarButtonProps {
  icon: EditorIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll(DOUBLE_QUOTE_CHARACTER, "&quot;")
    .replaceAll("'", "&#039;");
}

function textToEditorHtml(value: string): string {
  const blocks = value.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const html = blocks
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br>")}</p>`)
    .join("");

  return html || EMPTY_EDITOR_HTML;
}

function noteValueToEditorHtml(value: string): string {
  if (!value.trim()) return EMPTY_EDITOR_HTML;
  if (RICH_NOTE_HTML_PATTERN.test(value)) return value;

  return textToEditorHtml(value);
}

function noteValueToPlainText(value: string): string {
  if (!RICH_NOTE_HTML_PATTERN.test(value)) return value;

  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h[1-6]|li|blockquote|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getEditorValue(editor: Editor): string {
  return editor.isEmpty ? "" : editor.getHTML();
}

function normalizeHref(value: string): string {
  const trimmed = value.trim();
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;

  return `https://${trimmed}`;
}

function ToolbarSeparator() {
  return <span className="mx-1 h-4 w-px bg-text-secondary" aria-hidden />;
}

function ToolbarButton({
  icon,
  label,
  active = false,
  disabled = false,
  onClick
}: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClick}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-[12px] text-white transition-colors hover:bg-popup-muted disabled:pointer-events-none disabled:opacity-35",
            active && "bg-accent/12 text-accent"
          )}
        >
          <Icon icon={icon} size={18} />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function SimpleEditorToolbar({
  editor,
  locale,
  decorateLinks
}: {
  editor: Editor;
  locale: "en" | "uk";
  decorateLinks: boolean;
}) {
  const isUk = locale === "uk";

  function setLink(): void {
    if (typeof window === "undefined") return;

    if (decorateLinks) {
      const nextHref = window.prompt(isUk ? "Посилання" : "Link", "");

      if (nextHref === null || !nextHref.trim()) return;

      editor
        .chain()
        .focus()
        .setLinkBookmark({ href: normalizeHref(nextHref) })
        .run();
      return;
    }

    const previousHref = editor.getAttributes("link").href as string | undefined;
    const nextHref = window.prompt(isUk ? "Посилання" : "Link", previousHref ?? "");

    if (nextHref === null) return;

    if (!nextHref.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: normalizeHref(nextHref) })
      .run();
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex max-w-full w-fit mb-2 flex-wrap items-center gap-0.5 rounded-3xl corner-superellipse/1.125 bg-popup-background px-2 py-1.5 shadow-md backdrop-blur-md">
        <ToolbarButton
          icon={Heading01Icon}
          label={isUk ? "Заголовок 1" : "Heading 1"}
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        />
        <ToolbarButton
          icon={Heading02Icon}
          label={isUk ? "Заголовок 2" : "Heading 2"}
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        />
        <ToolbarButton
          icon={Heading03Icon}
          label={isUk ? "Заголовок 3" : "Heading 3"}
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        />

        <ToolbarSeparator />

        <ToolbarButton
          icon={TextBoldIcon}
          label={isUk ? "Жирний" : "Bold"}
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          icon={TextItalicIcon}
          label={isUk ? "Курсив" : "Italic"}
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          icon={TextUnderlineIcon}
          label={isUk ? "Підкреслений" : "Underline"}
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <ToolbarButton
          icon={TextStrikethroughIcon}
          label={isUk ? "Закреслений" : "Strikethrough"}
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />
        <ToolbarButton
          icon={Link01Icon}
          label={isUk ? "Посилання" : "Link"}
          active={editor.isActive(decorateLinks ? "linkBookmark" : "link")}
          onClick={setLink}
        />

        <ToolbarSeparator />

        <ToolbarButton
          icon={CheckListIcon}
          label={isUk ? "Чекліст" : "Checklist"}
          active={editor.isActive("taskList")}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        />
        <ToolbarButton
          icon={LeftToRightBlockQuoteIcon}
          label={isUk ? "Цитата" : "Quote"}
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          icon={MinusSignIcon}
          label={isUk ? "Розділювач" : "Divider"}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />
        <ToolbarButton
          icon={QuoteDownIcon}
          label={isUk ? "Блок коду" : "Code block"}
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        />
      </div>
    </TooltipProvider>
  );
}

export function SimpleNoteEditor({
  value,
  placeholder,
  onChange,
  isSaving = false,
  editable = true,
  decorateLinks = false,
  containerClassName,
  editorClassName,
  minHeightClassName = "min-h-[220px]"
}: SimpleNoteEditorProps) {
  const locale = getLocale();
  const [isFocused, setIsFocused] = useState(false);
  const [isToolbarVisible, setIsToolbarVisible] = useState(false);
  const initialContentRef = useRef(noteValueToEditorHtml(value));
  const lastEmittedValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const placeholderRef = useRef(placeholder);
  const localeRef = useRef(locale);
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3]
        },
        link: false
      }),
      // Decorated editors render links as Notion-style bookmark chips (an inline
      // atom node), while plain editors keep ordinary inline link marks.
      decorateLinks
        ? LinkBookmark
        : Link.configure({
            autolink: true,
            defaultProtocol: "https",
            openOnClick: true,
            HTMLAttributes: {
              class: "simple-note-link",
              rel: "noopener noreferrer",
              target: "_blank"
            }
          }),
      TaskList,
      TaskItem.configure({
        nested: true
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === "heading") {
            return localeRef.current === "uk" ? "Заголовок" : "Heading";
          }

          return placeholderRef.current;
        },
        includeChildren: true,
        showOnlyCurrent: false,
        showOnlyWhenEditable: false
      })
    ],
    [decorateLinks]
  );

  const editor = useEditor(
    {
      extensions,
      content: initialContentRef.current,
      editable,
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      editorProps: {
        attributes: {
          "aria-label": placeholder,
          class: "simple-note-prosemirror"
        }
      },
      onUpdate: ({ editor }) => {
        const nextValue = getEditorValue(editor);
        lastEmittedValueRef.current = nextValue;
        onChangeRef.current?.(nextValue);
      }
    },
    []
  );

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    placeholderRef.current = placeholder;
    localeRef.current = locale;

    if (editor) {
      editor.view.dom.setAttribute("aria-label", placeholder);
    }
  }, [editor, locale, placeholder]);

  useEffect(() => {
    if (!editor) return;

    editor.setEditable(editable, false);
  }, [editable, editor]);

  useEffect(() => {
    if (isFocused) {
      const timeout = window.setTimeout(() => setIsToolbarVisible(true), 100);

      return () => window.clearTimeout(timeout);
    }

    setIsToolbarVisible(false);
  }, [isFocused]);

  useEffect(() => {
    if (!editor) return;

    const handleFocus = () => setIsFocused(true);
    const handleBlur = () => setIsFocused(false);

    editor.on("focus", handleFocus);
    editor.on("blur", handleBlur);

    return () => {
      editor.off("focus", handleFocus);
      editor.off("blur", handleBlur);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor || value === lastEmittedValueRef.current) return;

    const nextContent = noteValueToEditorHtml(value);

    if (editor.getHTML() !== nextContent) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }

    lastEmittedValueRef.current = value;
  }, [editor, value]);

  if (!editor) {
    const fallbackText = noteValueToPlainText(value);

    return (
      <div className={cn("relative", containerClassName)}>
        <div
          className={cn(
            "simple-note-editor rounded-2xl bg-transparent px-0 py-2 text-primary",
            minHeightClassName,
            editorClassName
          )}
        >
          {fallbackText || <span className="text-text-tertiary!">{placeholder}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative", containerClassName)}>
      {editable && (
        <div
          className={cn(
            "sticky top-2 z-50 grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out",
            isToolbarVisible
              ? "mb-2 grid-rows-[1fr] opacity-100"
              : "pointer-events-none mb-0 grid-rows-[0fr] opacity-0"
          )}
        >
          <div className="overflow-hidden">
            <SimpleEditorToolbar editor={editor} locale={locale} decorateLinks={decorateLinks} />
          </div>
        </div>
      )}

      <EditorContent
        editor={editor}
        className={cn(
          "simple-note-editor rounded-2xl bg-transparent px-0 text-primary",
          minHeightClassName,
          !editable && "simple-note-editor-readonly",
          decorateLinks && "simple-note-editor-decorated",
          editorClassName
        )}
      />

      {isSaving && (
        <p className="absolute right-2 bottom-2 text-xs text-text-secondary">
          {locale === "uk" ? "Збереження..." : "Saving..."}
        </p>
      )}
    </div>
  );
}

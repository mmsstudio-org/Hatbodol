// HatBodol — Tiptap rich text editor, shared by blog, gallery,
// support instructions and settings rich fields.
// Toolbar: bold / italic / strike, font colour, H2 / H3, lists,
// quote, link, image, divider, undo / redo. Block commands
// (heading, list, quote) apply to the selected paragraph only:
// toolbar buttons never steal the selection (mousedown is
// prevented) and a multi-paragraph selection is constrained to
// its first block before the command runs.
// Images go through the existing media pipeline: upload
// (client-side optimised, POST /api/uploads, stored PENDING until
// the form saves) or a URL / Google Drive link. A selected image
// gets width presets and left/center/right alignment, stored as
// attrs in the Tiptap JSON and rendered the same in public.
// Removing an image or undoing its insert never deletes the file
// here; it stays a pending orphan for the cleanup window.
// Font colour is hex only, sanitised before it is applied.
// No base64 blobs are ever stored in the document.

"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Node } from "@tiptap/core";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  IMAGE_WIDTH_PRESETS,
  imageStyleText,
  mediaFloatClass,
  mediaWrapperStyle,
  sanitizeHexColor,
  sanitizeImageAlign,
  sanitizeImageWidthPercent,
  sanitizeYoutubeId,
  youtubeEmbedUrl,
  type ImageAlign,
} from "@/lib/rich-text-shared";
import { Icon } from "@/components/icons";
import { SkeletonBlock, SkeletonText } from "@/components/ui";
import { driveDirectUrl, optimiseImageFile, youtubeVideoId } from "@/lib/media";
import { isValidTiptapDoc } from "@/lib/blog";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const COLOR_PALETTE = [
  "#1f5a44",
  "#027a48",
  "#175cd3",
  "#363f72",
  "#6941c6",
  "#b42318",
  "#b54708",
  "#dc6803",
  "#363636",
  "#667085",
];

/** Image with widthPercent + align attrs, rendered with the same
 *  inline style the public BlogContent renderer produces. */
const EditorImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      widthPercent: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          sanitizeImageWidthPercent(
            element.getAttribute("data-width-percent"),
          ),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.widthPercent
            ? { "data-width-percent": attributes.widthPercent }
            : {},
      },
      align: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          sanitizeImageAlign(element.getAttribute("data-align")),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.align ? { "data-align": attributes.align } : {},
      },
    };
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "img",
      {
        ...HTMLAttributes,
        class: mediaFloatClass(HTMLAttributes["data-align"]),
        style: imageStyleText(
          HTMLAttributes["data-width-percent"],
          HTMLAttributes["data-align"],
        ),
      },
    ];
  },
});

const EditorYoutube = Node.create({
  name: "youtube",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      videoId: {
        default: null,
        parseHTML: (el: HTMLElement) =>
          sanitizeYoutubeId(el.getAttribute("data-video-id")),
        renderHTML: (attrs: Record<string, unknown>) =>
          sanitizeYoutubeId(attrs.videoId)
            ? { "data-video-id": attrs.videoId }
            : {},
      },
      widthPercent: {
        default: 100,
        parseHTML: (el: HTMLElement) => sanitizeImageWidthPercent(el.getAttribute("data-width-percent")) ?? 100,
        renderHTML: (attrs: Record<string, unknown>) => attrs.widthPercent ? { "data-width-percent": attrs.widthPercent } : {},
      },
      align: {
        default: "center",
        parseHTML: (el: HTMLElement) => sanitizeImageAlign(el.getAttribute("data-align")) ?? "center",
        renderHTML: (attrs: Record<string, unknown>) => attrs.align ? { "data-align": attrs.align } : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-youtube]" }];
  },
  renderHTML({ HTMLAttributes }) {
    const src = youtubeEmbedUrl(HTMLAttributes["data-video-id"]);
    return [
      "div",
      { "data-youtube": "", ...HTMLAttributes, class: mediaFloatClass(HTMLAttributes["data-align"]), style: Object.entries(mediaWrapperStyle(HTMLAttributes["data-width-percent"], HTMLAttributes["data-align"])).map(([k,v])=>`${k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase())}: ${v}`).join("; ") },
      ["iframe", { src: src ?? "", title: "YouTube video", loading: "lazy", allowfullscreen: "true", referrerpolicy: "strict-origin-when-cross-origin", style: "width: 100%; height: 100%; border: 0; border-radius: 8px" }],
    ];
  },
});

function ToolBtn({
  label,
  active,
  onClick,
  icon,
  disabled,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  icon: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`min-w-9 h-9 px-2 grid place-items-center rounded-[6px] text-[13px] font-semibold border ${
        active
          ? "bg-accent-s text-accent border-accent"
          : "border-transparent text-ink hover:bg-surface2"
      } disabled:opacity-45 cursor-pointer`}
    >
      <Icon n={icon} s={16} />
    </button>
  );
}

export default function RichTextEditor({
  initialContent,
  onChange,
}: {
  initialContent: unknown;
  onChange: (doc: Record<string, unknown>) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const [urlBar, setUrlBar] = useState<"link" | "image" | "youtube" | null>(null);
  const [colorBar, setColorBar] = useState(false);
  const [customColor, setCustomColor] = useState("#1f5a44");
  const [colorError, setColorError] = useState<string | null>(null);
  // Tiptap v3 does not rerender on transaction by default; this
  // tick keeps toolbar active states and the image bar current.
  const [, setTick] = useState(0);
  const [urlValue, setUrlValue] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      // Link is included by StarterKit in Tiptap v3; disable it there so the
      // explicit Link.configure() below is not registered twice.
      StarterKit.configure({ link: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      EditorImage.configure({ inline: false }),
      EditorYoutube,
      TextStyle,
      Color,
    ],
    content: isValidTiptapDoc(initialContent) ? initialContent : EMPTY_DOC,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON() as Record<string, unknown>);
    },
    onSelectionUpdate: () => setTick((t) => t + 1),
    onTransaction: () => setTick((t) => t + 1),
  });

  if (!editor) {
    return (
      <div
        className="overflow-hidden rounded-lg border border-line bg-surface"
        aria-busy="true"
        aria-label={x("এডিটর লোড হচ্ছে", "Loading editor")}
      >
        <div className="flex flex-wrap gap-1.5 border-b border-line bg-surface2 p-2" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <SkeletonBlock key={i} className="h-9 w-9 rounded-md" />
          ))}
        </div>
        <div className="grid gap-4 p-4" aria-hidden>
          <SkeletonText lines={5} />
          <SkeletonText lines={4} />
        </div>
      </div>
    );
  }

  const applyUrl = () => {
    const raw = urlValue.trim();
    setUrlError(null);
    if (urlBar === "link") {
      if (!/^https?:\/\//.test(raw)) {
        setUrlError(x("সঠিক লিংক দিন (https:// দিয়ে শুরু)", "Enter a valid link starting with https://"));
        return;
      }
      editor.chain().focus().extendMarkRange("link").setLink({ href: raw }).run();
    } else if (urlBar === "youtube") {
      const videoId = youtubeVideoId(raw);
      if (!videoId) {
        setUrlError(x("সঠিক YouTube লিংক দিন", "Enter a valid YouTube link"));
        return;
      }
      editor.chain().focus().insertContent({ type: "youtube", attrs: { videoId, widthPercent: 100, align: "center" } }).run();
    } else if (urlBar === "image") {
      const direct = driveDirectUrl(raw) ?? (/^https?:\/\//.test(raw) ? raw : null);
      if (!direct) {
        setUrlError(x("সঠিক ছবির লিংক বা Drive লিংক দিন", "Enter a valid image or Drive link"));
        return;
      }
      editor
        .chain()
        .focus()
        .insertContent({
          type: "image",
          attrs: { src: direct, widthPercent: 100, align: "center" },
        })
        .run();
    }
    setUrlValue("");
    setUrlBar(null);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    setUrlError(null);
    try {
      const optimised = await optimiseImageFile(file, "blog");
      const form = new FormData();
      form.append("file", optimised);
      form.append("kind", "blog-inline");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const d = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !d.url) throw new Error(d.error ?? "upload failed");
      editor
        .chain()
        .focus()
        .insertContent({
          type: "image",
          attrs: { src: d.url, widthPercent: 100, align: "center" },
        })
        .run();
    } catch {
      setUrlError(
        x("ছবি আপলোড হয়নি; Drive লিংক ব্যবহার করুন", "Image upload failed; use a Drive link instead"),
      );
    } finally {
      setUploading(false);
    }
  };

  const ed: Editor = editor;

  // Block commands must touch the selected paragraph only. If the
  // selection spans several blocks, shrink it to the first block
  // before running, so heading/list/quote never converts the
  // whole document.
  const constrainToCurrentBlock = (): boolean => {
    const { selection } = ed.state;
    const $from = selection.$from;
    let depth = -1;
    for (let d = $from.depth; d > 0; d -= 1) {
      if ($from.node(d).isTextblock) {
        depth = d;
        break;
      }
    }
    if (depth < 0) return false;
    const start = $from.start(depth);
    const end = $from.end(depth);
    const from = Math.max(selection.from, start);
    const to = Math.min(selection.to, end);
    if (from !== selection.from || to !== selection.to) {
      ed.chain().setTextSelection({ from, to }).run();
    }
    return true;
  };
  const blockCommand = (run: () => void) => {
    if (constrainToCurrentBlock()) run();
  };

  const applyColor = (raw: string) => {
    const color = sanitizeHexColor(raw);
    if (!color) {
      setColorError(
        x(
          "সঠিক hex রং দিন, যেমন #1f5a44",
          "Enter a valid hex colour, for example #1f5a44",
        ),
      );
      return;
    }
    setColorError(null);
    setCustomColor(color);
    ed.chain().focus().setColor(color).run();
  };
  const currentColor = sanitizeHexColor(
    ed.getAttributes("textStyle").color as string | undefined,
  );

  const selectionNode = (
    ed.state.selection as {
      node?: { type: { name: string }; attrs: Record<string, unknown> };
    }
  ).node;
  const selectedMediaType =
    selectionNode?.type.name === "image" || selectionNode?.type.name === "youtube"
      ? selectionNode.type.name
      : null;
  const selectedImage = selectedMediaType ? selectionNode!.attrs : null;
  const setImageAttr = (attrs: Record<string, unknown>) => {
    if (selectedMediaType) ed.chain().focus().updateAttributes(selectedMediaType, attrs).run();
  };

  return (
    // No overflow-hidden on this wrapper: it would break the
    // sticky toolbar. The toolbar (with its colour / image /
    // link sub-bars) sticks under the admin or public header
    // (both h-14, lg:h-16) while the editor scrolls past, then
    // scrolls away with the editor. A modal ancestor can set
    // --editor-toolbar-top[-lg] to 0px to stick to its own top.
    // z-20 keeps it above editor content, below headers/modals.
    <div className="border border-line rounded-lg bg-surface">
      <div className="sticky top-[var(--editor-toolbar-top,3.5rem)] lg:top-[var(--editor-toolbar-top-lg,4rem)] z-20 rounded-t-lg bg-surface2 shadow-sm before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-[var(--editor-toolbar-cover,transparent)] before:content-['']">
      <div className="flex flex-wrap items-center gap-0.5 p-2 border-b border-line bg-surface2 rounded-t-lg">
        <ToolBtn label={x("মোটা", "Bold")} icon="Bold" active={ed.isActive("bold")} onClick={() => ed.chain().focus().toggleBold().run()} />
        <ToolBtn label={x("বাঁকা", "Italic")} icon="Italic" active={ed.isActive("italic")} onClick={() => ed.chain().focus().toggleItalic().run()} />
        <ToolBtn label={x("কাটা", "Strikethrough")} icon="Strikethrough" active={ed.isActive("strike")} onClick={() => ed.chain().focus().toggleStrike().run()} />
        <ToolBtn label={x("লেখার রং", "Text colour")} icon="Baseline" active={colorBar || Boolean(currentColor)} onClick={() => { setColorBar(!colorBar); setColorError(null); }} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("শিরোনাম ২", "Heading 2")} icon="Heading2" active={ed.isActive("heading", { level: 2 })} onClick={() => blockCommand(() => ed.chain().focus().toggleHeading({ level: 2 }).run())} />
        <ToolBtn label={x("শিরোনাম ৩", "Heading 3")} icon="Heading3" active={ed.isActive("heading", { level: 3 })} onClick={() => blockCommand(() => ed.chain().focus().toggleHeading({ level: 3 }).run())} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("বুলেট তালিকা", "Bullet list")} icon="List" active={ed.isActive("bulletList")} onClick={() => blockCommand(() => ed.chain().focus().toggleBulletList().run())} />
        <ToolBtn label={x("সংখ্যা তালিকা", "Numbered list")} icon="ListOrdered" active={ed.isActive("orderedList")} onClick={() => blockCommand(() => ed.chain().focus().toggleOrderedList().run())} />
        <ToolBtn label={x("উদ্ধৃতি", "Quote")} icon="Quote" active={ed.isActive("blockquote")} onClick={() => blockCommand(() => ed.chain().focus().toggleBlockquote().run())} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("লিংক", "Link")} icon="Link2" active={ed.isActive("link")} onClick={() => { setUrlBar(urlBar === "link" ? null : "link"); setUrlValue(""); setUrlError(null); }} />
        <ToolBtn label={x("ছবি", "Image")} icon="ImagePlus" onClick={() => { setUrlBar(urlBar === "image" ? null : "image"); setUrlValue(""); setUrlError(null); }} />
        <ToolBtn label={x("YouTube ভিডিও", "YouTube video")} icon="Play" onClick={() => { setUrlBar(urlBar === "youtube" ? null : "youtube"); setUrlValue(""); setUrlError(null); }} />
        <ToolBtn label={x("ছবি আপলোড", "Upload image")} icon="Upload" disabled={uploading} onClick={() => fileRef.current?.click()} />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void uploadImage(f);
            e.target.value = "";
          }}
        />
        <ToolBtn label={x("ভাগ করা লাইন", "Divider")} icon="Minus" onClick={() => ed.chain().focus().setHorizontalRule().run()} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("আগের অবস্থা", "Undo")} icon="Undo2" disabled={!ed.can().undo()} onClick={() => ed.chain().focus().undo().run()} />
        <ToolBtn label={x("পরের অবস্থা", "Redo")} icon="Redo2" disabled={!ed.can().redo()} onClick={() => ed.chain().focus().redo().run()} />
      </div>

      {colorBar && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface2 p-2">
          <span className="text-[12.5px] font-semibold text-muted">
            {x("লেখা সিলেক্ট করে রং বাছুন", "Select text, then pick a colour")}
          </span>
          {COLOR_PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              title={color}
              aria-label={color}
              aria-pressed={currentColor === color}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyColor(color)}
              className={`h-8 w-8 cursor-pointer rounded-md border ${
                currentColor === color
                  ? "border-accent ring-2 ring-accent"
                  : "border-line"
              }`}
              style={{ background: color }}
            />
          ))}
          <span className="flex items-center gap-1.5">
            <input
              type="color"
              value={sanitizeHexColor(customColor) ?? "#1f5a44"}
              onChange={(e) => setCustomColor(e.target.value)}
              aria-label={x("নিজের রং বাছুন", "Pick a custom colour")}
              className="h-9 w-10 cursor-pointer rounded-md border border-line bg-surface p-0.5"
            />
            <input
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyColor(customColor);
              }}
              placeholder="#1f5a44"
              aria-label={x("Hex রং", "Hex colour")}
              className="h-9 w-24 rounded-[6px] border border-line bg-surface px-2 text-[13px] outline-none focus:border-accent"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyColor(customColor)}
              className="h-9 cursor-pointer rounded-[6px] bg-accent px-3 text-[13px] font-semibold text-accent-c"
            >
              {x("রং দিন", "Apply")}
            </button>
          </span>
          <ToolBtn
            label={x("রং মুছুন", "Clear colour")}
            icon="Eraser"
            onClick={() => {
              setColorError(null);
              ed.chain().focus().unsetColor().run();
            }}
          />
          {colorError && (
            <span className="w-full text-[13px] text-bad">{colorError}</span>
          )}
        </div>
      )}

      {selectedImage && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface2 p-2">
          <span className="text-[12.5px] font-semibold text-muted">
            {selectedMediaType === "youtube" ? x("ভিডিওর সাইজ", "Video size") : x("ছবির সাইজ", "Image size")}
          </span>
          {IMAGE_WIDTH_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setImageAttr({ widthPercent: preset })}
              aria-pressed={
                sanitizeImageWidthPercent(selectedImage.widthPercent) ===
                preset
              }
              className={`h-9 cursor-pointer rounded-[6px] border px-2.5 text-[13px] font-semibold ${
                sanitizeImageWidthPercent(selectedImage.widthPercent) ===
                preset
                  ? "border-accent bg-accent-s text-accent"
                  : "border-line bg-surface hover:bg-surface2"
              }`}
            >
              {num(preset, lang)}%
            </button>
          ))}
          <span className="mx-1 h-6 w-px bg-line" />
          {(
            [
              ["left", "AlignLeft", "বামে", "Align left"],
              ["center", "AlignCenter", "মাঝে", "Align centre"],
              ["right", "AlignRight", "ডানে", "Align right"],
              ["float-left", "WrapText", "বামে float, লেখা পাশে", "Float left, text wraps"],
              ["float-right", "WrapText", "ডানে float, লেখা পাশে", "Float right, text wraps"],
            ] as [ImageAlign, string, string, string][]
          ).map(([align, icon, bn, en]) => (
            <ToolBtn
              key={align}
              label={x(bn, en)}
              icon={icon}
              active={sanitizeImageAlign(selectedImage.align) === align}
              onClick={() => setImageAttr({ align })}
            />
          ))}
          <span className="mx-1 h-6 w-px bg-line" />
          <ToolBtn
            label={selectedMediaType === "youtube" ? x("ভিডিও সরান", "Remove video") : x("ছবি সরান", "Remove image")}
            icon="Trash2"
            onClick={() => ed.chain().focus().deleteSelection().run()}
          />
        </div>
      )}

      {urlBar && (
        <div className="flex gap-2 p-2 border-b border-line bg-surface2">
          <input
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyUrl();
            }}
            placeholder={
              urlBar === "link"
                ? "https://…"
                : urlBar === "youtube"
                  ? x("YouTube ভিডিওর লিংক paste করুন", "Paste a YouTube video link")
                  : x("ছবির URL বা Google Drive লিংক", "Image URL or Google Drive link")
            }
            className="flex-1 min-w-0 h-10 px-3 rounded-[6px] bg-surface border border-line outline-none text-[14px] focus:border-accent"
          />
          <button
            type="button"
            onClick={applyUrl}
            className="h-10 px-4 rounded-[6px] bg-accent text-accent-c font-semibold text-[14px] cursor-pointer"
          >
            {x("যোগ করুন", "Add")}
          </button>
        </div>
      )}
      {urlError && (
        <p className="px-3 py-2 text-[13px] text-bad border-b border-line">{urlError}</p>
      )}

      </div>

      <EditorContent editor={editor} className="blog-article p-4" />
      {uploading && (
        <p className="px-4 pb-3 text-[13px] text-muted">
          {x("ছবি আপলোড হচ্ছে…", "Uploading image…")}
        </p>
      )}
    </div>
  );
}

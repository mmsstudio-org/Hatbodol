// HatBodol — Tiptap rich text editor for the admin blog (Phase 5).
// Toolbar: bold / italic / strike, H2 / H3, lists, quote, link, image,
// divider, undo / redo. Images go through the existing media pipeline:
// upload (client-side optimised, POST /api/uploads) or a Google Drive
// link (converted to a direct URL, shown as-is). No base64 blobs are
// ever stored in the document. Bangla typing works in Hind Siliguri;
// the editor never switches fonts.

"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { SkeletonBlock, SkeletonText } from "@/components/ui";
import { driveDirectUrl, optimiseImageFile } from "@/lib/media";
import { isValidTiptapDoc } from "@/lib/blog";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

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
  const [urlBar, setUrlBar] = useState<"link" | "image" | null>(null);
  const [urlValue, setUrlValue] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false }),
    ],
    content: isValidTiptapDoc(initialContent) ? initialContent : EMPTY_DOC,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON() as Record<string, unknown>);
    },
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
    } else if (urlBar === "image") {
      const direct = driveDirectUrl(raw) ?? (/^https?:\/\//.test(raw) ? raw : null);
      if (!direct) {
        setUrlError(x("সঠিক ছবির লিংক বা Drive লিংক দিন", "Enter a valid image or Drive link"));
        return;
      }
      editor.chain().focus().setImage({ src: direct }).run();
    }
    setUrlValue("");
    setUrlBar(null);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    setUrlError(null);
    try {
      const optimised = await optimiseImageFile(file);
      const form = new FormData();
      form.append("file", optimised);
      form.append("kind", "blog-inline");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const d = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !d.url) throw new Error(d.error ?? "upload failed");
      editor.chain().focus().setImage({ src: d.url }).run();
    } catch {
      setUrlError(
        x("ছবি আপলোড হয়নি; Drive লিংক ব্যবহার করুন", "Image upload failed; use a Drive link instead"),
      );
    } finally {
      setUploading(false);
    }
  };

  const ed: Editor = editor;
  return (
    <div className="border border-line rounded-lg bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-0.5 p-2 border-b border-line bg-surface2">
        <ToolBtn label={x("মোটা", "Bold")} icon="Bold" active={ed.isActive("bold")} onClick={() => ed.chain().focus().toggleBold().run()} />
        <ToolBtn label={x("বাঁকা", "Italic")} icon="Italic" active={ed.isActive("italic")} onClick={() => ed.chain().focus().toggleItalic().run()} />
        <ToolBtn label={x("কাটা", "Strikethrough")} icon="Strikethrough" active={ed.isActive("strike")} onClick={() => ed.chain().focus().toggleStrike().run()} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("শিরোনাম ২", "Heading 2")} icon="Heading2" active={ed.isActive("heading", { level: 2 })} onClick={() => ed.chain().focus().toggleHeading({ level: 2 }).run()} />
        <ToolBtn label={x("শিরোনাম ৩", "Heading 3")} icon="Heading3" active={ed.isActive("heading", { level: 3 })} onClick={() => ed.chain().focus().toggleHeading({ level: 3 }).run()} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("বুলেট তালিকা", "Bullet list")} icon="List" active={ed.isActive("bulletList")} onClick={() => ed.chain().focus().toggleBulletList().run()} />
        <ToolBtn label={x("সংখ্যা তালিকা", "Numbered list")} icon="ListOrdered" active={ed.isActive("orderedList")} onClick={() => ed.chain().focus().toggleOrderedList().run()} />
        <ToolBtn label={x("উদ্ধৃতি", "Quote")} icon="Quote" active={ed.isActive("blockquote")} onClick={() => ed.chain().focus().toggleBlockquote().run()} />
        <span className="w-px h-6 bg-line mx-1" />
        <ToolBtn label={x("লিংক", "Link")} icon="Link2" active={ed.isActive("link")} onClick={() => { setUrlBar(urlBar === "link" ? null : "link"); setUrlValue(""); setUrlError(null); }} />
        <ToolBtn label={x("ছবি", "Image")} icon="ImagePlus" onClick={() => { setUrlBar(urlBar === "image" ? null : "image"); setUrlValue(""); setUrlError(null); }} />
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

      <EditorContent editor={editor} className="blog-article p-4" />
      {uploading && (
        <p className="px-4 pb-3 text-[13px] text-muted">
          {x("ছবি আপলোড হচ্ছে…", "Uploading image…")}
        </p>
      )}
    </div>
  );
}

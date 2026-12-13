interface AiAttachment {
    /** Stable across renders: the key a remove reports. */
    id: string;
    /** `file` (default) for an upload or a file part, `source` for a cited document. */
    kind?: 'file' | 'source';
    filename?: string;
    /** A cited document's title, shown instead of the file name. */
    title?: string;
    /** The MIME type (`image/png`), which picks the preview and the icon. */
    mediaType?: string;
    /** Where the content is: an object URL, a data URL or a remote address. Images preview
     *  from it. */
    url?: string;
    /** Bytes. */
    size?: number;
    /** The picked file itself, for an attachment that comes from the prompt input. */
    file?: File;
}
type AiMediaCategory = 'image' | 'video' | 'audio' | 'document' | 'source' | 'unknown';
/** What kind of content an attachment holds, from its kind and MIME type. */
declare function mediaCategory(attachment: AiAttachment): AiMediaCategory;
/** The text an attachment shows: its title or file name, else what it is. */
declare function attachmentLabel(attachment: AiAttachment): string;
/** The icon id of each category, from the kit's registry and the AI set. */
declare const MEDIA_ICONS: Readonly<Record<AiMediaCategory, string>>;
/** A file's content as a data URL, the form a model request carries it in. */
declare function fileToDataUrl(file: Blob): Promise<string>;
/** `1.4 MB`, `812 KB`, `96 B`. */
declare function formatBytes(bytes: number): string;
/** A link target a response or a source may point to, or null: web, mail and phone
 *  addresses and addresses relative to the page. A script or data address never passes. */
declare function safeUrl(href: string): string | null;
/** The host a link names (`api.example.com`), or the address itself when it has none. */
declare function hostOf(url: string): string;

export { type AiAttachment, type AiMediaCategory, MEDIA_ICONS, attachmentLabel, fileToDataUrl, formatBytes, hostOf, mediaCategory, safeUrl };

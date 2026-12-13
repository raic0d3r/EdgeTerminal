import { attachHoverCard } from './chunk-6ENVLVBF.js';
import { mediaCategory, attachmentLabel, MEDIA_ICONS, formatBytes } from './chunk-ECDUDYO4.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/ai-attachments.ts
var aiAttachmentsDef = defineComponent({
  name: "ai-attachments",
  parts: ["root", "item", "preview", "image", "info", "name", "meta", "card-image"],
  settings: { radius: t.radius.md, "tile-size": "88px", gap: "8px" }
});
var aiAttachmentsVariants = variants({ variant: ["grid", "inline", "list"] });
var TEXT = {
  remove: msg("ui.ai.attachments.remove", "Remove {name}")
};
var injectStyles = defineStyles(
  "vela-ui-ai-attachments",
  css`@layer vela.ui{[data-slot=ai-attachments]{gap:${aiAttachmentsDef.vars.gap};min-width:0;max-width:100%}[data-slot=ai-attachments]:where(:not([hidden])){flex-wrap:wrap;align-items:flex-start;display:flex}[data-slot=ai-attachments][data-variant=list]{flex-flow:column;align-items:stretch;gap:6px}[data-slot=ai-attachments-item]{border:1px solid ${t.border};border-radius:${aiAttachmentsDef.vars.radius};background:${t.surface.elev};min-width:0;color:${t.fg};-webkit-user-select:none;user-select:none;font-size:12.5px;position:relative}[data-slot=ai-attachments-item]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-attachments-item][data-clickable]{cursor:pointer}[data-slot=ai-attachments-item][data-variant=grid]{width:${aiAttachmentsDef.vars["tile-size"]};height:${aiAttachmentsDef.vars["tile-size"]};background:${t.surface.sunken};text-align:center;flex-direction:column;flex:none;justify-content:center;gap:6px;padding:6px;overflow:hidden}[data-slot=ai-attachments-item][data-variant=grid][data-category=image]{padding:0}[data-slot=ai-attachments-item][data-variant=inline]{gap:6px;max-width:220px;height:30px;padding-inline:4px 8px}[data-slot=ai-attachments-item][data-variant=inline][data-removable]{padding-inline-end:2px}[data-slot=ai-attachments-item][data-variant=list]{gap:10px;padding:8px 10px}[data-slot=ai-attachments-preview]{border-radius:${t.radius.sm};color:${t.fg.muted};flex:none;overflow:hidden}[data-slot=ai-attachments-preview]:where(:not([hidden])){justify-content:center;align-items:center;display:flex}[data-slot=ai-attachments-preview]>[data-icon]{width:1em;height:1em;font-size:16px;line-height:0}[data-slot=ai-attachments-preview]>[data-icon]>svg{width:100%;height:100%}[data-slot=ai-attachments-preview]:is([data-variant=grid] *){border-radius:0;flex:auto;width:100%;min-height:0}[data-slot=ai-attachments-preview]:is([data-variant=grid] *)>[data-icon]{font-size:24px}[data-slot=ai-attachments-preview]:is([data-variant=inline] *){width:22px;height:22px}[data-slot=ai-attachments-preview]:is([data-variant=list] *){background:${t.surface.sunken};width:40px;height:40px}[data-slot=ai-attachments-image],[data-slot=ai-attachments-card-image]{object-fit:cover;width:100%;height:100%}:is([data-slot=ai-attachments-image],[data-slot=ai-attachments-card-image]):where(:not([hidden])){display:block}[data-slot=ai-attachments-card-image]{border-radius:${t.radius.sm};object-fit:contain;height:auto;max-height:220px}[data-slot=ai-attachments-info]{flex:auto;min-width:0}[data-slot=ai-attachments-info]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-attachments-info]:is([data-variant=grid] *){flex:none;width:100%}[data-slot=ai-attachments-info]:is([data-variant=grid][data-category=image]>*){display:none}[data-slot=ai-attachments-name]{min-width:0;color:${t.fg.bright};text-overflow:ellipsis;white-space:nowrap;font-weight:500;line-height:16px;overflow:hidden}[data-slot=ai-attachments-name]:is([data-variant=grid] *){font-size:11px;font-weight:400}[data-slot=ai-attachments-meta]{min-width:0;color:${t.fg.muted};text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;line-height:15px;overflow:hidden}[data-slot=ai-attachments-meta]:is([data-variant=grid] *),[data-slot=ai-attachments-meta]:is([data-variant=inline] *){display:none}[data-slot=ai-attachments-item]>[data-slot=button]{border-radius:999px;flex:none;width:22px;height:22px;padding:0}[data-slot=ai-attachments-item]>[data-slot=button]:is([data-variant=grid]>*){border-color:${t.border};background:${t.surface.overlay};color:${t.fg.bright};opacity:0;position:absolute;inset-block-start:4px;inset-inline-end:4px}[data-slot=ai-attachments-item]>[data-slot=button]:is([data-variant=grid]:hover>*,[data-variant=grid]:focus-within>*){opacity:1}@media (hover:none){[data-slot=ai-attachments-item]>[data-slot=button]:is([data-variant=grid]>*){opacity:1}}}`
);
var AiAttachmentsImpl = class {
  constructor(props) {
    this.props = props;
    this.detach = [];
    injectStyles(document);
    ensureAiIcons();
    this.i18n = props.i18n ?? kitTranslator();
    this.variant = aiAttachmentsVariants.resolve(props).variant;
    this.el = h("div", { className: props.className, slot: aiAttachmentsDef.slot("root"), attrs: { ...aiAttachmentsVariants(props), role: "list", "aria-label": props.label ?? null } });
    this.setItems(props.items);
  }
  setItems(items) {
    this.clear();
    this.el.replaceChildren(...items.map((item) => this.item(item)));
    this.el.hidden = items.length === 0;
  }
  destroy() {
    this.clear();
    this.el.remove();
  }
  clear() {
    for (const off of this.detach) off();
    this.detach = [];
    disposeWithin(this.el);
  }
  item(attachment) {
    const slot = aiAttachmentsDef.slot;
    const category = mediaCategory(attachment);
    const name = attachmentLabel(attachment);
    const image = category === "image" && attachment.url ? attachment.url : null;
    const preview = h("div", { slot: slot("preview") });
    if (image) preview.appendChild(h("img", { slot: slot("image"), attrs: { src: image, alt: "", draggable: "false" } }));
    else {
      const icon = iconEl(MEDIA_ICONS[category], document);
      icon.dataset.icon = "";
      preview.appendChild(icon);
    }
    const meta = [attachment.mediaType, attachment.size === void 0 ? "" : formatBytes(attachment.size)].filter(Boolean).join(" \xB7 ");
    const info = h("div", { slot: slot("info") }, h("span", { slot: slot("name"), text: name }), meta ? h("span", { slot: slot("meta"), text: meta }) : null);
    const onSelect = this.props.onSelect;
    const el = h(
      "div",
      {
        slot: slot("item"),
        // The item carries the variant too, so its parts key on it without the root.
        data: { variant: this.variant, category, removable: !!this.props.onRemove, clickable: !!onSelect },
        attrs: { role: "listitem", title: this.variant === "grid" ? name : null },
        on: onSelect ? {
          click: (e) => {
            if (!(e.target instanceof Element && e.target.closest("button"))) onSelect(attachment, e);
          }
        } : void 0
      },
      preview,
      info
    );
    if (this.props.onRemove) {
      const onRemove = this.props.onRemove;
      const remove = createButton({
        variant: "ghost",
        size: "icon-xs",
        icon: "close",
        label: textOf(this.i18n, TEXT.remove).replace("{name}", name),
        onClick: () => onRemove(attachment)
      });
      el.appendChild(remove.el);
    }
    if (this.variant === "inline" && this.props.hoverCard !== false) {
      const root = this.el;
      this.detach.push(
        attachHoverCard(
          el,
          () => ({
            title: name,
            description: meta || void 0,
            icon: MEDIA_ICONS[category],
            body: image ? h("img", { slot: slot("card-image"), attrs: { src: image, alt: "" } }) : void 0,
            wide: !!image
          }),
          {
            // Read when the card opens: the chip is in the document by then.
            get host() {
              return root.closest(".vela-ui") ?? root.ownerDocument.body;
            },
            side: "top"
          }
        )
      );
    }
    return el;
  }
};
function createAiAttachments(props) {
  return new AiAttachmentsImpl(props);
}

export { aiAttachmentsDef, aiAttachmentsVariants, createAiAttachments };

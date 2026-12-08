export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const mq = {
  desktop: () => matchMedia("(min-width: 1024px)").matches,
  touch: () => matchMedia("(hover: none), (pointer: coarse)").matches,
  reduced: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
};

export const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/**
 * Split an element's text nodes into words (and optionally chars),
 * preserving inline elements such as <em>/<strong> and their styling.
 */
export function split(el, { chars = false, mask = false } = {}) {
  if (el.dataset.split) return el;
  el.dataset.split = "1";
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const word = document.createElement("span");
          word.className = "word";
          if (chars) {
            [...part].forEach((c) => {
              const ch = document.createElement("span");
              ch.className = "char"; ch.textContent = c;
              if (mask) { const m = document.createElement("span"); m.className = "mask"; m.appendChild(ch); word.appendChild(m); }
              else word.appendChild(ch);
            });
          } else word.textContent = part;
          frag.appendChild(word);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
    });
  };
  walk(el);
  return el;
}

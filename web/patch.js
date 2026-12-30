// Brings what is on the page to what the markup says, changing only what differs: a switch that is there stays the same switch, so it can slide.

const holder = document.createElement('template');

export function patch(el, html) {
  holder.innerHTML = html;
  kids(el, holder.content);
}

function kids(a, b) {
  const old = [...a.childNodes].filter((n) => !n.dataset?.keep), now = [...b.childNodes];               // what has data-keep isn't the markup's
  for (const [i, n] of now.entries()) {
    const o = old[i];
    if (!o) a.append(n);
    else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.id ?? '') !== (n.id ?? '') || o.dataset?.is !== n.dataset?.is) o.replaceWith(n);
    else if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (o.nodeType === 1 && !o.isEqualNode(n)) {
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
      for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      if (o.nodeName === 'INPUT' && document.activeElement !== o && o.value !== n.getAttribute('value')) o.value = n.getAttribute('value');
      if (o.nodeName === 'TEXTAREA') { if (document.activeElement !== o && o.value !== n.value) o.value = n.value; } else kids(o, n);
    }
  }
  for (const o of old.slice(now.length)) o.remove();
}

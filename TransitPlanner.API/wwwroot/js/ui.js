export const $ = selector => document.querySelector(selector);

export function el(tag, cls = '', ...children) {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    item.append(...children);
    return item;
}

export function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '/assets/icons.svg#' + name);
    svg.append(use);
    svg.setAttribute('aria-hidden', 'true');
    return svg;
}

export function button(title, cls, action, symbol) {
    const btn = el('button', cls, title);
    btn.type = 'button';
    if (symbol) btn.prepend(icon(symbol));
    btn.addEventListener('click', action);
    return btn;
}

export function message(target, text = '', type = 'error') {
    target.hidden = !text;
    target.className = 'message ' + type;
    target.replaceChildren();
    if (text) target.append(icon(type === 'success' ? 'check' : 'info'), el('span','',text));
}

export function busy(btn, pending) {
    btn.disabled = pending;
    btn.setAttribute('aria-busy', String(pending));
}

export const minutes = n => Math.ceil(n) + ' мин';
export const routeLabel = route => '№ ' + route.number + ' · ' + route.name + ' · ' + route.direction;
export const normalized = text => text.toLowerCase().replaceAll('ё','е').trim();

document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)));

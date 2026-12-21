import { getJson } from './api.js';

const notice = document.querySelector('#notice');

export function setupSuggestions(input) {
    const list = document.querySelector('#' + input.id + 'List');
    let timer;
    let request;
    let active = -1;

    function close() {
        clearTimeout(timer);
        request?.abort();
        list.hidden = true;
        list.replaceChildren();
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        active = -1;
    }

    function choose(stop) {
        input.value = stop.name;
        input.dataset.stopId = stop.id;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        notice.textContent = '';
        close();
    }

    async function load() {
        const controller = new AbortController();
        request = controller;
        const query = new URLSearchParams({ search: input.value.trim() });
        try {
            const stops = await getJson('stops?' + query, controller.signal);
            if (controller.signal.aborted) return;
            if (!stops.length) {
                notice.textContent = 'Остановки не найдены. Попробуйте другое название.';
                return;
            }
            notice.textContent = '';
            for (const stop of stops) {
                const item = document.createElement('li');
                item.id = input.id + '-' + stop.id;
                item.setAttribute('role', 'option');
                item.textContent = stop.name;
                item.addEventListener('mousedown', event => event.preventDefault());
                item.addEventListener('click', () => choose(stop));
                list.append(item);
            }
            list.hidden = false;
            input.setAttribute('aria-expanded', 'true');
        } catch (error) {
            if (!controller.signal.aborted) notice.textContent = error.message;
        }
    }

    function suggest() {
        close();
        notice.textContent = '';
        timer = setTimeout(load, 180);
    }

    input.addEventListener('input', () => {
        delete input.dataset.stopId;
        suggest();
    });
    input.addEventListener('focus', suggest);
    input.addEventListener('blur', close);
    input.addEventListener('keydown', event => {
        if (event.key === 'Escape') return close();
        if (event.key === 'Enter' && active >= 0) {
            event.preventDefault();
            list.children[active].click();
            return;
        }
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
        event.preventDefault();
        if (list.hidden) return suggest();
        const count = list.children.length;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        active = active < 0 ? (step > 0 ? 0 : count - 1) : (active + step + count) % count;
        for (const item of list.children) item.setAttribute('aria-selected', 'false');
        const item = list.children[active];
        item.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest' });
    });
    return close;
}

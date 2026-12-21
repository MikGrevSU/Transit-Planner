import { getJson } from './api.js';

const from = document.querySelector('#from');
const to = document.querySelector('#to');
const form = document.querySelector('#plan');
const notice = document.querySelector('#notice');

function setupSuggestions(input) {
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

const closeFrom = setupSuggestions(from);
const closeTo = setupSuggestions(to);

const time = document.querySelector('#time');
function setCurrentTime() {
    time.value = new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date());
    notice.textContent = '';
}

setCurrentTime();
document.querySelector('#now').addEventListener('click', setCurrentTime);
document.querySelector('#swap').addEventListener('click', () => {
    closeFrom();
    closeTo();
    [from.dataset.stopId, to.dataset.stopId] = [to.dataset.stopId || '', from.dataset.stopId || ''];
    [from.value, to.value] = [to.value, from.value];
    notice.textContent = '';
});

form.addEventListener('input', () => { notice.textContent = ''; });
form.addEventListener('submit', event => {
    event.preventDefault();
    closeFrom();
    closeTo();
    if (!from.value.trim() || !to.value.trim()) {
        notice.textContent = 'Введите названия обеих остановок.';
    } else if (from.value.trim().toLowerCase() === to.value.trim().toLowerCase()) {
        notice.textContent = 'Выберите разные остановки.';
    } else {
        notice.textContent = 'Поиск маршрутов пока недоступен. Сервис ещё в разработке.';
    }
});

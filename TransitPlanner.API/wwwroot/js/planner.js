import { getJson, getPlan } from './api.js';
import { setupSuggestions } from './stops.js';

const form = document.querySelector('#plan');
const from = document.querySelector('#from');
const to = document.querySelector('#to');
const direct = document.querySelector('#direct');
const find = document.querySelector('#find');
const notice = document.querySelector('#notice');
const results = document.querySelector('#results');
let request;

function reset() {
    request?.abort();
    request = null;
    find.disabled = false;
    form.removeAttribute('aria-busy');
    results.hidden = true;
    results.replaceChildren();
    notice.textContent = '';
}

const closeFrom = setupSuggestions(from);
const closeTo = setupSuggestions(to);

const time = document.querySelector('#time');
function setCurrentTime() {
    reset();
    time.value = new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date());
    notice.textContent = '';
}

setCurrentTime();
document.querySelector('#now').addEventListener('click', setCurrentTime);
document.querySelector('#swap').addEventListener('click', () => {
    reset();
    closeFrom();
    closeTo();
    [from.dataset.stopId, to.dataset.stopId] = [to.dataset.stopId || '', from.dataset.stopId || ''];
    [from.value, to.value] = [to.value, from.value];
    notice.textContent = '';
});
form.addEventListener('input', event => {
    if (event.target !== direct) reset();
});
form.addEventListener('change', event => {
    if (event.target === from || event.target === to) reset();
});
direct.addEventListener('change', () => {
    if (!results.hidden || request) form.requestSubmit();
});

function element(tag, css, ...children) {
    const node = document.createElement(tag);
    if (css) node.className = css;
    node.append(...children);
    return node;
}

const minutes = value => Math.ceil(value) + ' мин';
const badge = leg => element('span', 'bus', '№ ' + leg.routeNumber);

function stamp(value, start) {
    const tomorrow = value.slice(0, 10) !== start.slice(0, 10);
    const clock = value.slice(11, value.slice(17, 19) === '00' ? 16 : 19);
    const label = element('time', '', clock);
    label.dateTime = value;
    if (tomorrow) label.append(element('small', '', 'завтра'));
    return label;
}

function segment(leg, start) {
    const path = element('div', 'segment');
    function point(stop, css) {
        return element('div', 'point ' + css, stamp(stop.time, start), element('span', '', stop.name));
    }
    path.append(point(leg.stops[0], 'endpoint'),
        element('div', 'ride', badge(leg), leg.direction + ' · ' + minutes(leg.durationMinutes)));
    const via = leg.stops.slice(1, -1);
    if (via.length) {
        const middle = element('details', 'intermediate',
            element('summary', '', 'Промежуточные остановки (' + via.length + ')'));
        for (const stop of via) middle.append(point(stop, 'via'));
        path.append(middle);
    }
    path.append(point(leg.stops.at(-1), 'endpoint'));
    return path;
}

function journey(trip, start) {
    const buses = element('span', 'buses');
    for (const leg of trip.segments) {
        if (buses.childElementCount) buses.append('→');
        buses.append(badge(leg));
    }
    const hours = element('strong', 'hours', stamp(trip.departureTime, start), '→', stamp(trip.arrivalTime, start));
    const duration = element('span', 'duration', element('strong', '', minutes(trip.totalMinutes)));
    if (trip.isRecommended) duration.append(element('span', 'fastest', 'Самый быстрый'));
    const changes = trip.transfers ? '1 пересадка' : 'Без пересадок';
    const meta = element('span', 'meta', changes, element('small', '', 'Ожидание ' + minutes(trip.waitingMinutes)));
    const more = element('span', 'more', 'Подробнее');
    const summary = element('summary', 'overview', buses, hours, duration, meta, more);
    const timeline = element('div', 'timeline');
    for (const [index, leg] of trip.segments.entries()) {
        const wait = index ? 'Пересадка · ' + leg.fromStop.name + ' · ' : 'До посадки ';
        timeline.append(element('p', 'wait', wait + minutes(leg.waitingMinutes)), segment(leg, start));
    }
    const item = element('details', 'journey', summary, timeline);
    item.addEventListener('toggle', () => { more.textContent = item.open ? 'Свернуть' : 'Подробнее'; });
    return item;
}

async function stopId(input, signal) {
    if (input.dataset.stopId) return input.dataset.stopId;
    const text = input.value.trim().toLowerCase();
    const stops = await getJson('stops?' + new URLSearchParams({ search: text }), signal);
    const matches = stops.filter(stop => stop.name.toLowerCase() === text);
    if (matches.length !== 1) throw new Error('Выберите остановку из подсказок в поле «' + input.labels[0].textContent + '».');
    return matches[0].id;
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    closeFrom();
    closeTo();
    reset();
    const controller = new AbortController();
    request = controller;
    find.disabled = true;
    form.setAttribute('aria-busy', 'true');
    notice.textContent = 'Ищем варианты поездки…';
    try {
        const [fromStopId, toStopId] = await Promise.all([
            stopId(from, controller.signal), stopId(to, controller.signal)
        ]);
        if (controller.signal.aborted) return;
        const query = new URLSearchParams({ fromStopId, toStopId, time: time.value, allowTransfers: !direct.checked });
        const data = await getPlan(query, controller.signal);
        if (controller.signal.aborted) return;
        results.hidden = false;
        notice.textContent = '';
        if (data.journeys.length === 0) {
            const message = direct.checked ? 'Прямых маршрутов за ближайшие 24 часа нет. Разрешите пересадки или измените время.'
                : 'За ближайшие 24 часа маршрутов не найдено. Попробуйте другие остановки или время.';
            results.append(element('p', 'empty', message));
            return;
        }
        results.append(element('h2', '', 'Варианты поездки'));
        for (const trip of data.journeys) results.append(journey(trip, data.requestedTime));
    } catch (error) {
        if (!controller.signal.aborted) notice.textContent = error.message;
    } finally {
        if (request === controller) {
            request = null;
            find.disabled = false;
            form.removeAttribute('aria-busy');
        }
    }
});

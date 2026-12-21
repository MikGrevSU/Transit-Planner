import { getJson } from './api.js';

const filter = document.querySelector('#filter');
const lines = document.querySelector('#lines');
const details = document.querySelector('#line');
const requestedId = Number(new URLSearchParams(location.search).get('id'));
let routes = [];
let selected;
let request;

function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function showError(target, error, retry) {
    const button = element('button', 'Повторить');
    button.addEventListener('click', retry);
    target.replaceChildren(element('p', error.message, 'error'), button);
}

function routeTitle(route, tag) {
    const row = document.createElement('div');
    row.className = 'route-title';
    const title = document.createElement('div');
    title.append(element(tag, route.name), element('small', route.direction));
    row.append(element('span', '№ ' + route.number, 'badge'), title);
    return row;
}

function renderStops(stops) {
    const section = document.createElement('section');
    section.append(element('h3', 'Остановки'));
    if (!stops.length) section.append(element('p', 'Остановки ещё не добавлены.'));
    const list = document.createElement('ol');
    for (const stop of stops) {
        const item = document.createElement('li');
        item.append(element('span', stop.stopName), element('small', stop.minutesFromStart + ' мин'));
        list.append(item);
    }
    section.append(list);
    return section;
}

function renderSchedule(times) {
    const section = document.createElement('section');
    section.append(element('h3', 'Расписание'));
    if (!times.length) {
        section.append(element('p', 'Расписание ещё не добавлено.'));
        return section;
    }
    section.append(element('small', 'Ежедневно с первой остановки · Время Алматы'));
    const grid = document.createElement('div');
    grid.className = 'times';
    for (const item of times) {
        const value = item.departureTime;
        grid.append(element('time', value.endsWith(':00') ? value.slice(0, 5) : value));
    }
    section.append(grid);
    return section;
}

async function select(route) {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    selected = route;
    history.replaceState(null, '', '?id=' + route.id);
    for (const button of lines.children) {
        button.setAttribute('aria-pressed', String(button.dataset.id === String(route.id)));
    }
    details.hidden = false;
    const content = element('div', 'Загружаем остановки и расписание…');
    details.replaceChildren(routeTitle(route, 'h2'), content);
    try {
        const path = 'routes/' + route.id;
        const [points, times] = await Promise.all([
            getJson(path + '/stops', controller.signal),
            getJson(path + '/schedule', controller.signal)
        ]);
        if (!controller.signal.aborted) content.replaceChildren(renderStops(points), renderSchedule(times));
    } catch (error) {
        if (!controller.signal.aborted) showError(content, error, () => select(route));
    }
}

function renderList() {
    const query = filter.value.toLowerCase().trim().replace(/^№\s*/, '');
    const matches = routes.filter(route =>
        [route.number, route.name, route.direction].some(value => value.toLowerCase().includes(query)));
    lines.replaceChildren();
    if (!matches.length) {
        request?.abort();
        selected = null;
        details.hidden = true;
        lines.append(element('p', 'Маршруты не найдены.'));
        return;
    }
    for (const route of matches) {
        const button = document.createElement('button');
        button.dataset.id = route.id;
        button.setAttribute('aria-pressed', String(route === selected));
        button.append(routeTitle(route, 'strong'));
        button.addEventListener('click', () => {
            select(route);
            if (matchMedia('(max-width: 800px)').matches) details.scrollIntoView({ block: 'start' });
        });
        lines.append(button);
    }
    if (!matches.includes(selected)) select(matches.find(route => route.id === requestedId) || matches[0]);
}

async function loadRoutes() {
    lines.textContent = 'Загружаем маршруты…';
    try {
        const items = await getJson('routes');
        routes = items.filter(route => route.isActive);
        filter.disabled = false;
        renderList();
    } catch (error) {
        showError(lines, error, loadRoutes);
    }
}

filter.addEventListener('input', renderList);
loadRoutes();

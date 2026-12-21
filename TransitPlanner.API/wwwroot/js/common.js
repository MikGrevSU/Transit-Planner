const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');
const form = document.querySelector('#plan');
const from = document.querySelector('#from');
const to = document.querySelector('#to');
const time = document.querySelector('#time');
const notice = document.querySelector('#notice');

function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
        setMenu(false);
        menu.focus();
    }
});
document.addEventListener('click', event => {
    if (!event.target.closest('header')) setMenu(false);
});

function setCurrentTime() {
    time.value = new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date());
    notice.textContent = '';
}

setCurrentTime();
document.querySelector('#now').addEventListener('click', setCurrentTime);
document.querySelector('#swap').addEventListener('click', () => {
    [from.value, to.value] = [to.value, from.value];
    notice.textContent = '';
});

form.addEventListener('input', () => { notice.textContent = ''; });
form.addEventListener('submit', event => {
    event.preventDefault();
    if (!from.value.trim() || !to.value.trim()) {
        notice.textContent = 'Введите названия обеих остановок.';
    } else if (from.value.trim().toLowerCase() === to.value.trim().toLowerCase()) {
        notice.textContent = 'Выберите разные остановки.';
    } else {
        notice.textContent = 'Поиск маршрутов пока недоступен. Сервис ещё в разработке.';
    }
});

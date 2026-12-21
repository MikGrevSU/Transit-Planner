const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');


function addPage(path, title, before = null) {
    const link = document.createElement('a');
    link.href = path;
    link.textContent = title;
    if (location.pathname === path) link.setAttribute('aria-current', 'page');
    navigation.insertBefore(link, before);
}

addPage('/developers.html', 'Разработчикам', navigation.querySelector('[href="/swagger"]'));
addPage('/admin.html', 'Управление');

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

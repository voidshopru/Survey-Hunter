'use strict';

let API = (localStorage.getItem('sh_api_url') || '').replace(/\/$/, '');

const $ = s => document.querySelector(s);

const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

let surveys = [];
let providers = [];
let toastTimer;

function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function api(path, options = {}) {
    return fetch(`${API}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });
}

function renderSurveys() {
    const sort = $('#sort').value;
    const items = [...surveys];

    if (sort === 'reward') items.sort((a, b) => b.reward - a.reward);
    if (sort === 'time') items.sort((a, b) => a.minutes - b.minutes);

    $('#count-surveys').textContent = items.length;

    $('#survey-list').innerHTML = items.length
        ? items.map(s => `
            <article class="survey-card">
                <div class="survey-top">
                    <div>
                        <h3>${safe(s.title)}</h3>
                        <div class="meta">
                            <span class="pill">${safe(s.provider)}</span>
                            <span class="pill">${s.minutes} мин</span>
                            <span class="pill">
                                ${s.source === 'official_api'
                                    ? 'Официальный API'
                                    : 'Добавлен вручную'}
                            </span>
                        </div>
                    </div>
                    <div class="reward">
                        ${Number(s.reward).toLocaleString('ru-RU')}
                        ${safe(s.currency || '₽')}
                    </div>
                </div>
                <div class="survey-actions">
                    <a class="execute" href="${safe(s.url)}"
                       target="_blank" rel="noopener noreferrer">
                        ВЫПОЛНИТЬ
                    </a>
                    <button class="secondary" data-copy="${safe(s.title)}">
                        Подробнее
                    </button>
                </div>
            </article>
        `).join('')
        : `
            <div class="empty">
                <div class="empty-icon">⌕</div>
                <b>Пока нет найденных опросов</b>
                <p>
                    Здесь появятся только реальные предложения
                    из подключённых источников.
                    Сейчас API-источники ещё не настроены.
                </p>
            </div>
        `;
}

function providerStatus(s) {
    return ({
        access_required: 'НУЖЕН ДОСТУП ПАРТНЁРА',
        not_suitable_for_finding_paid_surveys: 'НЕ ПОДХОДИТ ДЛЯ ПОИСКА',
        connected: 'ПОДКЛЮЧЕНО',
        error: 'ОШИБКА'
    })[s] || String(s).toUpperCase();
}

function renderProviders() {
    $('#count-providers').textContent =
        providers.filter(p => p.status === 'connected').length;

    $('#provider-caption').textContent =
        `${providers.filter(p => p.status === 'connected').length} подключено`;

    $('#provider-list').innerHTML = providers.length
        ? providers.map(p => `
            <div class="provider">
                <div>
                    <b>${safe(p.name)}</b>
                    <small>${safe(p.kind || 'Официальный API')}</small>
                </div>
                <span class="status">
                    ${safe(providerStatus(p.status))}
                </span>
            </div>
        `).join('')
        : `
            <div class="provider">
                <div>
                    <b>Нет подключённых источников</b>
                    <small>
                        Добавим первую интеграцию после проверки
                        официальной документации и условий.
                    </small>
                </div>
                <span class="status">ОЖИДАНИЕ</span>
            </div>
        `;
}

async function load() {
    try {
        const [sr, pr, st] = await Promise.all([
            api('/api/surveys'),
            api('/api/providers'),
            api('/api/scan/status')
        ]);

        if (!sr.ok || !pr.ok || !st.ok) {
            throw Error('API недоступен');
        }

        surveys = await sr.json();
        providers = await pr.json();

        const status = await st.json();

        $('#last-scan').textContent = status.checked_at
            ? new Date(status.checked_at).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit'
            })
            : '—';

        $('#scan-message').textContent =
            status.message || 'Запусти поиск подключённых источников.';

        $('#scan-state').textContent =
            status.status === 'no_sources'
                ? 'НЕТ ИСТОЧНИКОВ'
                : status.status === 'completed'
                    ? 'ЗАВЕРШЁН'
                    : 'ОЖИДАНИЕ';

    } catch (e) {
        surveys = JSON.parse(
            localStorage.getItem('sh_local_surveys') || '[]'
        );

        providers = [];

        $('#scan-message').textContent = API
            ? 'Не удалось связаться с сервером. Проверь адрес API и доступность хостинга.'
            : 'Сервер пока не подключён. Для реального автопоиска запусти backend и укажи его адрес в настройках сборки.';

        $('#scan-state').textContent = 'ОФЛАЙН';
    }

    renderSurveys();
    renderProviders();
}

$('#scan-button').addEventListener('click', async () => {
    const b = $('#scan-button');

    b.disabled = true;
    b.innerHTML = '<span>◌</span> ИЩУ ИСТОЧНИКИ…';

    try {
        const r = await api('/api/scan', { method: 'POST' });

        if (!r.ok) throw Error();

        const result = await r.json();

        toast(result.message);
        await load();

    } catch (e) {
        toast('Не удалось запустить поиск: сервер недоступен.');
    } finally {
        b.disabled = false;
        b.innerHTML = '<span>⌕</span> ЗАПУСТИТЬ ПОИСК';
    }
});

$('#sort').addEventListener('change', renderSurveys);

document.addEventListener('click', e => {
    const btn = e.target.closest('[data-copy]');

    if (btn) {
        const item = surveys.find(
            s => s.title === btn.dataset.copy
        );

        if (item) {
            toast(
                `${item.provider}: около ${item.minutes} мин. Вознаграждение зависит от подтверждения площадки.`
            );
        }
    }
});

$('#api-settings').addEventListener('click', () => {
    const current = localStorage.getItem('sh_api_url') || '';

    const value = prompt(
        'Вставь HTTPS-адрес backend, например https://survey-hunter-api.onrender.com\nОставь пустым, чтобы отключить сервер:',
        current
    );

    if (value === null) return;

    const cleaned = value.trim().replace(/\/$/, '');

    if (
        cleaned &&
        !/^https:\/\//i.test(cleaned) &&
        !/^http:\/\/localhost(:\d+)?$/i.test(cleaned)
    ) {
        toast('Укажи HTTPS-адрес сервера.');
        return;
    }

    if (cleaned) {
        localStorage.setItem('sh_api_url', cleaned);
    } else {
        localStorage.removeItem('sh_api_url');
    }

    API = cleaned;

    toast('Адрес API сохранён. Проверяю соединение…');

    load();
});

load();

async function requestJson(path, signal) {
    let response;
    try {
        response = await fetch('/api/' + path, { signal });
    } catch (error) {
        if (signal?.aborted) throw error;
        throw new Error('Сервер недоступен. Проверьте подключение.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(data?.detail || 'Не удалось получить данные. Код ' + response.status);
    }
    return data;
}

export async function getJson(path, signal) {
    const data = await requestJson(path, signal);
    if (!Array.isArray(data)) throw new Error('Сервер вернул неожиданный ответ.');
    return data;
}

export async function getPlan(query, signal) {
    const data = await requestJson('journeys/plan?' + query, signal);
    if (!Array.isArray(data?.journeys)) throw new Error('Сервер вернул неожиданный ответ.');
    return data;
}

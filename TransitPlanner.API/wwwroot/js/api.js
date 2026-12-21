export async function getJson(path, signal) {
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
    if (!Array.isArray(data)) throw new Error('Сервер вернул неожиданный ответ.');
    return data;
}

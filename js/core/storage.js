// На GitHub Pages у тестовой и основной игры один домен. Сохраняем прежние ключи основной игры.
export const storagePrefix = new URL(import.meta.url).pathname.startsWith('/owl-tower-school-dev/') ? 'dev-' : '';

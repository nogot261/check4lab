# check4lab

Небольшое HTTP-приложение для лабораторной работы.

## Маршруты

- `GET /login` — возвращает Moodle-логин `dieuvina`;
- `GET /id/{N}` — выполняет GET-запрос к `https://nd.kodaktor.ru/users/{N}` и возвращает поле `login`;
- `GET /healthz` — проверка состояния для Render.

В запросе к `nd.kodaktor.ru` заголовок `Content-Type` не отправляется.

## Локальный запуск

Требуется Node.js 22 или новее.

```bash
npm start
```

Приложение будет доступно на `http://localhost:10000`.

## Тесты

```bash
npm test
```

Интеграционный тест также проверяет отсутствие заголовка `Content-Type` в исходящем запросе.

## Docker

```bash
docker build -t check4lab .
docker run --rm -p 10000:10000 check4lab
```

## Render

Репозиторий содержит `render.yaml` для бесплатного Docker Web Service. В Render выберите **New → Blueprint**, подключите `nogot261/check4lab` и подтвердите создание сервиса.

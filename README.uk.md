# quickpoll

[English](README.md) · [Українська](README.uk.md)

> Вебзастосунок для миттєвих опитувань у реальному часі з живим оновленням результатів через WebSocket, світлою/темною темою та підтримкою EN/UK інтерфейсу.

## Можливості

- **Оновлення в реальному часі:** Миттєва анімація відсотків і шкали голосів через WebSocket.
- **Швидке створення опитувань:** Одиночний або множинний вибір із 2–10 варіантами відповіді.
- **Прямі посилання:** Генерація короткого посилання (`?poll=xyz`) для поширення опитування.
- **Світла й темна теми + EN/UK інтерфейс:** Адаптивний UI зі збереженням теми та мови в `localStorage`.
- **Асинхронний бекенд:** FastAPI, SQLAlchemy 2.0 та `aiosqlite`.

## Швидкий старт

### Через Docker Compose

```bash
docker compose up --build
```

Фронтенд доступний на `http://localhost:3000`, FastAPI бекенд — на `http://localhost:8000`.

### Локальний запуск

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd ../frontend
npm install
npm run dev
```

Vite dev-сервер відкриється на `http://localhost:3000` (порт задано у `frontend/vite.config.js` замість стандартного `5173`, із проксі `/api` та `/ws` на `http://localhost:8000`).

### Запуск тестів

```bash
pip install -r backend/requirements-dev.txt
pytest -v backend/tests/
```

## Ліцензія

[MIT](LICENSE)

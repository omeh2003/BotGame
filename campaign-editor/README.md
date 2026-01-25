# Campaign Editor

Визуальный редактор для создания и редактирования кампаний RPG бота.

## Возможности

- Визуализация узлов кампании как интерактивного графа
- Редактирование узлов: текст, теги, эффекты, опции
- Редактирование условий и проверок навыков
- Управление предметами (items)
- Управление таблицами лута (tables)
- Редактирование метаданных кампании (manifest)
- Автоматическое сохранение позиций узлов на графе

## Запуск через Docker

```bash
cd campaign-editor
docker-compose up -d
```

Редактор будет доступен по адресу: http://localhost:3000

## Локальная разработка

### Требования

- Node.js 18+
- npm или yarn

### Установка

```bash
cd campaign-editor
npm install
```

### Запуск в режиме разработки

```bash
npm run dev
```

Это запустит:
- Frontend (Vite) на http://localhost:5173
- Backend (Express) на http://localhost:3000

### Сборка

```bash
npm run build
```

## Структура проекта

```
campaign-editor/
├── src/
│   ├── client/           # React frontend
│   │   ├── components/   # UI компоненты
│   │   ├── store/        # Zustand store
│   │   ├── api/          # API клиент
│   │   ├── types/        # TypeScript типы
│   │   └── styles/       # CSS стили
│   └── server/           # Express backend
│       ├── routes/       # API маршруты
│       └── services/     # Сервисы (работа с файлами)
├── public/               # Статические файлы
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## API Endpoints

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/campaigns` | Список кампаний |
| GET | `/api/campaigns/:id` | Получить кампанию |
| PUT | `/api/campaigns/:id/manifest` | Сохранить manifest.json |
| PUT | `/api/campaigns/:id/nodes` | Сохранить nodes.json |
| PUT | `/api/campaigns/:id/items` | Сохранить items.json |
| PUT | `/api/campaigns/:id/tables` | Сохранить tables.json |

## Технологии

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Граф**: React Flow (@xyflow/react)
- **State Management**: Zustand
- **Backend**: Express.js
- **Контейнеризация**: Docker

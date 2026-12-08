# STATE — текущее состояние и карта проекта

Файл для быстрого входа в контекст без чтения всего репозитория. README — общее
описание и запуск, plan.md — решения и ход работ. Все три файла теперь
отслеживаются git (из `.gitignore` исключены).

## Статус на 2026-12-08

- Ветка `main` синхронизирована с `origin/main`: пуш `cb641a1`…`2639253` и
  коммита с документацией выполнен 2026-12-08. `plan.md`, `README.md` и
  `STATE.md` отслеживаются git.
- Проверки зелёные: `tsc --noEmit` без ошибок, клиент — 20 наборов / 105 тестов,
  сервер — 72 теста.
- Работающий фон: сервер на `:5000` (nodemon, `npm run dev`), клиент на `:3000`
  (прокси CRA).
- JWT-секреты вынесены в env (`dotenv`), захардкоженных нет: `Server/.env`
  (локальный, в `.gitignore`) и `Server/.env.example` (в git). `npm run dev` —
  разработка, `npm start` — production (`NODE_ENV=production`, без `.env`/
  переменных не стартует). Ротация секретов уже выполнена, старые сессии сброшены.
- Текущая позиция: все пункты плана закрыты. Мобильная версия — шапка с
  гамбургером (этап 1), каркас/авторизация (этап 2), таблицы → карточки (этап 3),
  тулбар/пагинация/формы (этап 4), главная и справочники (этап 5); проверка на
  320–1024 px и в ландшафте пройдена. Root со случайным паролем и принудительной
  сменой (п.5) и убранная подсказка на логине (п.6) сделаны 2026-12-08.
  Финальные проверки (2026-12-08): tsc чистый, клиент 20/105, сервер 72; в
  браузере на 1440×900 и 360×640 все страницы без горизонтального скролла и
  ошибок в консоли.
- Валидация полей закрыта 2026-12-08: см. раздел «Валидация полей — этап
  закрыт» ниже. Изменения этапа закоммичены вместе с документацией.
- Тесты отделены от рабочих файлов: клиент — `client/src/__tests__/` (20
  наборов / 105 тестов), сервер — `Server/test/*.test.js` + `Server/test/helpers.js`;
  `Server/testUtils/` удалён.
- Root: пароль генерируется при первичном сиде/`reset-db` (16 символов,
  `crypto.randomBytes(12).toString('base64url')`), печатается в консоль один раз;
  `ROOT_PASSWORD` в env отменяет генерацию и принудительную смену. Флаг
  `users.mustChangePassword` при входе разрешает только `/user/me*`, остальное —
  403 `PASSWORD_CHANGE_REQUIRED`; смена пароля снимает флаг.
- Открытые хвосты:
  - сообщение commit `90b3c51` упоминает scrypt и запрет ТО для списанного
    оборудования, но в диффе только клиентская авторизация: кода scrypt и этого
    запрета в ветке нет (историю не переписывали);
  - `ForcePasswordChange.tsx` использует inline-стили (margin/width) вместо
    классов — косметика, при желании вынести в `auth.css`;
  - локальная БД сброшена 2026-12-08 (перед коммитом этапа): root создан
    заново со случайным 16-символьным паролем и флагом `mustChangePassword`;
    пароль напечатан в консоль при сбросе и сохранён локально вне git
    (`~/.local/state/opencode/projects/Webka/root-password.txt`), в
    документации его нет. При первом входе root обязан сменить пароль.

## Клиент (`client/src`)

### Вход и маршрутизация

| Файл | Роль |
| --- | --- |
| `index.tsx` | `createRoot`, порядок импорта стилей, провайдеры: BrowserRouter → Theme → Confirm → Alert → ErrorBoundary → App |
| `App.tsx` | загрузка сессии (`GET /user/me`), `loading`/`sessionError`, обработка события `auth:expired`, маршруты, `ProtectedLayout` с Navbar |
| `components/layout/Navbar.tsx` | sticky-вкладки (`/`, `/equipment`, `/requests`, `/operations`, `/directory`, `/audits`, `/users` для admin/root), профиль, тема, выход; на ≤768px — гамбургер с `aria-expanded`, меню закрывается после перехода, по Esc и при ширине > 768 |
| `components/layout/ErrorBoundary.tsx` | ловит ошибки рендера |
| `components/layout/ErrorView.tsx` | страница ошибки с повтором; используется и для 403 |
| `components/layout/NotFoundView.tsx` | 404 с учётом роли |

Маршруты: `/login`, `/register` (авторизованного редиректит на `/`); защищённые —
`/`, `/equipment`, `/requests`, `/operations/:section`
(`maintenance|transfers|orders`, `/operations` → maintenance), `/directory`,
`/audits`, `/profile`, `/users` (только admin/root, иначе ErrorView 403), `*` → 404.

### Слой API

| Файл | Содержимое |
| --- | --- |
| `api/http.ts` | `request<T>`, `ApiError`; `credentials: 'include'`; JSON; таймаут 15 с; при 401 один повтор после `POST /auth/refresh` (кроме `/auth/*`), затем событие `auth:expired`; 204 → undefined |
| `api/auth.ts` | login, refresh, logout, register |
| `api/users.ts` | me, updateProfile, changePassword, getUsers, updateRole, deleteUser, resetDb |
| `api/equipment.ts` | getAll, getById, create, update, delete |
| `api/requests.ts` | getAll, create, updateStatus |
| `api/directory.ts` | CRUD departments/locations/categories/suppliers + audits |
| `api/operations.ts` | ТО, перемещения, заказы (get/create/updateStatus) |
| `api/index.ts` | реэкспорт всех API + `ApiError`, `request` |

### Хуки

| Файл | Что даёт |
| --- | --- |
| `useDashboard.ts` | 5 коллекций для главной (`Promise.all`) |
| `useEquipment.ts` | оборудование + категории + локации, CRUD |
| `useRequests.ts` | заявки + оборудование для формы, create/updateStatus |
| `useMaintenance.ts` / `useTransfers.ts` / `useOrders.ts` | данные раздела + справочники для формы |
| `useDirectory.ts` | 4 справочника и все CRUD-действия |
| `useAudits.ts` | инвентаризации + локации |
| `useUsers.ts` | список, роль, удаление, resetDb |
| `useForm.ts` | значения, ошибки, `isDirty`, `setField`, `replace`, `reset`, `submit` |
| `useModalForm.ts` | открытие/закрытие модалки с формой, подтверждение отмены при `dirty` |
| `useTableControls.ts` | поиск, фильтры, сортировка, пагинация (клиентские) |
| `usePasswordStrength.ts` | debounce 400 мс + `pending`, предыдущая оценка сохраняется |

Общий шаблон загрузки: `loading` + `error` + `reload()` в `useCallback` и `useEffect`.

### Компоненты

| Папка | Файлы и роль |
| --- | --- |
| `auth/` | `LoginView` (логин, `submitting`), `RegisterView` (логин/пароль/подтверждение/ФИО, индикатор надёжности, блокировка кнопки при `passwordPending \|\| submitting`), `ForcePasswordChange` (экран принудительной смены временного пароля root) |
| `home/` | `HomeTab`, `AttentionList` («требует внимания»), `RecentRequests` (5 последних; сотруднику — только свои), `QuickActions` |
| `equipment/` | `EquipmentTab` (список + тулбар + пагинация), `EquipmentForm` (создание — только начальные статусы; правка — текущий + следующие), `EquipmentTable` (sort/status actions) |
| `requests/` | `RequestsTab` (форма + таблица + фильтры), `RequestForm`, `RequestsTable` |
| `operations/` | `OperationsTab` (подразделы), `*Tab` — данные и обработчики, `*Section` — форма/таблица/пагинация |
| `directory/` | `DirectoryTab` (4 карточки), `AuditsTab` (отдельная страница), `DepartmentsCard`, `LocationsCard`, `CategoriesCard`, `SuppliersCard`, `AuditsCard` — карточка с локальной формой, поиском и пагинацией |
| `profile/` | `ProfileTab` — ФИО/подразделение и смена пароля (две формы `useForm`) |
| `users/` | `UsersTab`, `UsersTable`, `ResetDatabaseCard` (виден только root) |
| `ui/` | `Modal`, `FormField`, `PasswordInput`, `SlideReveal`, `ListToolbar`, `SortHeader`, `Pagination`, `StatusActions`, `StatusBadge`, `Loading`, `ConfirmDialog`, `ThemeSwitcher` |

Контексты: `ThemeContext` (`light|dark|system`, `localStorage.theme`, `data-theme`),
`AlertContext` (тосты, `showAlert`/`showApiError`), `ConfirmContext` (промис-подтверждение).

### Конфиг и утилиты

- `config/statusMachine.ts` — клиентская копия графа переходов + подписи кнопок,
  тон danger/primary, тон бейджей. **Синхронизировать с `Server/stateMachine.js`.**
- `config/lists.ts` — перечисления для фильтров и веса сортировки
  (`PRIORITY_RANK`, `REQUEST_STATUS_RANK`, `USER_ROLE_RANK`), `ROLE_OPTIONS`.
- `utils/roles.ts` — `isManagerRole`, `isAdminRole`, `roleLabel`.
- `utils/validation.ts` — `requiredText`, `minTextLength`, `maxTextLength`,
  `nonNegativeNumber`, `collect`.
- `utils/people.ts` — `displayPerson(fullName, fallback)`.
- `utils/apiErrors.ts` — заголовок/текст/тон для 0, 400, 401, 403, 404, 409, 413,
  422, 429, 500, 502, 503, 504.
- `utils/passwordStrength.ts` — zxcvbn с ru/common словарями; оценка → класс/ширина/подсказка.

### Стили (`styles/`)

`theme.css` (палитры, CSS-переменные) → `base.css` (каркас, шапка, кнопки, карточки,
таблицы, danger-zone) → `auth.css`, `forms.css` (поля, пароль, бегущая полоса
проверки), `lists.css` (тулбар, таблица, пагинация), `ui.css` (бейджи, статус-кнопки,
спиннер), `toasts.css`, `error.css`, `users.css`, `home.css`.
Порядок импорта задан в `index.tsx` и влияет на каскад.

### Особенности клиента

- Тяжёлые формы (оборудование, заявки, ТО, перемещения, заказы) открываются в
  `Modal` из `ListToolbar`; справочники и инвентаризация — inline. При изменённых
  полях закрытие подтверждается (`useModalForm` + `useForm.isDirty`).
- Мобильная шапка (≤768px): `.tabs`/`.profile` скрыты, включён `.menu-toggle`
  (виден только в этом диапазоне), открытое меню — блок в потоке (не overlay) с
  тач-таргетами 44px; `.auth-box` — `width:100%; max-width:340px`.
- Таблицы на ≤480px — карточки: `td[data-label]` даёт подпись через
  `::before`, `thead` скрыт, `.table-scroll` без горизонтального скролла;
  ячейка действий без подписи, кнопки 44px. 481–1024px — обычная таблица со
  скроллом внутри `.table-scroll`. `data-label` обязателен у новых `<td>`.
- На ≤480px тулбар (поиск, фильтры, «Сбросить», кнопка действия) — на всю
  ширину с тач-таргетами 44px; пагинация — диапазон/размер страницы, под ними
  только стрелки 44px (номера скрыты); `.form-row` в одну колонку, поля и
  кнопки на всю ширину и 44px; в колонке `.field-grow` теряет
  `flex-basis: 240px` (иначе высота поля 240px).
- На ≤480px главная (`.home-grid`, `.quick-links`) и справочники (`.grid-3`) —
  одна колонка `minmax(0, 1fr)`; подписи «требует внимания»/«последние заявки»
  и мета справочников переносятся (`overflow-wrap: anywhere`), длинные строки
  без пробелов не расширяют страницу. На 320px главная без скролла.
- Скроллбары в цветах темы: `html { scrollbar-color: var(--line-strong)
  transparent }` (свойство наследуется на все контейнеры). У `.directory-list`
  `padding-right: 10px`: в Chromium с overlay-скроллбарами (Helium) полоса не
  резервирует место и иначе наезжает на текст.
- `useTableControls`: по умолчанию 10 записей (10/25/50), карточки справочников —
  6 и `compact`-пагинация. Сортировка строк — `localeCompare('ru', { numeric: true })`.
- zxcvbn вызывается только после паузы 400 мс; при `pending` кнопка регистрации
  `disabled` и `aria-busy`, показывается «Проверяем пароль…».
- `useForm` не валидирует на каждый символ — только `submit` и ручные вызовы.
- Ошибки API показывает родитель; форма после `catch` остаётся заполненной.

## Сервер (`Server`)

### Каркас

| Файл | Роль |
| --- | --- |
| `server.js` | `dotenv` → `initDb()` → `app.listen(PORT \|\| 5000)`; .env читается до `app` |
| `app.js` | json 1mb, cookies, CORS (`origin: true`, credentials), монтаж роутеров, 404, обработчик ошибок (400 JSON, 413 размер, иначе `err.status`/500) |
| `constants.js` | роли и группы (`ASSIGNABLE_ROLES`, `MANAGER_ROLES`, `ADMIN_ROLES`), перечисления статусов, TTL и имена cookie |
| `config/secrets.js` | JWT-секреты из env; dev/test — случайные на процесс, production без env — ошибка старта |
| `stateMachine.js` | `TRANSITIONS`, `EQUIPMENT_INITIAL_STATUSES`, `canTransition`, `getNextStatuses` |
| `middleware/auth.js` | access → отзыв `jti` → чтение пользователя из БД → иначе refresh → новый access в cookie; кладёт `userId/userLogin/userRole`; при `mustChangePassword` пропускает только `/user/me*`, остальное — 403 `PASSWORD_CHANGE_REQUIRED` |
| `middleware/requireRole.js` | 403 по списку ролей |
| `utils/jwt.js` | access 15 мин (с `jti`), refresh 7 дней |
| `utils/passwords.js` | `sha256$salt$hash`, `timingSafeEqual`, авто-апгрейд старого хэша |
| `utils/dbErrors.js` | `isUniqueError`, `isForeignKeyError`, `uniqueMessage` |

### Роутеры и права

| Путь | Права | Детали |
| --- | --- | --- |
| `POST /auth/login` | публично | пара cookie, refresh в `tokens` (одна запись на пользователя) |
| `POST /auth/refresh` | нужен refresh-cookie | перевыпуск пары |
| `DELETE /auth/logout` | публично | `jti` в `revoked_access_tokens`, refresh удаляется |
| `POST /user/register` | публично | роль всегда `employee`, логин ≥3, пароль ≥6, ФИО ≤120 |
| `GET/PATCH /user/me`, `PATCH /user/me/password` | авторизованные | смена пароля чистит остальные refresh и снимает `mustChangePassword` |
| `GET /user` | admin/root | без паролей |
| `PATCH /user/:id/role` | admin/root | нельзя себе, нельзя root, admin не трогает admin/root |
| `DELETE /user/:id` | admin/root | те же ограничения |
| `POST /user/reset-db` | **root** | `resetDb()` + очистка cookie |
| `GET /api/equipment[/:id]` | авторизованные | JOIN категории/локации/подразделения |
| `POST/PUT/DELETE /api/equipment[/:id]` | manager+ | проверка ссылок, UNIQUE инв. номера, граф статусов; `commissioningDate` не затирается, если поле не передано |
| `GET/POST /api/requests`, `PATCH /api/requests/:id` | авторизованные | employee видит свои (фильтр по логину) и может только «Отменено»; смена статуса по графу |
| `/api/directory/{departments,locations,categories,suppliers}` | GET — все, запись — manager+ | UNIQUE → 409; FK при удалении departments/locations → 409 |
| `/api/directory/audits` | GET — все, POST/PATCH — manager+ | статус по графу `audit`; аудитор по умолчанию — логин |
| `/api/operations/maintenance` | GET — все, POST/PATCH — manager+ | статус по графу `maintenance`, `endDate` при завершении |
| `/api/operations/transfers` | GET — все, POST/PATCH — manager+ | нельзя списанное и ту же локацию; локация оборудования меняется только при `Принято` |
| `/api/operations/orders` | GET — все, POST/PATCH — manager+ | создаётся в «Черновик», номер UNIQUE |

Правило: в `routes/` нет SQL; роут валидирует вход (поля, перечисления, ссылки) и
вызывает `db/*`. Ответы об ошибках — `{ message }`.

### Слой БД (`db/`)

| Файл | Что делает |
| --- | --- |
| `connection.js` | `openDb()` по `DB_FILE` или `db.sqlite`, `PRAGMA foreign_keys = ON` |
| `db.js` | `initDb()` (schema → migrations → seed), `getDb()`, `resetDb()`, реэкспорт паролей |
| `schema.js` | 13 таблиц `CREATE TABLE IF NOT EXISTS` |
| `migrations.js` | `addColumnIfMissing`: users.fullName/departmentId/mustChangePassword, equipment.serialNumber/categoryId/locationId/purchaseCost/commissioningDate, requests.equipmentId |
| `seed.js` | демо-данные, если таблица пуста (3 подразделения, 4 локации, 4 категории, 3 пользователя + root, 2 поставщика, 4 единицы, 3 заявки, 3 ТО, 3 перемещения, 3 заказа, 2 инвентаризации); root — `ROOT_PASSWORD` или случайный пароль с флагом `mustChangePassword`, печать в консоль |
| `users.js` | CRUD пользователей, роли, профиль (без паролей в выборках списка), `clearMustChangePassword` |
| `tokens.js` | refresh (одна запись на user), отзыв/проверка `jti`, очистка истёкших |
| `equipment.js` | список/карточка с JOIN, CRUD |
| `requests.js` | список с JOIN (equipmentName, invNumber, applicantName), create/updateStatus |
| `maintenance.js`, `transfers.js`, `orders.js` | журналы/операции; перемещение при `Принято` двигает `equipment.locationId` |
| `departments.js`, `locations.js`, `categories.js`, `suppliers.js`, `audits.js` | справочники и инвентаризации |

Таблицы и связи: `departments ← locations/users`; `categories ← equipment`;
`locations ← equipment/transfers/inventory_audits`; `equipment ← requests/
maintenance_logs/transfers`; `suppliers ← orders`; `users ← tokens`.
`requests.applicant` и `transfers.transferredBy`/`orders.createdBy` — текстовые
логины, а не FK. Каскады: удаление единицы → её ТО и перемещения; удаление локации →
инвентаризации; удаление пользователя → его refresh-токены.

## Сквозные потоки

1. **Сессия.** `App` → `GET /user/me`; 401 = просто «не вошёл». Истёк access →
   `authMiddleware` сам обновляет по refresh; если refresh невалиден, `http.ts`
   кидает событие `auth:expired` → `App` сбрасывает пользователя. При
   `mustChangePassword` `App` рендерит только `ForcePasswordChange`.
2. **Список.** `use*` грузит данные → `useTableControls` фильтрует/сортирует/режет
   на страницы → `ListToolbar`/`SortHeader`/`Pagination` управляют этим состоянием.
3. **Мутация.** Обработчик в `*Tab` → api → тост успеха + `reload()`; ошибка →
   `showApiError`, форма остаётся для исправления.
4. **Статус.** UI рисует кнопки по `getStatusActions` (клиентский граф) → PATCH →
   сервер независимо проверяет `canTransition` и отвечает 409 со списком доступных.
5. **Удаление.** `ConfirmProvider` → DELETE → тост + `reload()`; FK-конфликт → 409.

## Тесты и проверки

- Клиент: `CI=true npx react-scripts test --watchAll=false` (20 / 90), плюс
  `npx tsc --noEmit`. Тесты — в `client/src/__tests__/` с зеркальной структурой
  (`api/`, `components/`, `config/`, `hooks/`, `utils/`). Конфиг Jest в
  `client/package.json`: `resetMocks: true` (реализации моков задавать в
  `beforeEach`), маппинг `react-router/dom` и словари zxcvbn.
- Сервер: `npm test` (61). `test/helpers.js` ставит `DB_FILE=':memory:'` и
  `ROOT_PASSWORD='root123'` **до** импорта подключения/приложения, поднимает
  приложение на свободном порту, даёт cookie-jar (`createClient`).
- Тестовые наборы клиента: auth (Login/Register), directory (DirectoryTab/
  LocationsCard), home (QuickActions), profile, requests (RequestsTable), users
  (UsersTable), Navbar, App, useTableControls, usePasswordStrength, statusMachine,
  validation, people, roles, apiErrors, http.

## Грабли, о которых легко забыть

- JWT-секреты — в env; в dev без `.env` генерируются на процесс (сессии живут до
  перезапуска). CORS без allow-list; нет rate limit/helmet/CSRF.
- Одна refresh-сессия на пользователя: вход со второго устройства убивает refresh
  первого (access живёт до 15 минут).
- `authMiddleware` перечитывает пользователя из БД — смена роли/удаление действуют
  мгновенно; при этом logout отзывает только конкретный `jti`.
- Root-пароль: `ROOT_PASSWORD` в env — используется как есть без флага; без env
  генерируется 16 символов, печатается в консоль один раз, флаг
  `mustChangePassword` блокирует всё, кроме `/user/me*` (403 с кодом).
  `reset-db` создаёт root заново (новый пароль/флаг). Клиент при флаге показывает
  только экран `ForcePasswordChange`. Локальная `db/db.sqlite` сброшена
  2026-12-08; root — временный пароль из консоли/локального файла, флаг активен.
- Граф статусов продублирован (сервер + клиент) — менять синхронно.
- `equipment` PUT: если `commissioningDate` отсутствует в теле — значение
  сохраняется, если передан `null` — очищается.
- Заявки: employee не может одобрять; `applicant` подменяется только для manager+.
- Перемещение меняет локацию только после `Принято`, а `fromLocationId` фиксируется
  при создании.
- Клиентская пагинация: сервер отдаёт всё сразу.
- `client/README.md` — стандартная заготовка CRA, не документация проекта.
- В git не входят: БД, `node_modules`, `build`, `.env` (`plan.md`, `README.md` и `STATE.md` отслеживаются).

## Валидация полей — этап 2026-12-08 (закрыт)

Подробности и итог — в `plan.md`, раздел «Этап: валидация полей ввода».

- Клиент: `utils/validation.ts` (санитайзеры/проверки, включая `sanitizePerson`/
  `isPerson`/`personError`), `useForm` (`touched`, `isValid`,
  `hasVisibleErrors`, blur/submit), маски и блокировка кнопок во всех формах;
  телефон — `imask` + `react-imask` (в `client/package.json`, проверено
  `npm ls`: 7.6.1).
- Сервер: `Server/utils/validation.js` (`isPerson`, номер заказа только
  латиница, деньги ≤ 1 000 000 000 000), те же правила в роутах equipment,
  requests, operations, directory, user/profile; регистронезависимая
  уникальность инв. номера и номера заказа; нормализация телефона/email/ИНН.
- Решения: номер заказа — латиница/цифры/`-`/`/`; ФИО, руководитель и
  контактное лицо — только буквы одного алфавита, пробел, дефис, точка;
  деньги — 13 цифр с проверкой верхней границы.
- Сид: валидные ИНН (`7701123451`, `7812987658`), короткие коды помещений.
- БД сброшена: демо-данные валидны, root получил новый временный пароль и флаг
  смены (пароль локально вне git). Grandfather не понадобился — легаси-записей
  больше нет.
- Проверки: `tsc --noEmit` чисто, клиент 20 наборов / 105 тестов, сервер
  72 теста. В браузере (manager) проверены `/operations/orders`, `/profile`,
  подразделения и поставщики: фильтры/маски/подсказки, блокировка кнопок при
  видимых ошибках.
- Тултипы ошибок: `FormField` сам выбирает сторону (сверху/снизу) по свободному
  месту в ближайшем контейнере со скроллом и сдвигает по горизонтали — раньше
  у первого ряда полей в модалке текст обрезался верхней границей `.modal-body`.
- Строгие маски ввода: символ, невозможный в текущей позиции, не появляется —
  инв. номер (7-я буква, цифра до дефиса, буква после цифр без дефиса, чужая
  раскладка), код (второй дефис, чужая кириллица/латиница), помещение (ведущие
  `- . /`, смешение алфавитов), номер заказа (ведущие `- /`, кириллица),
  ФИО/руководитель/контактное лицо (цифры, чужая раскладка), email (пробелы,
  второй `@`, недопустимые символы в домене), серийник (ведущая пунктуация),
  ИНН (не цифры), деньги (второй разделитель, 3-й знак, 14-я цифра).
- Изменения этапа закоммичены; push не делался.

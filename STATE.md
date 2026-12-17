# STATE — текущее состояние и карта проекта

Файл для быстрого входа в контекст без чтения всего репозитория. README — общее
описание и запуск, plan.md — решения и ход работ. Все три файла теперь
отслеживаются git (из `.gitignore` исключены).

## Статус на 2026-12-17 (актуально)

- **Покрытие тестами поднято до 90%+ по всем метрикам (2026-12-17).**
  - Клиент (`CI=true npx react-scripts test --watchAll=false --coverage`,
    встроенный coverage Jest / Istanbul): **63 набора / 241 тест**, все зелёные;
    покрытие — **97.80% statements**, **98.29% branches**, **96.66% functions**,
    **97.94% lines**. Добавлены тесты граничных ветвей для компонентов,
    справочников, операций, заявок, пользователей, авторизации, главной,
    навигации, профиля, UI-компонентов, контекстов, apiErrors и reportWebVitals
    (`client/src/__tests__/...`).
  - Сервер (`NODE_ENV=test node --experimental-test-coverage --test "test/*.test.js"`,
    встроенный `node --experimental-test-coverage` / V8 coverage):
    **91/91 тестов**, все зелёные; покрытие — **99.20% lines**,
    **96.91% branches**, **99.44% functions**. Добавлены тесты ветвей и ошибок
    `db/*`, роутов и утилит (`Server/test/{db_branches,db_init_error,routes_branches,misc_branches}.test.js`).
  - `npx tsc --noEmit` — 14 ошибок в четырёх старых тестовых файлах
    (`api/endpoints`, `DirectoryMore`, `HomeTab`, `OperationsSections`), новых
    ошибок в добавленных тестах нет.

  - Разбивка по типам: сервер — **84 интеграционных**, **7 модульных**,
    **0 smoke**; клиент — **98 модульных**, **80 компонентных**,
    **58 интеграционных**, **5 smoke** (`App.test.tsx`); автоматических E2E
    нет (UI проверялся вручную в браузере).

## Статус на 2026-12-14 (история)

- **Этап брендинга «Контур» и расширения тестов выполнен (2026-12-14).**
  - Брендинг (`appInfo.ts`, `BrandMark.tsx`, `Navbar.tsx`, `index.html`,
    `manifest.json`, `favicon.svg`, `favicon.ico`, `logo192.png`, `logo512.png`,
    `README.md`): система переименована в **«Контур»**, слоган —
    *«От склада к станку — всё на виду»*, подпись —
    *«Учёт и обслуживание оборудования лабораторий и цехов»*. Добавлен
    минималистичный векторный знак и комплект иконок в палитре проекта.
  - Авторизация и регистрация (`AuthBrand.tsx`, `LoginView.tsx`,
    `RegisterView.tsx`, `auth.css`): убрано отображение `версия 0.1.0`
    (`APP_VERSION`), вынесен общий `AuthBrand` со списком преимуществ системы,
    обновлены отступы, подзаголовки форм и фоновая подсветка; на ≤900 px блок
    преимуществ скрывается.
  - Тесты и покрытие:
    - клиент (`CI=true npx react-scripts test --watchAll=false --coverage`,
      встроенный coverage Jest / Istanbul): **45 наборов / 172 теста**, все
      зелёные; покрытие — **88.17% statements**, **79.22% branches**,
      **80.77% functions**, **89.62% lines**;
      `npx tsc --noEmit` — 13 ошибок в тестовых файлах (были до auth-изменений);
    - сервер (`NODE_ENV=test node --experimental-test-coverage --test "test/*.test.js"`,
      встроенный `node --experimental-test-coverage` / V8 coverage):
      **80/80 тестов**, все зелёные; покрытие — **89.10% lines**,
      **68.56% branches**, **98.88% functions**.
  - Локальная БД (`Server/db/db.sqlite`, вне git): наполнена расширенным
    набором демонстрационных данных (9 подразделений, 14 локаций, 10 категорий,
    9 поставщиков, 14 пользователей, 41 единица оборудования, 33 заявки,
    25 записей ТО, 21 перемещение, 19 заказов, 14 инвентаризаций); главная
    проверена в `browse` (1440×900 и 390×844).
- **Этапы P1 (`961a426`), P2 (`41367c8`) и P3 (`5f51226`, пп. 17–22) выполнены и отправлены в `origin/main`.** Подробности — ниже и в `plan.md`.
- Что сделано в P3 (2026-12-14):
  - Тени и тема (`theme.css`, `base.css`): в светлой теме `--bg` изменён на
    `#f4f2fa`, `--surface` — `#ffffff`; в тёмной теме `--shadow-sm/md/lg` и
    `--primary-shadow*` заменены на границы/внутреннюю подсветку; инпуты и
    карточки синхронизированы в transition смены темы.
  - Контраст (`theme.css`, `forms.css`, `lists.css`): `.password-strength-hint` и
    `.pager-gap` переведены на `--ink-muted`; `--ink-faint` углублён до
    `#78738f` (светлая) / `#87829e` (тёмная).
  - Модалки (`base.css`): `.modal-form-actions` и `.modal-actions` сделаны
    sticky внизу `.modal-body`, у `.modal-head` добавлен нижний разделитель.
  - Главная (`HomeSkeleton.tsx`, `HomeTab.tsx`, `ui.css`, `home.css`): вместо
    `<Loading />` при загрузке сводки рендерится skeleton-макет; добавлен тест
    `HomeSkeleton.test.tsx`.
  - Доп. полировка по осмотру в `browse`: в `RequestForm.tsx` добавлены лейблы
    `FormField`, в `UsersTable.tsx` добавлен `—` для пустых действий, в
    `AuditsCard.tsx` (`lists.css`) форма создания отделена от тулбара линией.
  - Проверки после правок P3:
    - `cd client && npx tsc --noEmit` — чисто;
    - клиент (`CI=true npx react-scripts test --watchAll=false`) — 30 наборов /
      132 теста, все зелёные (включая `HomeSkeleton.test.tsx`);
    - сервер не менялся (72/72 с прогона P2);
    - браузер (`browse`): проверены `/`, `/requests`, `/audits`, `/users`,
      `/equipment` (светлая и тёмная темы, `ConfirmDialog`), `/directory`
      (мобильная модалка 390×520 со скроллом и sticky footer, `scrollWidth === 390`).

## Статус на 2026-12-14 (история P2)

- **Этапы P1 (`961a426`) и P2 (`41367c8`) выполнены, проверены и отправлены в
  `origin/main`.** Подробности — ниже и в `plan.md`.
- Что сделано в P2:
  - Главная (`KpiGrid`, `UpcomingMaintenance`, `HomeTab`, `home.css`): 4 KPI-плитки,
    семантические цвета полос в «Требует внимания», блок «Ближайшее ТО», сетка
    быстрых действий `3×2`.
  - Навигация и мобильный drawer (`Navbar.tsx`, `OperationsTab.tsx`, `base.css`):
    лёгкая пилюля в топбаре, underline под-табы «Операций», активный подраздел в
    `PageHeader`, выдвижной drawer с бэкдропом и блокировкой прокрутки на ≤768 px.
  - Справочники (`DirectoryCardShell.tsx`, 4 карточки, `base.css`, `lists.css`):
    создание и редактирование перенесены в модальные окна с `FormField`-лейблами,
    сетка `2×2` равной высоты, явная кнопка сортировки в тулбаре карточки;
    `onMouseDown` на кнопке отправки предотвращает преждевременный `blur` первого
    поля до клика.
  - Действия в таблицах (`StatusActions.tsx`, `ui.css`, `EquipmentTable.tsx`,
    `EquipmentTab.tsx`): при 3+ переходах используется `primary + «…»` в
    портальном меню; в `/equipment` добавлена смена статуса (с подтверждением при
    списании).
  - `/users` и `/profile` (`Server/db/{schema,migrations,users,seed}.js`,
    `types/user.ts`, `UsersTable.tsx`, `UsersTab.tsx`, `ProfileTab.tsx`,
    `users.css`): в списке пользователей добавлены подразделение и дата
    регистрации, роль отображается бейджем с явным режимом «Изменить»; в профиле
    блок только чтения оформлен на `--surface-2`.
- Проверки после всех правок:
  - `cd client && npx tsc --noEmit` — чисто;
  - клиент (`CI=true npx react-scripts test --watchAll=false`) — 29 наборов /
    130 тестов, все зелёные (добавлены тесты для `KpiGrid`,
    `UpcomingMaintenance`, `StatusActions`, `EquipmentTable`, `OperationsTab`,
    `DirectoryCardShell`);
  - сервер (`npm test`) — 72/72, все зелёные (в `roles.test.js` добавлена
    проверка `departmentName` и `createdAt` в `/user`);
  - браузер (`browse`): проверены `/`, `/equipment`, `/requests`,
    `/operations/maintenance`, `/directory`, `/users`, `/profile` (1440/390/320 px,
    светлая и тёмная темы, меню `…`, модалка справочников, редактирование роли,
    мобильный drawer), `scrollWidth === innerWidth`, ошибок на странице нет.
- Открыто по желанию: P3 (пп. 17–21 в `plan.md`).

## Статус на 2026-12-14 (история P1)

- **Визуальный этап, вариант A (P1) закрыт целиком 2026-12-13** и закоммичен
  2026-12-14 (`961a426`).
- Проверки P1: `npx tsc --noEmit` чистый; клиент — 23 набора / 118 тестов; сервер
  не менялся (72/72 с прошлого прогона). Браузер: обе темы, 1888/1440/1024/390/
  320 px, горизонтального скролла нет.
- Фон: сервер `:5000` (nodemon), клиент `:3000` (прокси CRA). Локальная БД —
  `root`/`root123`, `mustChangePassword` снят.

## Статус на 2026-12-08 (история)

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
  - `ForcePasswordChange.tsx` — inline-стили убраны в P1.10 (`.auth-submit`,
    `.auth-alt`), хвост закрыт;
  - локальная БД сброшена 2026-12-08 (перед коммитом этапа): root создан
    заново со случайным 16-символьным паролем и флагом `mustChangePassword`;
    пароль напечатан в консоль при сбросе и сохранён локально вне git
    (`~/.local/state/opencode/projects/Webka/root-password.txt`), в
    документации его нет. **На текущей локальной БД снова неактуально:**
    она пересоздана 2026-12-13 (`root`/`root123`, флаг снят) — см. раздел
    «Визуальный этап».
  - **визуальный этап P1 закрыт (2026-12-13), но не закоммичен:** см. раздел
    «Визуальный этап» ниже — решения, закрытые пункты P1.1–P1.10, проверки,
    незакоммиченные файлы, следующий шаг и грабли.

## Визуальный этап (P1 закрыт, изменения не закоммичены, 2026-12-13)

**Решение:** вариант **A** — только P1 из `plan.md` (раздел «Этап: визуальный
слой и полировка интерфейса»). Шрифт — Inter Variable, self-host. Экран входа
делается последним (P1.10): при активной сессии `/login` редиректит на `/`.

**Как начиналось (аудит 2026-12-13):** аудит всех страниц в браузере, находки и
предложения P1/P2/P3 записаны в `plan.md`; код тогда не менялся. Открытые
вопросы были: шрифт, палитра, стиль навигации, мобильное меню, форма
справочников. Шрифт решён (Inter), объём — вариант A; палитра, навигация,
мобильное меню и справочники остаются открытыми (это P2/P3). Локальная
`db.sqlite` перед этапом пересоздана: вход `root`/`root123` работает,
`mustChangePassword` снят; ключа `ROOT_PASSWORD` в `Server/.env` нет — каким
способом снят флаг, не зафиксировано.

**Сделано**

- **P1.1 шрифт и шкала.** `client/src/styles/fonts.css` (`@font-face`,
  `unicode-range` из @fontsource-variable/inter 5.3.2), файлы
  `client/src/assets/fonts/inter-{latin,cyrillic,cyrillic-ext}-wght-normal.woff2`
  (96 КБ; latin-ext не включён). Импорт первым в `index.tsx`. Токены
  `--font-sans`/`--font-mono` в `theme.css`; `body` 14 px / line-height 1.5,
  шкала `h1` 28/700, `h2` 24/700, `h3` 16/600 с `line-height 1.25` и
  `letter-spacing -0.01em` в `base.css`. Браузерные `margin` заголовков не
  сбрасывались: на них завязаны `.profile-grid h3`, `.home-hero h2`,
  `.modal-head h3`.
- **P1.2 шапка страницы.** `client/src/components/ui/PageHeader.tsx` —
  `title`, необязательные `count` (пилюля, `tabular-nums`, `aria-label`, 0
  показывается) и `description`. Стили `.page-header*` в `base.css`: 24 px
  сверху, разделитель `1px var(--line)`, 20 px до тулбара. Подключена в
  `EquipmentTab`, `RequestsTab`, `UsersTab`, `AuditsTab`, `DirectoryTab`,
  `OperationsTab` (описание по подразделу), `ProfileTab` — включая ветки
  загрузки и ошибки. Счётчик списков — `controls.filteredTotal`; инвентаризация —
  `audits.length`; в справочниках/операциях/профиле счётчика нет. Главная
  осталась с hero-блоком. Тест
  `__tests__/components/ui/PageHeader.test.tsx` (3 теста).
- **P1.3 таблицы.** Новый токен `--table-row-alt` в `theme.css` (`#faf9fe`
  светлая, `#1e1b2b` тёмная). В `lists.css` — `@media (min-width: 481px)`:
  `tbody tr` фон `--surface`, зебра `nth-child(even)` → `--table-row-alt`,
  `:hover` → `--surface-2`, переход фона 0.12 с; `thead th` —
  `position: sticky; top: 0; z-index: 2` + `box-shadow: inset 0 -1px 0
  var(--line)` (граница не уезжает при скролле). `.table-scroll` там же:
  `max-height: calc(100vh - 260px)` и `overflow-y: auto` — длинный список
  скроллится внутри, заголовок липнет к верхней кромке контейнера. Мобильные
  ≤480 px не затронуты (правила вне медиазапроса не пишутся): карточки остаются
  без зебры, `td[data-label]` в порядке.
- **P1.4 числовые колонки.** Класс `cell-num` в `lists.css`
  (`.data-table th/td.cell-num`: `text-align: right`,
  `font-variant-numeric: tabular-nums`, `nowrap`; у `th` подпись сортировки
  прижата вправо через `.sort-label { justify-content: flex-end }`). Применён к
  «Стоимость» (оборудование, ТО), «Сумма» (заказы) и ID/№ (заявки,
  пользователи, ТО, перемещения, инвентаризация) — `SortHeader` получил
  `className="cell-num"`, ячейки — `className="cell-nowrap cell-num"`.
- **P1.5 формат дат.** Новый `client/src/utils/dates.ts`: `formatDate`
  (`15.04.2024`) и `formatDateTime` (`08.12.2026, 22:41`); ISO-строка
  разбирается регуляркой без `Date` (без сдвига часового пояса), секунды и
  `T`-разделитель отбрасываются, пустое — `—`, невалидное — как есть.
  Применено: заявки (`createdAt`), ТО (`startDate`), перемещения
  (`transferDate`), заказы (`orderDate`), инвентаризации (`auditDate`),
  «Последние заявки» главной. В оборудовании дата только в форме
  (`input type=date`), в пользователях колонки даты нет. Сортировка — по
  исходным значениям. Тест `__tests__/utils/dates.test.ts` (6 тестов).
- **P1.6 пустое состояние.** `client/src/components/ui/EmptyState.tsx` —
  `title`, необязательные `hint`, `onReset` (добавляет кнопку «Сбросить
  фильтры»), `compact`; иконка `SearchX` при активных фильтрах, иначе `Inbox`.
  Стили `.empty-state*` в `lists.css`: круг под иконку `--surface-2`, заголовок
  14/600, подсказка 13 px `--ink-muted`, компактный вид для карточек
  справочников. В таблицах — строка `tr.empty-row` с `td.empty-cell`
  (`padding: 0`, фон прозрачный, зебра/hover не применяются; на ≤480 px строка
  не превращается в карточку), заголовок колонок остаётся на месте. Текст:
  пустой список — «… пока нет» + подсказка, что делать; активный
  поиск/фильтры — «… не найдено» + «Измените запрос или сбросьте фильтры.» +
  кнопка сброса. Подключено: `EquipmentTable`, `RequestsTable`, `UsersTable`,
  `MaintenanceSection`, `TransfersSection`, `OrdersSection`, `AuditsCard`
  (пропсы `hasActiveFilters`/`onResetFilters` передают `EquipmentTab`,
  `RequestsTab`, `UsersTab`); в `DepartmentsCard`, `LocationsCard`,
  `CategoriesCard`, `SuppliersCard` — `EmptyState compact` вместо
  `<p className="muted directory-empty">`. Дубль «Ничего не найдено» из
  `Pagination.tsx` убран (`filteredTotal === 0` → компонент не рендерится),
  `.directory-empty` из `base.css` удалён. Тест
  `__tests__/components/ui/EmptyState.test.tsx` (4 теста).
- **P1.7 крестик поиска.** Токен `--icon-x` в `theme.css` (data-URI SVG,
  нейтральная маска), в `base.css` — `input[type='search']`:
  `::-webkit-search-decoration` скрыт, `::-webkit-search-cancel-button` —
  `appearance: none`, маска `--icon-x` 14×14, `background-color: var(--ink-faint)`,
  hover — `var(--ink)`, `opacity 0.8 → 1`. Правило глобальное: покрывает
  `ListToolbar` (оборудование, заявки, операции, инвентаризация, пользователи)
  и `input.directory-search` во всех четырёх карточках. Нативный синий «×»
  больше не показывается. Ограничение: псевдоэлемент только Chromium
  (WebKit/Blink); в Firefox у `type=search` своего крестика нет — разметку не
  меняли.
- **P1.8 кнопки.** В `base.css` общий `button`: `display: inline-flex`,
  `gap: 6px`, `min-height: 34px`, `padding: 0 14px`, `border-radius: 8px`, фон
  secondary `--surface-2`, `font-weight: 500`, `line-height: 1.2`, переходы
  background/border/shadow/transform. `button.primary` — тень
  `0 1px 2px rgba(33,30,51,.18)`, hover `0 2px 6px`, `:active` —
  `--primary-active` + `translateY(1px)`. Плотные контролы исключены из
  `min-height` (`.brand`, `.tabs button`, `.profile button`,
  `.theme-switcher button`, `.pager button`, `.icon-action`, `.status-action`) —
  их высоты 26–30 px сохранены. В `lists.css` hover `.list-reset` и
  `.empty-state-reset` переведён на `--surface-3` (фон стал `--surface-2`),
  `.empty-state-reset` добавлен в мобильное правило 44 px.
- **P1.9 бейджи статусов.** `ui.css`: `.status-badge` — `inline-flex` вместо
  `inline-block`, `gap: 6px`, padding `3px 9px 3px 8px`; точка
  `::before` — 6 px круг с `background: currentColor`, поэтому цвет совпадает с
  тоном (`tone-success/warning/danger/info/neutral`) в обеих темах. Разметка
  `StatusBadge` не менялась, `config/statusMachine.ts` не трогали.
- **P1.10 экран входа.** `auth.css` переписан на двухпанельную раскладку:
  `.auth-page` (grid, десктоп `1.05fr / 1fr`), `.auth-brand` (градиент
  `--auth-brand-1…4`, сетка-фон через `::before` с `mask-image`, иконка
  `Boxes`, название, подпись, версия), `.auth-panel` + `.auth-box`
  (radius 14, max-width 380), `.auth-theme` (`position: fixed`, правый нижний
  угол), `.auth-submit` (100%, 40 px; на ≤900 px — 44 px), `.auth-alt`.
  Токены `--auth-brand-1…4` добавлены в `theme.css` для светлой и тёмной тем.
  `config/appInfo.ts` — `APP_NAME`/`APP_TAGLINE`/`APP_VERSION` (версия из
  `package.json`, default-импорт: named-импорт `version` валит webpack-dev-
  overlay). `LoginView` и `RegisterView` переведены на новую разметку,
  `ThemeSwitcher` вынесен из карточки, inline-стили убраны; то же в
  `ForcePasswordChange` (`.auth-submit`/`.auth-alt`). `.link-btn` — без
  постоянного подчёркивания, подчёркивание на hover. На ≤900 px одна колонка:
  брендовая шапка `auto`, форма в `1fr` по центру, `align-content: start`.
  `.auth-wrap` остался только ради `ForcePasswordChange`.

**Проверки (2026-12-13)**

- `cd client && npx tsc --noEmit` — чисто (после P1.3–P1.5 тоже).
- Полный прогон после P1.3–P1.5 (2026-12-13): клиент
  `CI=true npx react-scripts test --watchAll=false` — 22 набора / 114 тестов,
  все зелёные; сервер `npm test` — 72/72.
- Браузер (сессия root): `/`, `/equipment`, `/requests`, `/operations/*`,
  `/directory`, `/audits`, `/users`, `/profile` на 1440/1024/390/320 px —
  `scrollWidth === innerWidth`; Inter грузится (latin + cyrillic,
  cyrillic-ext по требованию), счётчик шапки 5 → 2 → 0 при поиске, обе темы.
- Вход/выход перепроверены вручную: `root`/`root123`, сессия переживает reload,
  `/login` при активной сессии уводит на `/`.
- P1.3 проверено в браузере (сессия root): `/equipment` и `/requests` на 1440 px
  в обеих темах — зебра и подсветка строки при наведении видны, фон бейджей и
  кнопок не ломается; sticky `thead` проверен искусственным `max-height`
  (`scrollTop = 120` оставляет `th` у кромки контейнера); 390 и 320 px —
  карточки без зебры, `scrollWidth === innerWidth`; `/operations/*`, `/audits`,
  `/users` — таблицы и строки на месте.
- P1.4 проверено в браузере: `/equipment`, `/requests`, `/operations/maintenance`,
  `/operations/orders`, `/users`, `/audits` на 1440/1024 px — заголовки и
  значения числовых колонок справа, `tabular-nums` применяется, «—» тоже
  справа; 390/320 px — карточки с подписью слева и числом справа, скролла нет.
  `tsc --noEmit` после правок чистый; Jest не гонялся (менялись только классы
  разметки, ни один тест классы не проверяет).
- P1.5: `tsc --noEmit` чистый; `CI=true npx react-scripts test --watchAll=false
  dates RequestsTable RecentRequests` — 2 набора / 11 тестов, затем полный suite
  (22/114, см. выше). В браузере: `/requests` —
  `08.12.2026, 22:41`, `/operations/maintenance` и `/orders`, `/audits` —
  `15.04.2024`/`20.04.2024`/`01.04.2024`, главная — «Ремонт · 08.12.2026,
  22:41»; сортировка по дате не изменилась.
- P1.6: `tsc --noEmit` чистый; точечно `EmptyState RequestsTable UsersTable
  LocationsCard DirectoryTab` — 5 наборов / 24 теста, затем полный клиентский
  suite — 23 набора / 118 тестов, все зелёные. Сервер не менялся (72/72
  остаётся с прошлого прогона). В браузере (сессия root, обе темы): `/equipment`
  и `/audits` с поиском `zzz` — строка «не найдено» с иконкой, подсказкой и
  «Сбросить фильтры», шапка таблицы на месте, пагинация при пустой выборке не
  показывается; `/directory` — карточка «Локации» после поиска показывает
  `compact`-состояние в тех же габаритах; 390 px — пустое состояние без
  карточки-рамки, `scrollWidth === innerWidth`.
- P1.7: правки только CSS (`base.css`, `theme.css`), TypeScript и тесты не
  затрагивались. В браузере (обе темы): `/equipment` и `/directory` (поиск
  «zzz»/«склад») — крестик серый (`--ink-faint`), при наведении темнеет,
  нативного синего кружка нет; размер 14 px одинаков в тулбаре и в компактном
  поиске карточки.
- P1.8: правки только CSS (`base.css`, `lists.css`); `tsc --noEmit` чистый,
  полный клиентский suite — 23/118, зелёные. В браузере (root, обе темы):
  тулбар `/equipment`, модалка «Добавить оборудование» (Отмена 34 px на
  `--surface-2`, primary 34 px с мягкой тенью), `/profile`, `/requests`
  (статус-кнопки остались 24 px), экран входа после выхода и повторный вход
  `root`/`root123`; на 390/320 px — все страницы без горизонтального скролла,
  тулбар/поля 44 px; проверены `/`, `/equipment`, `/requests`,
  `/operations/maintenance`, `/operations/orders`, `/directory`, `/audits`,
  `/users`, `/profile`.
- P1.9: правка только CSS (`ui.css`). `/requests`, `/operations/maintenance`,
  `/equipment`, `/audits`, главная — точка в цвет тона видна в обеих темах,
  бейдж не переносится; на 1024/1440 колонки не сдвинулись,
  `scrollWidth === innerWidth`; 390/320 — карточки на месте, переполнения нет.
- P1.10: `tsc --noEmit` чистый; полный клиентский suite — 23/118, зелёные
  (`auth`/`App` — 3 набора / 15 тестов отдельно). В браузере: `/login` и
  `/register` в светлой и тёмной темах на 1888 px и 390/320 px — две панели,
  градиент с сеткой, версия 0.1.0, переключатель темы в правом нижнем углу,
  `scrollWidth === innerWidth`, форма по центру; выход и повторный вход
  `root`/`root123` работают. По дороге поймана ошибка сборки: named-импорт
  `version` из `package.json` давал красный webpack-overlay — заменён на
  default-импорт (`appInfo.ts`).

**Не закоммичено** (рабочее дерево поверх коммитов 2026-12-08)

- новые: `client/src/styles/fonts.css`, `client/src/assets/fonts/*.woff2` (3),
  `client/src/components/ui/PageHeader.tsx`,
  `client/src/__tests__/components/ui/PageHeader.test.tsx`,
  `client/src/components/ui/EmptyState.tsx`,
  `client/src/__tests__/components/ui/EmptyState.test.tsx`,
  `client/src/config/appInfo.ts`,
  `client/src/utils/dates.ts`, `client/src/__tests__/utils/dates.test.ts`;
- изменены: `client/src/index.tsx`, `client/src/index.css`,
  `client/src/styles/base.css`, `client/src/styles/theme.css`,
  `client/src/styles/lists.css`, `client/src/styles/ui.css`,
  `client/src/styles/auth.css`,
  `auth/LoginView.tsx`, `auth/RegisterView.tsx`, `auth/ForcePasswordChange.tsx`,
  `EquipmentTab.tsx`, `RequestsTab.tsx`, `UsersTab.tsx`, `AuditsTab.tsx`,
  `DirectoryTab.tsx`, `OperationsTab.tsx`, `ProfileTab.tsx`,
  `EquipmentTable.tsx`, `RequestsTable.tsx`, `UsersTable.tsx`,
  `MaintenanceSection.tsx`, `TransfersSection.tsx`, `OrdersSection.tsx`,
  `AuditsCard.tsx`, `DepartmentsCard.tsx`, `LocationsCard.tsx`,
  `CategoriesCard.tsx`, `SuppliersCard.tsx`, `Pagination.tsx`,
  `RecentRequests.tsx`, `plan.md`, `STATE.md`.

**Следующий шаг — P1 закрыт.** Дальше: коммит визуального этапа (по разрешению
пользователя), затем решение по P2/P3 из `plan.md` (там открыты палитра,
навигация, мобильное меню, справочники).

**Грабли для следующих пунктов**

- На ≤480 px таблицы превращаются в карточки через `td[data-label]`; hover и
  зебра не должны ломать этот вид — проверять 390 и 320 px.
- Sticky `thead` работает только внутри `.table-scroll`; у `th` непрозрачный
  фон, а линию внизу держит `box-shadow`, не `border` (иначе уезжает при
  скролле). `max-height` контейнера задан при ≥481 px — на телефоне его нет.
- P1.5 (даты) затрагивает тесты со сравнением строк — сначала `grep` по
  `client/src/__tests__/`.
- P1.8–P1.9 (кнопки, бейджи): не сломать тач-таргеты 44 px и карточки на мобиле.
- P1.10: `/login` доступен только без сессии — сначала «Выйти» или приватное окно.
- P1.6: пустая строка таблицы — `tr.empty-row` + `td.empty-cell`; правила
  зебры/hover в медиазапросе ≥481 px с той же специфичностью, поэтому
  прозрачность держится порядком правил в `lists.css` (пустое состояние идёт
  ниже). Новые таблицы с пустым результатом должны повторять эту разметку,
  иначе строка будет полосатой.

- P1.8: базовый `button` теперь задаёт высоту 34 px и фон `--surface-2`;
  новые компактные кнопки (иконки, пагинация, статусы, навигация) обязаны
  попадать в список исключений `min-height`, иначе разъедутся топбар/строки.
  Тач-таргеты 44 px на ≤480 px сидят в медиазапросах и перебивают базу.
- JSON из `package.json` импортировать только default-импортом: named-импорт
  `{ version }` проходит `tsc`, но валит webpack-dev-overlay
  («only default export is available soon»).

**Окружение:** сервер `:5000` (nodemon), клиент `:3000` запущены; локальная БД —
`root`/`root123`, `mustChangePassword` снят.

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
| `ui/` | `Modal`, `FormField`, `PasswordInput`, `SlideReveal`, `ListToolbar`, `SortHeader`, `Pagination`, `StatusActions`, `StatusBadge`, `Loading`, `ConfirmDialog`, `ThemeSwitcher`, `PageHeader`, `EmptyState` |

Контексты: `ThemeContext` (`light|dark|system`, `localStorage.theme`, `data-theme`),
`AlertContext` (тосты, `showAlert`/`showApiError`), `ConfirmContext` (промис-подтверждение).

### Конфиг и утилиты

- `config/statusMachine.ts` — клиентская копия графа переходов + подписи кнопок,
  тон danger/primary, тон бейджей. **Синхронизировать с `Server/stateMachine.js`.**
- `config/appInfo.ts` — `APP_NAME`, `APP_TAGLINE`, `APP_VERSION` (версия из
  `package.json`, только default-импорт) для брендовой панели входа.
- `config/lists.ts` — перечисления для фильтров и веса сортировки
  (`PRIORITY_RANK`, `REQUEST_STATUS_RANK`, `USER_ROLE_RANK`), `ROLE_OPTIONS`.
- `utils/roles.ts` — `isManagerRole`, `isAdminRole`, `roleLabel`.
- `utils/validation.ts` — `requiredText`, `minTextLength`, `maxTextLength`,
  `nonNegativeNumber`, `collect`.
- `utils/people.ts` — `displayPerson(fullName, fallback)`.
- `utils/dates.ts` — `formatDate` (`15.04.2024`), `formatDateTime`
  (`08.12.2026, 22:41`); разбор ISO-строки без `Date`, пустое — `—`.
- `utils/apiErrors.ts` — заголовок/текст/тон для 0, 400, 401, 403, 404, 409, 413,
  422, 429, 500, 502, 503, 504.
- `utils/passwordStrength.ts` — zxcvbn с ru/common словарями; оценка → класс/ширина/подсказка.

### Стили (`styles/`)

`fonts.css` (@font-face Inter Variable, self-host) → `theme.css` (палитры, CSS-переменные, `--font-sans`, `--icon-x`, `--auth-brand-1…4`) → `base.css` (каркас, шапка, кнопки, карточки,
таблицы, danger-zone) → `auth.css` (две панели входа, карточка, ссылки),
`forms.css` (поля, пароль, бегущая полоса проверки), `lists.css` (тулбар, таблица,
пагинация, пустое состояние), `ui.css` (бейджи с точкой, статус-кнопки,
спиннер), `toasts.css`, `error.css`, `users.css`, `home.css`.
Порядок импорта задан в `index.tsx` и влияет на каскад.

### Особенности клиента

- Тяжёлые формы (оборудование, заявки, ТО, перемещения, заказы) открываются в
  `Modal` из `ListToolbar`; справочники и инвентаризация — inline. При изменённых
  полях закрытие подтверждается (`useModalForm` + `useForm.isDirty`).
- Мобильная шапка (≤768px): `.tabs`/`.profile` скрыты, включён `.menu-toggle`
  (виден только в этом диапазоне), открытое меню — блок в потоке (не overlay) с
  тач-таргетами 44px.
- Вход/регистрация (P1.10): `.auth-page` — grid из двух панелей (`1.05fr/1fr`
  на десктопе), `.auth-brand` с градиентом `--auth-brand-1…4` и сеткой-фоном,
  `.auth-box` — max-width 380, radius 14; `ThemeSwitcher` — fixed в правом
  нижнем углу. На ≤900px — одна колонка: компактная брендовая шапка + форма.
  `ForcePasswordChange` остался на старом центрированном `.auth-wrap` (общая
  карточка, без брендовой панели).
- Таблицы на ≤480px — карточки: `td[data-label]` даёт подпись через
  `::before`, `thead` скрыт, `.table-scroll` без горизонтального скролла;
  ячейка действий без подписи, кнопки 44px. 481–1024px — обычная таблица со
  скроллом внутри `.table-scroll`. `data-label` обязателен у новых `<td>`.
  На ≥481 px `.table-scroll` ограничен `max-height: calc(100vh - 260px)` и
  прокручивается, `thead` липкий; строки — зебра + hover. Числовые ячейки и
  заголовки — класс `cell-num` (справа, `tabular-nums`).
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
| `POST /auth/login` | публично | пара cookie, своя строка сессии в `tokens` (SHA-256 refresh) |
| `POST /auth/refresh` | нужен refresh-cookie | новый access; refresh не ротируется |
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
| `migrations.js` | пересоздание старой `tokens` под мультисессии; `addColumnIfMissing`: users.fullName/departmentId/mustChangePassword, equipment.serialNumber/categoryId/locationId/purchaseCost/commissioningDate, requests.equipmentId |
| `seed.js` | демо-данные, если таблица пуста (3 подразделения, 4 локации, 4 категории, 3 пользователя + root, 2 поставщика, 4 единицы, 3 заявки, 3 ТО, 3 перемещения, 3 заказа, 2 инвентаризации); root — `ROOT_PASSWORD` или случайный пароль с флагом `mustChangePassword`, печать в консоль |
| `users.js` | CRUD пользователей, роли, профиль (без паролей в выборках списка), `clearMustChangePassword` |
| `tokens.js` | сессии (строка на вход/устройство, SHA-256 refresh, `expiresAt`), отзыв/проверка `jti`, очистка истёкших |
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

- Клиент: `CI=true npx react-scripts test --watchAll=false` (45 наборов /
  172 теста). Покрытие — встроенный coverage Jest (Istanbul):
  `CI=true npx react-scripts test --watchAll=false --coverage` → 88.17%
  statements, 79.22% branches, 80.77% functions, 89.62% lines. Тесты — в
  `client/src/__tests__/` с зеркальной структурой (`api/`, `components/`,
  `config/`, `context/`, `hooks/`, `utils/`). Конфиг Jest в
  `client/package.json`: `resetMocks: true` (реализации моков задавать в
  `beforeEach`), маппинг `react-router/dom` и словари zxcvbn.
- Сервер: `npm test` (80 тестов). Покрытие — встроенный
  `node --experimental-test-coverage` (V8 coverage):
  `NODE_ENV=test node --experimental-test-coverage --test "test/*.test.js"` →
  89.10% lines, 68.56% branches, 98.88% functions. `test/helpers.js` ставит
  `DB_FILE=':memory:'` и `ROOT_PASSWORD='root123'` **до** импорта
  подключения/приложения, поднимает приложение на свободном порту, даёт
  cookie-jar (`createClient`).
- Тестовые наборы клиента: auth (`LoginView`, `RegisterView`,
  `ForcePasswordChange`), directory (`DirectoryTab`, `LocationsCard`,
  `DirectoryCardShell`, `CategoriesCard`, `SuppliersCard`, `AuditsTab`,
  `AuditsCard`), equipment (`EquipmentTable`, `EquipmentTab`, `EquipmentForm`),
  home (`QuickActions`, `KpiGrid`, `HomeSkeleton`, `UpcomingMaintenance`,
  `HomeTab`), operations (`OperationsTab`, `MaintenanceTab/Section`,
  `TransfersTab/Section`, `OrdersTab/Section`), profile, requests
  (`RequestsTable`, `RequestsTab`, `RequestForm`), users (`UsersTable`,
  `UsersTab`, `ResetDatabaseCard`), layout (`Navbar`, `ErrorBoundary`,
  `ErrorView`, `NotFoundView`), `App`, context (`AlertContext`, `ConfirmContext`,
  `ThemeContext`), hooks (`useForm`, `useTableControls`, `usePasswordStrength`,
  `useModalForm` и data-хуки), ui (`PageHeader`, `EmptyState`, `Modal`,
  `StatusActions`, `Pagination`, `ListToolbar`, `SortHeader`, `ConfirmDialog`,
  `PasswordInput`), `api/` (`http`, `endpoints`), `config/statusMachine`,
  `utils/` (`validation`, `people`, `roles`, `dates`, `apiErrors`,
  `passwordStrength`).

## Грабли, о которых легко забыть

- JWT-секреты — в env; в dev без `.env` генерируются на процесс (сессии живут до
  перезапуска). CORS без allow-list; нет rate limit/helmet/CSRF.
- Сессии множественные: вход на каждом устройстве/вкладке добавляет строку в
  `tokens` (SHA-256 refresh, `expiresAt`). Refresh не ротируется — параллельные
  запросы/вкладки безопасны; logout удаляет только свою сессию, смена пароля —
  все остальные (их access-токены живут до 15 минут).
- `authMiddleware` перечитывает пользователя из БД — смена роли/удаление действуют
  мгновенно; при этом logout отзывает только конкретный `jti`.
- Root-пароль: `ROOT_PASSWORD` в env — используется как есть без флага; без env
  генерируется 16 символов, печатается в консоль один раз, флаг
  `mustChangePassword` блокирует всё, кроме `/user/me*` (403 с кодом).
  `reset-db` создаёт root заново (новый пароль/флаг). Клиент при флаге показывает
  только экран `ForcePasswordChange`. Локальная `db/db.sqlite` пересоздана
  2026-12-13: `root`/`root123`, флаг `mustChangePassword` снят (пароль
  `ROOT_PASSWORD` в `Server/.env` не задан).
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

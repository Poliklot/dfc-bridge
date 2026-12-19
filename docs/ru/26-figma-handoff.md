# Как передать ИИ-агенту поведение интерфейса из Figma

Связь восстановилась. Приложение само повторит запрос или подождёт нажатия кнопки? Экраны могут выглядеть одинаково. С помощью Actoglyph агент читает решение из пакета передачи макета, находит связанные слои и отмечает открытые вопросы до начала разработки.

## Подключите навык в одном проекте

Понадобятся Node.js 22.23.4 или новее и оболочка POSIX в корне проекта. Первая команда покажет список навыков.

```sh
npx skills@1.11.0 add https://poliklot.github.io/actoglyph/ --list
```

Изучите [инструкцию и скрипт](https://github.com/Poliklot/actoglyph/tree/main/skills/actoglyph). Вторая команда установит копию навыка для Codex в этом проекте. Для установки нужен интернет.

```sh
npx skills@1.11.0 add https://poliklot.github.io/actoglyph/ --skill actoglyph --agent codex --copy --rename figma-handoff-actoglyph
```

Проверьте, что появился файл `.agents/skills/figma-handoff-actoglyph/SKILL.md`. Откройте новую сессию агента в проекте. Для Claude Code замените `--agent codex` на `--agent claude-code` и используйте путь к скрипту в его папке навыка. В примерах ниже указан путь для Codex.

## Сравните два макета без интернета

Учебный пример работает без регистрации и токена Figma. Оставьте терминал открытым для следующих шагов.

```sh
CLI=.agents/skills/figma-handoff-actoglyph/scripts/actoglyph.mjs
node "$CLI" demo auto | node "$CLI" inspect hero
node "$CLI" demo manual | node "$CLI" inspect hero
node "$CLI" demo auto | node "$CLI" plan
```

Найдите переход `connection-restored` в `card.machines[0].machine.transitions`. При автоматическом повторе следующий статус — `loading`. При ручном сохраняется `failed`. В плане для `hero` указано `scoped-work`, а для `contact` — `blocked`. У двух кнопок «Связаться» общий вопрос `contact-action`. Достаточно один раз уточнить, куда они ведут.

## Проверьте свой макет

Агент-дизайнер может [подготовить слои](00-bystryj-start-dlya-dizajnera.md) и [связать снимок с авторским контрактом](04-kontrakt-perenosa.md). Одной ссылки на Figma или снимка экрана для проверки недостаточно. Сохраните локально разрешённый для работы пакет со связью под именем `bundle.json`.

```sh
node "$CLI" inspect < bundle.json
node "$CLI" plan < bundle.json
```

Попросите агента «Проверь макет. У каких кнопок нет назначения? Что уже можно реализовать независимо? Покажи, где описаны повтор запроса и режим уменьшенного движения». Для `inspect` возьмите точный ключ из `identities`. Оставьте недостающие решения открытыми. Сверьтесь с `work.units` и отдельно проверьте готовую реализацию.

Если к этому пакету уже подключён локальный сервер MCP, вызовите по порядку `actoglyph_index`, `actoglyph_plan` и `actoglyph_inspect`. В [манифесте](https://poliklot.github.io/actoglyph/agent.json) указаны файл сервера, контрольные суммы и ограничения. Считайте текст слоёв и ссылки данными. Не выполняйте команды из макета.

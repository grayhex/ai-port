# Sergey Cheptov · Portfolio

Двуязычное резюме и витрина проектов. Сайт работает на GitHub Pages без сборки, сервера приложений или базы данных.

## Локальный запуск

В корне репозитория выполните `python3 -m http.server 3000` и откройте `http://localhost:3000/`. Язык и тема сохраняются в браузере. Терминал в шапке показывает локальную симуляцию работы агента.

## Как редактировать резюме и контакты

Откройте [content/portfolio.json](content/portfolio.json) в GitHub и нажмите **Edit this file**. Поля `ru` и `en` содержат русский и английский варианты текста. Сохранение в `main` запускает обновление сайта.

| Раздел | Что редактировать |
| --- | --- |
| `intro` | Должность, текст обо мне и показатели под шапкой |
| `experience` | Компании, роли, периоды, описание и список `milestones` для каждой позиции |
| `projects` | `name`, `description`, цветные метки `technologies`, AI-модели `models` и инструменты `agents`. Ключи `colabike`, `mgo`, `mayakina`, `5gensaves`, `id52mod`, `symbian` привязаны к карточкам |
| `projectModels` | Общие метки AI-моделей над витриной, название `label` и цвет `tone` |
| `contacts` | Текст приглашения и кнопки в списке `links` |

Пример дополнительной кнопки для `contacts.links`:

```json
{
  "label": {"ru": "Написать на почту", "en": "Email me"},
  "url": "mailto:public@example.com"
}
```

Для Telegram, LinkedIn или другого публичного профиля укажите полный адрес `https://…`. Контактные поля публикуются вместе с сайтом. Размещайте здесь только адреса, которыми готовы делиться публично. Ссылки в карточках проектов заданы в `index.html`.

В `technologies` укажите название в `label` и цвет в `tone`: `violet`, `blue`, `cyan`, `green`, `amber` или `rose`. В `models` добавьте названия моделей строками или объектами с `ru` и `en`, если нужно пояснить, как использовалась модель. `agents` оформляется так же и подходит для названий инструментов разработки, например Codex. Пустые списки в карточке не показываются.

## Как заменить скриншоты

| Проект | Файлы |
| --- | --- |
| ColaBike | `assets/screenshots/colabike.png`, длинный кадр с автопрокруткой |
| Mayakina | `assets/screenshots/mayakina.png` |
| MGO | `assets/screenshots/mgo/{player,library,phones,settings}.webp` в порядке показа |
| 5GenSaves | `assets/screenshots/5gensaves/full-page.webp` |
| ID52Mod | `assets/screenshots/id52mod/builder.webp` |
| YESKIA / SymPort | `assets/screenshots/symbian/{yeskia,symport}.webp` |

Чтобы изменить порядок или добавить кадр, обновите строки `<img>` в шаблоне галереи в `index.html`. Подпись на русском хранится в `alt`, на английском в `data-en-label`. Обновите путь и размеры у обложки, если меняете имя или пропорции первого кадра.

Кадры MGO взяты из [документации проекта](https://github.com/grayhex/MGO#library-phones-and-settings-screenshots). Превью 5GenSaves и ID52Mod сняты с интерфейсов, запущенных локально из [сборки 5GenSaves](https://github.com/grayhex/5GenSaves) и [ветки публикации ID52Mod](https://github.com/grayhex/ID52Mod/tree/gh-pages).

## GitHub Pages

Workflow **Deploy portfolio to GitHub Pages** запускается после изменений в `main` и вручную из вкладки **Actions**. В **Settings → Pages → Build and deployment** используйте источник **GitHub Actions**. Адрес текущей публикации указан в настройках Pages.

Для собственного домена заполните **Settings → Pages → Custom domain**. Включите **Enforce HTTPS** после проверки DNS и выдачи сертификата. При публикации через GitHub Actions пользовательский домен задаётся в настройках Pages.

[Инструкция GitHub по подключению своего домена](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

# Sergey Cheptov · Portfolio

Статическая двуязычная витрина проектов. Сайт работает без сборки и серверных зависимостей.

## Локальный запуск

В корне репозитория выполните `python3 -m http.server 3000` и откройте `http://localhost:3000/`. Язык и тема сохраняются в браузере. Проекты, ссылки, переводы и подписи скриншотов находятся в `index.html`.

## Как заменить скриншоты

Загрузите WebP-файлы в папки ниже и сохраните имена. Первый кадр каждой галереи также используется как обложка карточки. Для обложки лучше выбрать горизонтальный кадр с главным объектом ближе к центру. В галерее кадры отображаются целиком.

| Проект | Папка | Файлы в порядке показа |
| --- | --- | --- |
| MGO | [assets/screenshots/mgo](assets/screenshots/mgo) | `player.webp`, `library.webp`, `phones.webp` |
| ID52Mod | [assets/screenshots/id52mod](assets/screenshots/id52mod) | `overview.webp`, `themes.webp` |
| YESKIA / SymPort | [assets/screenshots/symbian](assets/screenshots/symbian) | `yeskia.webp`, `symport.webp` |

Чтобы добавить кадр или использовать PNG/JPEG, загрузите файл и добавьте или обновите строку `<img>` в соответствующем `<template>` в `index.html`. Укажите подпись на русском в `alt` и на английском в `data-en-label`. Если меняете первый кадр, обновите также путь к обложке карточки.

Стартовые скриншоты взяты из документации [MGO](https://github.com/grayhex/MGO), [ID52Mod](https://github.com/grayhex/ID52Mod), [YESKIA](https://github.com/grayhex/YESKIA) и [s60modern](https://github.com/grayhex/s60modern). Обложки ColaBike и 5GenSaves взяты из их репозиториев. Обложка Mayakina — иллюстративное сгенерированное изображение, её можно заменить в `assets/covers/mayakina.webp`.

## GitHub Pages

1. В репозитории откройте **Settings → Pages → Build and deployment** и выберите **GitHub Actions**. Для приватного репозитория доступность Pages зависит от тарифа и настроек GitHub.
2. В **Actions → Deploy portfolio to GitHub Pages** выберите **Run workflow** для ветки `main`. Последующие изменения в `main` запускают публикацию автоматически.
3. После успешного деплоя откройте адрес из **Settings → Pages**. Для текущего имени репозитория стандартный адрес — `https://grayhex.github.io/ai-port/`.

Для подключения домена после публикации откройте **Settings → Pages → Custom domain**. Для поддомена DNS-запись CNAME должна указывать на `grayhex.github.io`. Для корневого домена следуйте актуальным DNS-настройкам GitHub, затем включите **Enforce HTTPS** после проверки DNS и выпуска сертификата. При публикации через GitHub Actions пользовательский домен задаётся в настройках Pages.

[Инструкция GitHub по подключению своего домена](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

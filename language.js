'use strict';

// Translate only interface strings. Catalog entries and drafts are user data.
const english = {
    "Тема": "Theme",
    "День": "Day",
    "Ночь": "Night",
    "Одна колонка": "One column",
    "Две колонки": "Two columns",
    "В веб-приложении автоматическая загрузка текста и аккордов с HolyChords не работает.": "The web app cannot import lyrics and chords from HolyChords automatically.",
    "Откройте HolyChords.pro в Safari и найдите песню. Убедитесь, что аккорды видны над текстом.": "Open HolyChords.pro in Safari and find the song. Check that the chords are visible above the lyrics.",
    "Над песней нажмите значок с двумя листами «Скопировать текст». На узком экране кнопка может быть в другом ряду.": "Above the song, tap the two-page Copy text icon. It may be on another row on a narrow screen.",
    "Вернитесь в HolyPad и нажмите «Из буфера». Разрешите вставку, если iPhone спросит.": "Return to HolyPad and tap “Paste”. Allow pasting if your iPhone asks.",
    "Если вставка не сработала, удерживайте палец в поле ввода и выберите «Вставить». Проверьте название, тональность и аккорды. Нажмите «Сохранить песню».": "If needed, touch and hold the text field and choose Paste. Check the title, key and chords, then tap Save song.",
    "Кнопка «Скопировать текст» с двумя листами справа": "Copy text button with two pages on the right",
    "Открыть HolyChords": "Open HolyChords",

    "Назад": "Back",
    "Меню": "Menu",
    "Все песни": "All songs",
    "На служение": "Setlists",
    "Открываем каталог…": "Opening library…",
    "Доступно обновление HolyPad": "HolyPad update available",
    "Обновить": "Update",
    "Позже": "Later",
    "Удалить": "Delete",
    "Отмена": "Cancel",
    "Сохранить": "Save",
    "Не удалось открыть хранилище песен. Проверьте доступное место и разрешения Safari.": "Could not open your library. Check the available storage and Safari permissions.",
    "Повторить": "Retry",
    "Ничего не найдено": "No results",
    "Каталог пока пуст": "Your library is empty",
    "В этом списке пока нет песен": "This setlist is empty",
    "Добавьте первую песню или перенесите базу с компьютера.": "Add your first song or import a library from your computer.",
    "Выше": "Move up",
    "Предыдущая песня": "Previous song",
    "Следующая песня": "Next song",
    "Ниже": "Move down",
    "Список на служение": "Setlist",
    "+ Список": "+ Setlist",
    "Название списка": "Setlist name",
    "Создайте список, чтобы выбрать песни на служение.": "Create a setlist to choose songs for a service.",
    "Готово": "Done",
    "Выбрать песни из каталога": "Choose songs from library",
    "+ Добавить песню": "+ Add song",
    "Поиск по названию, автору, тексту": "Search by title, artist or lyrics",
    "Поиск песен": "Search songs",
    "Оригинал ": "Original ",
    "Выбрана ": "Selected ",
    "Играть ": "Play ",
    "Нет текста для печати": "Nothing to print",
    "Поддержать проект": "Support the project",
    "Печать": "Print",
    "С аккордами": "With chords",
    "Без аккордов": "Without chords",
    "Размер шрифта": "Font size",
    "Уменьшить шрифт": "Decrease font size",
    "Увеличить шрифт": "Increase font size",
    "аА": "aA",
    "Редактировать": "Edit",
    "Открыть черновик?": "Open your draft?",
    "Начать заново": "Start over",
    "Открыть": "Open",
    "Редактировать песню": "Edit song",
    "Добавить песню": "Add song",
    "Песня из HolyChords": "Song from HolyChords",
    "Откройте песню, нажмите на значок копирования над аккордами и вернитесь сюда. Затем нажмите «Из буфера».": "Open the song, tap the copy icon above the chords and return here. Then tap “Paste”.",
    "Открыть песню": "Open song",
    "Введите ссылку на песню с holychords.pro": "Enter a song link from holychords.pro",
    "Из HolyChords.pro": "From HolyChords.pro",
    "Из буфера": "Paste",
    "Название": "Title",
    "Исполнитель": "Artist",
    "Оригинальная тональность": "Original key",
    "Текст и аккорды": "Lyrics and chords",
    "Сохранить песню": "Save song",
    "В буфере нет текста песни": "No lyrics on the clipboard",
    "В копии только слова. Вставить их?": "The copy contains lyrics only. Paste them?",
    "Вставить": "Paste",
    "Заменить данные в редакторе?": "Replace the contents of the editor?",
    "Заменить": "Replace",
    "Откройте песню в Safari для печати.": "Open the song in Safari to print.",
    "Удалить песню": "Delete song",
    "Удалить песню из каталога?": "Delete this song from the library?",
    "Переименовать список": "Rename setlist",
    "Удалить список": "Delete setlist",
    "Удалить список на служение? Песни останутся в каталоге.": "Delete this setlist? The songs will stay in your library.",
    "Сохранить резервную копию": "Save backup",
    "На экран «Домой»": "Add to Home Screen",
    "Закрыть": "Close",
    "Буквы A–H": "Letters A–H",
    "Ступени 1–7": "Numbers 1–7",
    "Без капо": "No capo",
    " лад": " fret",
    "выкл акк": "Hide chords",
    "вкл акк": "Show chords",
    "Скрыть аккорды": "Hide chords",
    "Показать аккорды": "Show chords",
    "Тональность": "Key",
    "Каподастер": "Capo",
    "Темп": "Tempo",
    "Не удалось загрузить стартовый каталог": "Could not load the starter library",
    "Не удалось сохранить каталог": "Could not save your library",
    "Некорректная тональность": "Invalid key",
    "Введите название песни": "Enter a song title",
    "Введите текст песни": "Enter the lyrics",
    "Эта песня уже удалена": "This song has already been deleted",
    "Введите название списка": "Enter a setlist name",
    "Неизвестное действие": "Unknown action",
    "Размер копии превышает 64 МБ": "The backup exceeds 64 MB",
    "Выберите резервную копию каталога (.db)": "Choose a library backup (.db)",
    "В файле нет каталога песен HolyPad": "This file does not contain a HolyPad library",
    "Пустое название в копии": "The backup contains an empty title",
    "Повреждённый текст": "Damaged lyrics",
    "Вставьте текст с аккордами": "Paste lyrics with chords",
    "Вставить из буфера": "Paste from clipboard",
    "Сохранить файл": "Save file",
    "Поделиться…": "Share…",
    "Выберите «Сохранить файл»": "Choose “Save file”",
    "Резервная копия": "Backup",
    "В файле HolyPad.db сохраняются песни, тональности и списки. На iPhone можно выбрать «Сохранить в Файлы» и папку iCloud Drive.": "HolyPad.db contains your songs, keys and setlists. On iPhone, choose “Save to Files” and select an iCloud Drive folder.",
    "Не удалось создать копию: ": "Could not create a backup. ",
    "Добавить песни из файла?": "Add songs from this file?",
    "Песен в файле: ": "Songs in file — ",
    ". Списков на служение: ": ". Setlists — ",
    "Ваши песни и списки сохранятся. Песни с тем же названием и текстом повторно не добавятся.": "Your songs and setlists will be kept. Songs with the same title and lyrics will be skipped.",
    "Добавить": "Add",
    "Проверьте файл базы HolyPad. Каталог не изменён.": "Check the HolyPad file. Your library is unchanged.",
    "Не удалось добавить песни. Каталог не изменён.": "Could not add songs. Your library is unchanged.",
    "Импорт завершён": "Import complete",
    ". Новых списков: ": ". New setlists — ",
    ". Добавлено в списки: ": ". Songs added to setlists — ",
    "В файле нет новых песен или списков": "No new songs or setlists in this file",
    "HolyPad обновлён до версии ": "HolyPad updated to version ",
    "Не удалось прочитать копию: ": "Could not read the backup. ",
    "HolyPad на iPhone": "HolyPad on iPhone",
    "В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить». Затем откройте HolyPad с иконки.": "In Safari, tap Share → Add to Home Screen → Add. Then open HolyPad from its icon.",
    "Приложение готово к работе без интернета.": "HolyPad is ready to use offline.",
    "Для первой загрузки и подготовки офлайн-режима нужен интернет.": "Connect to the internet for the first launch to enable offline access.",
    "Для переноса песен между браузером и установленной версией используйте резервную копию.": "Use a backup to transfer songs between Safari and the installed app.",
    "Доступно обновление HolyPad ": "HolyPad update available — ",
    "Дождитесь сохранения песни": "Wait for the song to finish saving",
    "Не удалось подготовить офлайн-режим. Откройте HolyPad ещё раз с интернетом.": "Could not enable offline access. Reopen HolyPad with an internet connection.",
    "Ссылка на песню": "Song link",
    "Загрузить": "Load",
    "Импорт базы песен (.db)": "Import library (.db)",
    "Сохранить копию базы": "Save a library backup",
    "Не удалось выполнить действие. Проверьте данные и свободное место.": "Could not complete the action. Check the data and available storage.",
    "Вставьте ссылку на песню HolyChords": "Paste a HolyChords song link",
    "Файловый менеджер недоступен": "File manager unavailable",
    "Скопируйте текст с аккордами": "Copy the lyrics with chords",
    "Не удалось прочитать текст": "Could not read the text",
    "Дождитесь завершения предыдущей печати": "Wait for the previous print job to finish",
    "Служба печати недоступна": "Print service unavailable",
    "Не удалось открыть окно печати": "Could not open the print dialog",
    "Открываем песню. Можно также скопировать её кнопкой с двумя листами.": "Opening song. You can also use the copy icon with two pages.",
    "Получить песню": "Get song",
    "Не удалось открыть импорт": "Could not open the import window",
    "Включите аккорды и нажмите «Получить песню». Если сайт уже скопировал текст, нажмите «Из буфера».": "Show chords and tap “Get song”. If you have already copied the lyrics, tap “Paste”.",
    "Скопируйте песню кнопкой сайта и нажмите «Из буфера».": "Copy the song on the website, then tap “Paste”.",
    "Новых песен: ": "New songs — ",
    "База сохранена": "Library saved",
    "Не удалось прочитать базу песен. Проверьте файл.": "Could not read the library. Check the file.",
    "Не удалось сохранить базу.": "Could not save the library.",
    "Скачать новую версию для Android?": "Download the new Android version?",
    "Не удалось открыть ссылку на обновление": "Could not open the update link",
    "Не удалось установить стартовый каталог": "Could not install the starter library",
    "Проверьте тональность": "Check the key",
    "Введите название и текст песни": "Enter a title and lyrics",
    "Песня уже удалена": "This song has already been deleted",
    "Выберите базу песен (.db)": "Choose a song library (.db)",
    "Не удалось открыть файл": "Could not open the file",
    "Файл слишком большой": "File too large"
};
const nativeSettings=window.HolyBookApp;
let language='ru';
try {
    const saved=nativeSettings?.getLanguage?.() ?? localStorage.getItem('language');
    if(saved==='en')language=saved;
} catch {}
function t(text){return language==='en' ? (english[text] ?? text) : text;}
function applyLanguage(){
    document.documentElement.lang=language;
    document.getElementById('back').setAttribute('aria-label',t('Назад'));
    document.getElementById('more').setAttribute('aria-label',t('Меню'));
    document.getElementById('all').textContent=t('Все песни');
    document.getElementById('services').textContent=t('На служение');
    const banner=document.getElementById('app-update');
    if(banner){
        const version=banner.dataset.version;
        banner.querySelector('span').textContent=version?t('Доступно обновление HolyPad ')+version:t('Доступно обновление HolyPad');
        document.getElementById('update-apply').textContent=t('Обновить');
        document.getElementById('update-later').textContent=t('Позже');
    }
}
function toggleLanguage(){
    language=language==='ru'?'en':'ru';
    try{
        if(nativeSettings?.setLanguage)nativeSettings.setLanguage(language);
        else localStorage.setItem('language',language);
    }catch{toast(language==='ru'?'Не удалось сохранить выбор языка':'Could not save your language preference');}
    applyLanguage();
    render();
    menu();
    const item=document.querySelector('#dialog .language');
    item.focus({preventScroll:true});
    item.scrollIntoView({block:'nearest'});
}
applyLanguage();
if(document.getElementById('view').hasAttribute('aria-busy'))
    document.getElementById('view').textContent=t('Открываем каталог…');

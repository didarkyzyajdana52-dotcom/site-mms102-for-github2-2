/*
  Knowledge base of the site assistant. It is a scripted assistant written in JavaScript:
  no server and no external AI service. Each entry has keywords (English and Russian)
  and an answer in both languages. The best-matching entry wins.
*/
window.ASSISTANT_DATA = {
  greeting: {
    en: "Hi! I'm the Sanctuary guide. Ask me about blue whales or about this project.",
    ru: "Привет! Я гид по сайту. Спросите про синих китов или про этот проект."
  },
  fallback: {
    en: "I don't know that one yet. Try asking about the whale's size, food, song, population, or the pages of this site.",
    ru: "Пока не знаю ответа. Спросите про размер кита, питание, песни, численность или про страницы сайта."
  },
  suggestions: [
    { label: "Какой длины кит?", q: "Какой длины кит?" },
    { label: "Что ест кит?", q: "Что ест кит?" },
    { label: "Кто авторы?", q: "Кто авторы?" },
    { label: "Где 3D-модели?", q: "Где 3D-модели?" }
  ],
  items: [
    { keys: ["length", "long", "size", "big", "metre", "meter", "длин", "размер", "больш", "метр", "огромн"],
      en: "A blue whale grows up to about 30 m long (the record is around 33 m).",
      ru: "Синий кит вырастает примерно до 30 м (рекорд около 33 м)." },
    { keys: ["weigh", "weight", "heavy", "tonne", "ton", "вес", "весит", "тонн", "тяжел"],
      en: "Adults weigh up to about 150 tonnes, and the largest ever measured were around 190 t. Its heart alone weighs about as much as a small car.",
      ru: "Взрослый кит весит до ~150 тонн, самые крупные из измеренных — около 190 т. Одно только сердце весит примерно как небольшой автомобиль." },
    { keys: ["eat", "food", "krill", "diet", "feed", "ест", "еда", "ед", "питан", "криль", "корм"],
      en: "Almost only krill: tiny shrimp-like animals. A blue whale can eat up to about 6 tonnes of krill a day, filtering water through its baleen plates.",
      ru: "Почти только криль — мелких рачков. Синий кит съедает до ~6 тонн криля в день, процеживая воду через китовый ус." },
    { keys: ["song", "sing", "sound", "call", "hz", "voice", "loud", "песн", "поют", "поёт", "звук", "голос", "гц", "громк"],
      en: "Blue whale calls are very low, about 8–25 Hz, mostly below human hearing, and can travel hundreds of kilometres. Listen to our edits on the <a href=\"audio.html\">Audio page</a>.",
      ru: "Звуки синего кита очень низкие, ~8–25 Гц, в основном ниже порога человеческого слуха, и слышны за сотни километров. Наши аудиоработы — на <a href=\"audio.html\">странице Audio</a>." },
    { keys: ["population", "how many", "endangered", "left", "remain", "status", "численн", "сколько", "осталось", "вымира", "красн", "статус"],
      en: "Only about 5,000–15,000 adults remain (IUCN, 2018). The species is listed as Endangered.",
      ru: "Осталось примерно 5 000–15 000 взрослых особей (IUCN, 2018). Вид считается вымирающим (Endangered)." },
    { keys: ["live", "lifespan", "age", "old", "years", "живут", "живёт", "продолжит", "возраст", "лет"],
      en: "Blue whales live about 80–90 years.",
      ru: "Синие киты живут примерно 80–90 лет." },
    { keys: ["heart", "сердц", "сердце"],
      en: "Its heart weighs around 180 kg and is about the size of a small car. It can beat as slowly as 2 times a minute during a dive.",
      ru: "Сердце весит около 180 кг и размером с небольшой автомобиль. Во время погружения оно может биться всего 2 раза в минуту." },
    { keys: ["calf", "baby", "born", "детен", "малыш", "рожд"],
      en: "A newborn calf is 6–7 m long, weighs 2–3 tonnes and gains about 90 kg a day on its mother's milk.",
      ru: "Новорождённый китёнок длиной 6–7 м и весом 2–3 тонны прибавляет около 90 кг в день на материнском молоке." },
    { keys: ["where", "ocean", "habitat", "найти", "где живут", "обита", "океан"],
      en: "Blue whales live in every ocean except the Arctic, and many migrate between cold feeding waters and warmer breeding waters.",
      ru: "Синие киты живут во всех океанах, кроме Северного Ледовитого, и многие мигрируют между холодными водами для кормёжки и тёплыми для размножения." },
    { keys: ["protect", "hunting", "whaling", "ban", "1966", "охот", "защит", "запрет"],
      en: "Commercial hunting of blue whales was banned in 1966 by the International Whaling Commission. Today the main threats are ship strikes, noise and climate change.",
      ru: "Коммерческая охота на синих китов запрещена в 1966 году (Международная китобойная комиссия). Сейчас главные угрозы — столкновения с судами, шум и изменение климата." },
    { keys: ["author", "team", "who made", "who", "student", "автор", "кто", "команд", "сделал", "студент", "айдана", "айша", "aidana", "aisha"],
      en: "This project was made by Aidana and Aisha for the MMS102 Multimedia course. The 'Team Contributions' table on the <a href=\"about.html#contributions\">About page</a> shows who did what.",
      ru: "Проект сделали Айдана и Айша для курса MMS102. Кто что сделал — в таблице «Team Contributions» на <a href=\"about.html#contributions\">странице About</a>." },
    { keys: ["3d", "model", "three", "blender", "dolphin", "manta", "fish", "модел", "3д", "дельфин", "скат", "рыб", "блендер"],
      en: "The 3D models are on the <a href=\"3d.html\">3D Graphics page</a>: a dolphin, a school of fish and a manta ray. Drag to rotate, scroll or pinch to zoom. The whale on the home page is 3D too.",
      ru: "3D-модели на <a href=\"3d.html\">странице 3D Graphics</a>: дельфин, стайка рыб и скат-манта. Тяните мышью или пальцем, чтобы вращать, колесом или щипком — чтобы приблизить. Кит на главной тоже в 3D." },
    { keys: ["photo", "image", "picture", "edit", "before", "after", "фото", "снимк", "картин", "обработ", "до и после"],
      en: "The <a href=\"image.html\">Image Editing page</a> has three works. Click a photo to open it full-window and drag the divider to compare Before and After.",
      ru: "На <a href=\"image.html\">странице Image Editing</a> три работы. Нажмите на фото, чтобы открыть его на весь экран, и тяните разделитель, чтобы сравнить «до» и «после»." },
    { keys: ["video", "film", "showreel", "movie", "видео", "фильм", "шоурил", "ролик"],
      en: "Watch the 1:45 showreel 'Songs of the Deep' on the <a href=\"video.html\">Video page</a>. It has controls and a full-screen button.",
      ru: "Шоурил «Songs of the Deep» (1:45) — на <a href=\"video.html\">странице Video</a>. Там есть управление и полноэкранный режим." },
    { keys: ["audio", "music", "track", "listen", "аудио", "музык", "трек", "послуша"],
      en: "Six tracks are on the <a href=\"audio.html\">Audio page</a>, each with Play / Pause, a seek bar and a description.",
      ru: "Шесть треков — на <a href=\"audio.html\">странице Audio</a>, у каждого кнопка Play / Pause, полоса перемотки и описание." },
    { keys: ["contact", "email", "write", "контакт", "почт", "написать", "связ"],
      en: "You can write to the team using the form on the <a href=\"about.html#contact\">About page</a>.",
      ru: "Написать команде можно через форму на <a href=\"about.html#contact\">странице About</a>." },
    { keys: ["are you", "ai", "bot", "chatgpt", "how do you work", "ты", "бот", "ии", "нейросет"],
      en: "I'm a small scripted assistant written in JavaScript. I match keywords in your question against a list of answers stored on this site, with no server and no external AI.",
      ru: "Я небольшой скриптовый ассистент на JavaScript: ищу ключевые слова из вопроса в списке ответов на сайте. Без сервера и без внешнего ИИ." },
    { keys: ["hello", "hi", "hey", "привет", "здравств", "салем", "сәлем"],
      en: "Hello! Ask me anything about blue whales or this site.",
      ru: "Здравствуйте! Спрашивайте что угодно о синих китах или о сайте." }
  ]
};

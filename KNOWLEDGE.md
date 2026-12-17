# Музыкальные данные RIFF FORGE

Воспроизведение сохранённых нот остаётся прежним. Для проверки создайте новую песню Progressive Metal + Folk Metal, D minor, 154 BPM, seed 15486, 150 секунд. Слушайте переход из куплета в припев, повтор припева, окончание четвёртого такта и ответы лида. Для проверки EAR выберите Jazz Fusion в настройках ударных и размер 4/4.

## Источники и изменения

| Источник и авторство | Условия | Импорт и применение |
|---|---|---|
| [free-midi-chords](https://github.com/ldrolez/free-midi-chords/blob/95533fa/chords.py), Ludovic Drolez | MIT | 40 мажорных и 48 минорных последовательностей. Отобраны уникальные схемы длиной 3–8 аккордов без альтераций, обращений и расширений. Римские цифры стали индексами ступеней. Качество аккорда определяется текущим ладом. Выбор в предприпевах, бриджах и припевах ряда жанров. |
| [Groove MIDI Dataset v1.0.0](https://magenta.tensorflow.org/datasets/groove), Google LLC, Jon Gillick, Adam Roberts, Jesse Engel, Douglas Eck, David Bamman | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 87 однотактовых образцов из разных MIDI-исполнений, 1367 ударов. 16 роковых, 16 фанковых, 16 джазовых и 7 панк-грувов, плюс по 8 сбивок для каждого стиля. Высота GM, динамика, положение на сетке шестнадцатых и остаточное смещение в тиках 480 PPQ. Оригинальные аудиозаписи отсутствуют. |
| [ChoCo](https://github.com/smashub/choco/tree/5fe168f/partitions/nottingham/choco), Jacopo de Berardinis, Andrea Poltronieri, Albert Meroño-Peñuela, Valentina Presutti. [Nottingham Music Database](https://abc.sourceforge.net/NMD/), Eric Foxley, James Allwright, Jay Glanville, Seymour Shlien | [CC BY 4.0 для выбранной части ChoCo](https://github.com/smashub/choco/blob/5fe168f/LICENSE.md) | 9 танцев Playford, 422 смены корня после фильтрации, одна матрица 7×7. Ранжирует последовательности Drolez по сглаженным условным вероятностям, сильнее влияет на Folk. |
| [midi-generator](https://github.com/shyamanta/midi-generator/blob/6e6ee18/generate.py), Shyamanta | MIT | 12 групп длительностей RHYTHM_POOLS. Второй такт неторопливой четырёхтактовой фразы лида использует эти пропорции для ответа на основную тему. |
| [EAR-Drummer](https://github.com/fabianostermann/EAR-Drummer/tree/c9510e5), Fabian Ostermann | MIT | Swing и bossanova, 2 матрицы по 6×8, 21 атака. В режиме Jazz Fusion изменяют рисунок райда и педали хай-хэта. Из OstinatoRule.java адаптирована оценка повторов и двойных акцентов с нормировкой по восьмым. |
| [modal-16](https://github.com/madmonk13/modal-16/blob/9932f53/index.html), Jeff Ulicny | MIT | Перенесён buildChordFromRoot для MIDI-чисел. Выбор терции и квинты по расстоянию в полутонах перед голосоведением Tonal, с резервным выбором для разреженных ладов. |

В ударных 4/4, кроме Ambient, движок сравнивает темп, плотность и совпадение бочки с риффом. Humanize масштабирует отклонения исполнителя. Стилевая бочка, бласт и акценты гитары имеют приоритет. На последней доле переходного такта звучит сжатая в одну долю вторая половина сбивки. Сложные размеры сохраняют прежний алгоритм. При смене параметров воспроизведение использует прежний механизм замены отдельной партии.

### Отбор ChoCo

Только файлы jams-converted/nottingham_*.jams из поднабора playford. Идентификаторы 3, 4, 5, 6, 8, 9, 10, 11, 14 соответствуют Dick's Maggot, Hole in the Wall, The Indian Queen, Mr Beveridge's Maggot, Never Love Thee More, Nonesuch, The Queen's Jig, Rufty Tufty и Staines Morris. Взяты исторические танцы. Из chord_harte и начальной key_mode вычислены переходы между различными диатоническими ступенями. Внеступенные корни разрывают цепочку. Порядок событий, партии, тексты и индивидуальные последовательности не сохраняются.

Все остальные разделы исключены разрешительным списком, включая Chordify Annotator Subjectivity, Mozart Piano Sonata и Jazz Audio-Aligned Harmony с NC. Для Schubert Winterreise у исходного архива указан CC BY 3.0, для When in Rome — BY-SA. Они не использованы.

### Проверенные исключения

- [Hydrogen bef536d](https://github.com/hydrogen-music/Song-and-pattern-repository/blob/bef536d/index.json). Проверены 283 отдельных паттерна. 269 LAL-1.3/GPL-2, ещё 2 с лишним символом перед той же записью, 11 без лицензии, 1 с общей пометкой Public Domain без указания CC0 или Unlicense. Из 26 песен 22 BY-SA, четыре CC0 представляют разборы коммерческих песен без подтверждения прав на оригинал. Импортировано 0.
- [jazzSongEngine 7482110](https://github.com/ashimoide/jazzSongEngine/blob/7482110/LICENSE). У лицензии MIT есть отдельное дополнительное условие. Код, сэмплы и таблицы не копировались. Использован музыкальный принцип подхода к следующему аккорду из bassApproach. Собственный поиск по стоимости движения в пределах двух полутонов применяется в мелодических режимах баса и на отдельных переходах Folk и Progressive.

## Сборка и проверка

[Уведомления и полные тексты MIT](public/NOTICES.txt) входят в офлайн-кэш. Для передачи материалов CC BY сохраняйте авторство, ссылки на исходники, лицензию и описание изменений. Каталог src/knowledge-data.ts занимает 18 114 байт (около 6,4 КБ gzip). Vite включает его в основной модуль и Worker, поэтому размер каталога не равен приросту всей сборки. Во время работы нет запросов к музыкальным репозиториям.

Для воспроизведения импорта поместите исходники в отдельный каталог с названиями репозиториев и ревизиями из scripts/knowledge.py. Репозиторий Hydrogen должен называться hyd. Распакуйте [Groove MIDI only](https://storage.googleapis.com/magentadata/datasets/groove/groove-v1.0.0-midionly.zip) в тот же каталог, чтобы существовал groove/info.csv. SHA-256 архива 651cbc524ffb891be1a3e46d89dc82a1cecb09a57c748c7b45b844c4841dcc1e. Для обычной сборки загрузка источников не требуется.

```sh
npm ci
python3 scripts/knowledge.py /path/to/sources
npm run build
npm test
```

Тесты сверяют итоговые атаки Worker с каталогом, проверяют влияние матрицы ChoCo при её отключении, повторяемость припевов и преобразование длительностей. При ручной проверке в Chromium после установки Service Worker студия открылась без сети, сгенерировала песню и запустила транспорт. Запуск и пауза проверены также в WebKit. Физический iPhone и субъективная оценка звучания не проверены.

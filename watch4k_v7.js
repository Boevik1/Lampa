(function () {
    'use strict';

    if (window.watch4k_plugin_v7) return;
    window.watch4k_plugin_v7 = true;

    var COMPONENT = 'watch4k_v7';
    var SOURCE_KEY = 'torrents4k_source';
    var FILTER_KEY = 'torrents4k_filter';
    var TIMEOUT = 12000;

    var FILTERS = [
        { id: 'both', name: '4K Dolby Vision + Full HD (сначала 4K)' },
        { id: '4k', name: 'Только 4K (сначала Dolby Vision)' },
        { id: 'fhd', name: 'Только Full HD' },
        { id: 'all', name: 'Все подряд по сидам' }
    ];

    var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="1" y="4" width="22" height="16" rx="3" stroke="currentColor" stroke-width="2"/>' +
        '<text x="12" y="16" text-anchor="middle" font-size="11" font-weight="bold" font-family="Arial" fill="currentColor">4K</text>' +
        '</svg>';

    var CSS = '.w4z{height:100%}' +
        '.w4z__body{padding:0 1.5em 2em}' +
        '.w4z__head{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin-bottom:1em}' +
        '.w4z__btn,.w4z__card{background:rgba(255,255,255,0.1);border-radius:0.6em;border:0}' +
        '.w4z__btn{padding:0.7em 1.1em;margin:0 0.8em 0.8em 0}' +
        '.w4z__card{padding:1em 1.2em;margin-bottom:0.7em}' +
        '.w4z__title{font-size:1.2em;line-height:1.35;word-break:break-word;margin-bottom:0.6em}' +
        '.w4z__meta{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap}' +
        '.w4z__badge{padding:0.2em 0.6em;margin:0 0.5em 0.3em 0;border-radius:0.3em;background:#444;color:#fff}' +
        '.w4z__badge--4k{background:#1565c0}.w4z__badge--fhd{background:#2e7d32}' +
        '.w4z__badge--hdr{background:#b26a00}.w4z__badge--dv{background:#6a1b9a}' +
        '.w4z__badge--cam{background:#c62828}.w4z__badge--seen{background:#00796b}' +
        '.w4z__status{padding:1em 0;opacity:0.8}' +
        '.w4z .selector.focus{background:#fff;color:#000}';

    /* ---------- Утилиты ---------- */

    function trim(s) {
        return String(s === undefined || s === null ? '' : s).replace(/^\s+|\s+$/g, '');
    }

    function normalizeUrl(url) {
        url = trim(url);
        if (!url) return '';
        if (url.indexOf('//') === 0) url = 'https:' + url;
        else if (!/^[a-z][a-z0-9+.\-]*:\/\//i.test(url)) url = 'https://' + url;
        return url.replace(/\/+$/, '');
    }

    function storageGet(name) {
        return trim(Lampa.Storage.get(name, ''));
    }

    function buildSources() {
        var list = [];
        var seen = {};

        function add(id, name, type, rawUrl, key) {
            var url = normalizeUrl(rawUrl);
            var mark = type + '|' + url;
            // булевы значения настроек ("true"/"false") не являются адресами
            if (!url || !/[.:]/.test(trim(rawUrl)) || seen[mark]) return;
            seen[mark] = true;
            list.push({ id: id, name: name, type: type, url: url, key: key || '' });
        }

        add('jackett', 'Jackett', 'jackett', storageGet('jackett_url'), storageGet('jackett_key'));
        add('jackett_two', 'Jackett 2', 'jackett', storageGet('jackett_url_two'), storageGet('jackett_key_two'));
        add('prowlarr', 'Prowlarr', 'prowlarr', storageGet('prowlarr_url'), storageGet('prowlarr_key'));
        add('jacred', 'JacRed из настроек', 'jackett', storageGet('jacred_xyz'), storageGet('jacred_key'));

        return list;
    }

    /* ---------- Сеть ---------- */

    function parseJson(data) {
        if (typeof data !== 'string') return data;
        try {
            return JSON.parse(data);
        } catch (e) {
            return null;
        }
    }

    function xhrGet(url, done, fail) {
        var xhr = new XMLHttpRequest();
        var finished = false;

        function end(data) {
            if (finished) return;
            finished = true;
            if (data) done(data);
            else fail();
        }

        try {
            xhr.open('GET', url, true);
            xhr.timeout = TIMEOUT;
            xhr.onload = function () {
                end(xhr.status >= 200 && xhr.status < 300 ? parseJson(xhr.responseText) : null);
            };
            xhr.onerror = xhr.ontimeout = xhr.onabort = function () {
                end(null);
            };
            xhr.send();
        } catch (e) {
            end(null);
        }
    }

    function request(url, done, fail) {
        var fallbackUsed = false;

        function fallback() {
            if (fallbackUsed) return;
            fallbackUsed = true;
            xhrGet(url, done, fail);
        }

        try {
            var net = new Lampa.Reguest();
            net.timeout(TIMEOUT);
            net.silent(url, function (data) {
                var json = parseJson(data);
                if (json) done(json);
                else fallback();
            }, fallback);
        } catch (e) {
            fallback();
        }
    }

    function searchUrl(source, query) {
        var q = encodeURIComponent(query);
        var key = encodeURIComponent(source.key);

        if (source.type === 'prowlarr') {
            return source.url + '/api/v1/search?type=search&query=' + q + '&apikey=' + key;
        }
        return source.url + '/api/v2.0/indexers/all/results?apikey=' + key + '&Query=' + q;
    }

    /* ---------- Разбор раздач ---------- */

    function has(text, pattern) {
        return new RegExp('(^|[^a-zа-яё0-9])(?:' + pattern + ')(?![a-zа-яё0-9])').test(text);
    }

    function analyze(title) {
        var t = String(title).toLowerCase();
        var quality = 'sd';

        // явное разрешение важнее общих меток (например "1080p из UHD BDRemux")
        if (has(t, '2160[pi]')) quality = '4k';
        else if (has(t, '1080[pi]')) quality = 'fhd';
        else if (has(t, '720p|576p|480p')) quality = 'sd';
        else if (has(t, '4k|uhd|ultra[ ._\\-]?hd')) quality = '4k';
        else if (has(t, 'fhd|bdremux|blu[ \\-]?ray')) quality = 'fhd';

        return {
            quality: quality,
            cam: has(t, 'cam|cam[ \\-]?rip|hd[ \\-]?cam|ts|hd[ \\-]?ts|ts[ \\-]?rip|telesync|telecine|scr|screener|dvd[ \\-]?scr|экранка'),
            hdr: has(t, 'hdr(?:10)?(?:\\+|plus)?'),
            dv: has(t, 'dv|dovi|d\\.v\\.|dolby[ ._\\-]?vision|dvhe|dvh1')
        };
    }

    function parseSeasons(title) {
        var t = String(title).toLowerCase();
        var list = [];

        function collect(re) {
            var m, a, b, n;
            var found = false;
            while ((m = re.exec(t)) !== null) {
                a = parseInt(m[1], 10);
                b = m[2] ? parseInt(m[2], 10) : a;
                if (b < a || b - a > 40) b = a;
                for (n = a; n <= b; n++) {
                    if (list.indexOf(n) < 0) list.push(n);
                }
                found = true;
            }
            return found;
        }

        // S01, S01E05, S01-S03
        collect(/(?:^|[^a-zа-яё0-9])s(\d{1,2})(?:\s*[\-–]\s*s(\d{1,2}))?(?=e\d|[^a-zа-яё0-9]|$)/g);
        // "2 сезон", "1-3 сезоны"; иначе "Сезон: 2", "Season 2"
        if (!collect(/(?:^|[^\d])(\d{1,2})(?:\s*[\-–]\s*(\d{1,2}))?\s*(?:-?[йяи]\s*)?сезон/g)) {
            collect(/(?:сезон[ыа]?|seasons?)\s*[:№]?\s*(\d{1,2})(?!\d)(?:\s*[\-–]\s*(\d{1,2})(?!\d))?/g);
        }
        return list;
    }

    function viewedList() {
        var list = Lampa.Storage.cache ? Lampa.Storage.cache('torrents_view', 5000, []) : Lampa.Storage.get('torrents_view', '[]');
        return list && typeof list.push === 'function' ? list : [];
    }

    // тот же ключ, что и в штатном списке торрентов Lampa
    function viewHash(item) {
        return Lampa.Utils.hash(item.title);
    }

    function setViewed(item, state) {
        var list = viewedList();
        var hash = viewHash(item);
        var index = list.indexOf(hash);
        if (state && index < 0) list.push(hash);
        if (!state && index >= 0) list.splice(index, 1);
        Lampa.Storage.set('torrents_view', list);
    }

    function normalizeItem(raw, type) {
        var prowlarr = type === 'prowlarr';
        var title = trim(prowlarr ? raw.title : raw.Title);
        var magnet = trim(prowlarr ? raw.magnetUrl : raw.MagnetUri);
        var link = trim(prowlarr ? raw.downloadUrl : raw.Link);
        var hash = trim(prowlarr ? raw.infoHash : raw.InfoHash).toLowerCase();
        var match;

        if (!magnet && prowlarr && String(raw.guid).indexOf('magnet:') === 0) magnet = raw.guid;
        if (!hash && magnet) {
            match = magnet.match(/btih:([a-z0-9]+)/i);
            if (match) hash = match[1].toLowerCase();
        }
        if (!magnet && hash) magnet = 'magnet:?xt=urn:btih:' + hash;
        if (!title || (!magnet && !link)) return null;

        return {
            title: title,
            magnet: magnet,
            link: link,
            key: hash || magnet || link,
            seeds: parseInt(prowlarr ? raw.seeders : raw.Seeders, 10) || 0,
            size: Number(prowlarr ? raw.size : raw.Size) || 0,
            tracker: trim(prowlarr ? raw.indexer : raw.Tracker) || 'Неизвестный трекер',
            info: analyze(title),
            seasons: parseSeasons(title),
            ru: /[а-яё]/i.test(title)
        };
    }

    function buildQueries(movie) {
        var isTv = !!(movie.name || movie.original_name || movie.number_of_seasons);
        var names = [movie.title || movie.name, movie.original_title || movie.original_name];
        var year = String(movie.release_date || movie.first_air_date || '').slice(0, 4);
        var stages = [];
        var seen = {};
        var list, i;

        function add(q) {
            q = trim(q);
            if (q && !seen[q.toLowerCase()]) {
                seen[q.toLowerCase()] = true;
                list.push(q);
            }
        }

        // первым идёт русское название, затем оригинальное
        for (i = 0; i < names.length; i++) {
            if (!names[i]) continue;
            list = [];
            add(names[i] + (year ? ' ' + year : ''));
            if (isTv) add(names[i]);
            if (list.length) stages.push(list);
        }
        return stages;
    }

    function rank(item) {
        if (item.info.quality === '4k') return item.info.dv ? 0 : 1;
        return item.info.quality === 'fhd' ? 2 : 3;
    }

    function filterAndSort(items, mode) {
        var result = items.filter(function (item) {
            var q = item.info.quality;
            if (mode === '4k') return q === '4k' && !item.info.cam;
            if (mode === 'fhd') return q === 'fhd' && !item.info.cam;
            if (mode === 'both') return q === '4k' || q === 'fhd';
            return true;
        });

        return result.sort(function (a, b) {
            if (a.info.cam !== b.info.cam) return a.info.cam ? 1 : -1;
            if (mode !== 'all' && rank(a) !== rank(b)) return rank(a) - rank(b);
            if (mode !== 'all' && a.ru !== b.ru) return a.ru ? -1 : 1;
            return b.seeds - a.seeds;
        });
    }

    /* ---------- Экран ---------- */

    function Component(object) {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var root = $('<div class="w4z"></div>');
        var body = $('<div class="w4z__body"></div>');
        var head = $('<div class="w4z__head"></div>');
        var list = $('<div></div>');
        var btnSource = $('<div class="w4z__btn selector"></div>');
        var btnFilter = $('<div class="w4z__btn selector"></div>');
        var btnRefresh = $('<div class="w4z__btn selector">Обновить</div>');
        var movie = object.movie || {};
        var isTv = !!(movie.name || movie.original_name || movie.number_of_seasons);
        var btnSeason = $('<div class="w4z__btn selector"></div>');
        var season = 0;
        var extra = false;
        var items = [];
        var sources = [];
        var source = null;
        var filter = FILTERS[0];
        var last = btnSource[0];
        var generation = 0;
        var loading = false;
        var failed = false;

        function isActive() {
            var active = Lampa.Activity.active();
            return active && active.activity === self.activity &&
                Lampa.Controller.enabled().name === 'content';
        }

        function refocus() {
            if (!isActive()) return;
            Lampa.Controller.collectionSet(scroll.render());
            Lampa.Controller.collectionFocus(last, scroll.render());
        }

        function track(el) {
            el.on('hover:focus', function () {
                last = el[0];
                scroll.update(el, true);
            });
        }

        function updateButtons() {
            btnSource.text('Источник: ' + (source ? source.name : 'не настроен'));
            btnFilter.text('Фильтр: ' + filter.name);
            btnSeason.text('Сезон: ' + (season || 'все'));
        }

        function status(text) {
            list.append($('<div class="w4z__status"></div>').text(text));
        }

        function badge(box, text, type) {
            box.append($('<div class="w4z__badge"></div>')
                .addClass(type ? 'w4z__badge--' + type : '')
                .text(text));
        }

        function card(item) {
            var el = $('<div class="w4z__card selector"></div>');
            el.data('key', item.key);
            var meta = $('<div class="w4z__meta"></div>');
            var info = item.info;

            el.append($('<div class="w4z__title"></div>').text(item.title));

            if (viewedList().indexOf(viewHash(item)) >= 0) badge(meta, 'Просмотрено', 'seen');
            if (info.cam) badge(meta, 'Экранка', 'cam');
            if (info.quality === '4k') badge(meta, '4K', '4k');
            else if (info.quality === 'fhd') badge(meta, 'Full HD', 'fhd');
            else badge(meta, 'HD/SD');
            if (info.hdr) badge(meta, 'HDR', 'hdr');
            if (info.dv) badge(meta, 'Dolby Vision', 'dv');
            badge(meta, 'Сиды: ' + item.seeds);
            badge(meta, item.size ? (item.size / 1073741824).toFixed(2) + ' ГБ' : 'Размер ?');
            badge(meta, item.tracker);
            el.append(meta);

            track(el);
            el.on('hover:enter', function () {
                play(item, el);
            });
            el.on('hover:long', function () {
                last = el[0];
                menu(item);
            });
            return el;
        }

        function addToTorrents(item) {
            if (!Lampa.Torserver || !Lampa.Torserver.add) {
                Lampa.Noty.show('TorrServer недоступен в этой сборке');
                return;
            }
            Lampa.Torserver.add({
                title: (movie.title || movie.name || '') + ' / ' + item.title,
                link: item.magnet || item.link,
                poster: movie.img || movie.poster_path,
                data: { lampa: true, movie: movie }
            }, function () {
                Lampa.Noty.show('Добавлено в «Мои торренты»');
            }, function () {
                Lampa.Noty.show('Не удалось добавить. Проверьте TorrServer.');
            });
        }

        function choose(title, options, onSelect) {
            Lampa.Select.show({
                title: title,
                items: options,
                onSelect: function (option) {
                    Lampa.Controller.toggle('content');
                    onSelect(option);
                },
                onBack: function () {
                    Lampa.Controller.toggle('content');
                }
            });
        }

        function redrawKeeping(item) {
            var index = list.find('.selector').index(last);
            draw();
            var next = list.find('.selector')[index];
            if (next) {
                last = next;
                refocus();
                scroll.update($(next), true);
            }
        }

        function menu(item) {
            choose('Действие', [
                { title: 'Добавить в «Мои торренты»', action: 'add' },
                { title: 'Пометить', subtitle: 'Пометить раздачу с флагом (просмотрено)', action: 'mark' },
                { title: 'Снять отметку', subtitle: 'Снять отметку с раздачи (просмотрено)', action: 'unmark' }
            ], function (option) {
                if (option.action === 'add') {
                    addToTorrents(item);
                    return;
                }
                setViewed(item, option.action === 'mark');
                redrawKeeping(item);
            });
        }

        function chooseSeason() {
            var numbers = [];
            var options = [{ title: 'Все сезоны', number: 0 }];
            var i, j;

            function add(n) {
                if (n > 0 && numbers.indexOf(n) < 0) numbers.push(n);
            }

            for (i = 1; i <= (parseInt(movie.number_of_seasons, 10) || 0); i++) add(i);
            for (i = 0; i < items.length; i++) {
                for (j = 0; j < items[i].seasons.length; j++) add(items[i].seasons[j]);
            }
            numbers.sort(function (a, b) {
                return a - b;
            });
            for (i = 0; i < numbers.length; i++) {
                options.push({ title: 'Сезон ' + numbers[i], number: numbers[i] });
            }

            choose('Сезон', options, function (option) {
                season = option.number;
                draw();
            });
        }

        function play(item, el) {
            if (!Lampa.Torrent || !Lampa.Torrent.start) {
                Lampa.Noty.show('Запуск торрентов недоступен в этой сборке');
                return;
            }
            Lampa.Torrent.back(function () {
                Lampa.Controller.toggle('content');
            });
            setViewed(item, true);
            // бейдж появляется сразу, без перерисовки списка
            if (!el.find('.w4z__badge--seen').length) {
                el.find('.w4z__meta').prepend($('<div class="w4z__badge w4z__badge--seen">Просмотрено</div>'));
            }
            Lampa.Torrent.start({
                title: item.title,
                Title: item.title,
                MagnetUri: item.magnet,
                Link: item.link || item.magnet,
                Seeders: item.seeds,
                Size: item.size,
                Tracker: item.tracker,
                poster: movie.img || movie.poster_path
            }, movie);
        }

        function draw() {
            var visible = filterAndSort(items, filter.id).filter(function (item) {
                return !season || item.seasons.indexOf(season) >= 0;
            });
            var i;

            // если фокус был на карточке, которая сейчас удалится
            if (last !== btnSource[0] && last !== btnFilter[0] && last !== btnRefresh[0] && last !== btnSeason[0]) {
                last = btnRefresh[0];
            }
            list.empty();
            updateButtons();

            if (!source) status('Нет источников. Укажите Jackett или Prowlarr в настройках парсера Lampa и нажмите «Обновить».');
            else if (loading) status('Идёт поиск…');
            else if (failed) status('Источник не отвечает. Проверьте адрес и ключ или выберите другой источник.');
            else if (!visible.length) status(items.length ? 'Под этот фильтр ничего нет. Смените фильтр.' : 'Ничего не найдено.');
            else {
                if (extra) status('Дополняю по оригинальному названию…');
                for (i = 0; i < visible.length; i++) list.append(card(visible[i]));
            }
            refocus();
        }

        function load() {
            var current = ++generation;
            var stages = buildQueries(movie);
            var found = {};
            var stage = 0;
            var pending = 0;
            var success = 0;
            var focused = false;
            var saved = storageGet(SOURCE_KEY);
            var i;

            sources = buildSources();
            source = sources[0] || null;
            for (i = 0; i < sources.length; i++) {
                if (sources[i].id === saved) source = sources[i];
            }

            items = [];
            extra = false;
            failed = false;
            loading = !!(source && stages.length);
            draw();
            if (!loading) return;

            // перерисовка без потери выбранной раздачи
            function show() {
                var key = $(last).data('key');
                var target = null;

                draw();
                list.find('.selector').each(function () {
                    if (key && $(this).data('key') === key) target = this;
                });
                if (!target && !focused) target = list.find('.selector')[0];
                if (!target) return;
                focused = true;
                last = target;
                if (isActive()) {
                    refocus();
                    scroll.update($(target), true);
                }
            }

            function finish() {
                var key;
                if (--pending > 0) return;

                items = [];
                for (key in found) {
                    if (found.hasOwnProperty(key)) items.push(found[key]);
                }
                stage++;

                if (stage < stages.length) {
                    if (items.length) {
                        loading = false;
                        extra = true;
                        show();
                    }
                    next();
                    return;
                }
                loading = false;
                extra = false;
                failed = !success && !items.length;
                show();
            }

            function run(query) {
                var type = source.type;
                request(searchUrl(source, query), function (json) {
                    var rows, item, key, j;
                    if (current !== generation) return;
                    rows = type === 'prowlarr' ? json : json.Results;
                    if (rows && typeof rows.length === 'number') {
                        success++;
                        for (j = 0; j < rows.length; j++) {
                            item = normalizeItem(rows[j] || {}, type);
                            if (!item) continue;
                            key = 'k:' + item.key;
                            if (!found[key] || item.seeds > found[key].seeds) found[key] = item;
                        }
                    }
                    finish();
                }, function () {
                    if (current === generation) finish();
                });
            }

            function next() {
                var queries = stages[stage];
                var j;
                pending = queries.length;
                for (j = 0; j < queries.length; j++) run(queries[j]);
            }

            next();
        }

        this.create = function () {
            var saved = storageGet(FILTER_KEY);
            var i;

            for (i = 0; i < FILTERS.length; i++) {
                if (FILTERS[i].id === saved) filter = FILTERS[i];
            }

            track(btnSource);
            track(btnFilter);
            track(btnRefresh);
            track(btnSeason);
            btnSeason.on('hover:enter', chooseSeason);

            btnSource.on('hover:enter', function () {
                var index = -1;
                var j;
                sources = buildSources();
                if (!sources.length) {
                    load();
                    return;
                }
                for (j = 0; j < sources.length; j++) {
                    if (source && sources[j].id === source.id) index = j;
                }
                Lampa.Storage.set(SOURCE_KEY, sources[(index + 1) % sources.length].id);
                load();
            });

            btnFilter.on('hover:enter', function () {
                filter = FILTERS[(FILTERS.indexOf(filter) + 1) % FILTERS.length];
                Lampa.Storage.set(FILTER_KEY, filter.id);
                draw();
            });

            btnRefresh.on('hover:enter', load);

            head.append(btnSource).append(btnFilter);
            if (isTv) head.append(btnSeason);
            head.append(btnRefresh);
            body.append(head).append($('<div class="w4z__status">Версия 7</div>')).append(list);
            scroll.append(body);
            root.append(scroll.render());
            if (scroll.minus) scroll.minus();

            this.activity.loader(false);
            load();
            return this.render();
        };

        this.start = function () {
            var active = Lampa.Activity.active();
            if (active && active.activity !== this.activity) return;

            if (Lampa.Layer && Lampa.Layer.update) Lampa.Layer.update(root);
            Lampa.Controller.add('content', {
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render());
                    Lampa.Controller.collectionFocus(last, scroll.render());
                },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (Navigator.canmove('down')) Navigator.move('down');
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () {
                    if (Navigator.canmove('right')) Navigator.move('right');
                },
                back: function () {
                    Lampa.Activity.backward();
                }
            });
            Lampa.Controller.toggle('content');
        };

        this.pause = function () {};
        this.stop = function () {};

        this.render = function () {
            return root;
        };

        this.destroy = function () {
            generation++;
            scroll.destroy();
            root.remove();
        };
    }

    /* ---------- Кнопка на странице фильма ---------- */

    function addButton(event) {
        if (event.type !== 'complite') return;

        var page = event.object.activity.render();
        var movie = (event.data && event.data.movie) || event.object.card;
        if (!movie || page.find('.view--watch4k7').length) return;

        var button = $('<div class="full-start__button selector view--watch4k7">' + ICON + '<span>Смотреть</span></div>');

        button.on('hover:enter', function () {
            Lampa.Activity.push({
                url: '',
                title: 'Смотреть',
                component: COMPONENT,
                movie: movie,
                page: 1
            });
        });

        var torrent = page.find('.view--torrent');
        if (torrent.length) torrent.last().after(button);
        else page.find('.full-start-new__buttons, .full-start__buttons').first().append(button);
    }

    function init() {
        $('head').append('<style>' + CSS + '</style>');
        Lampa.Component.add(COMPONENT, Component);
        Lampa.Listener.follow('full', addButton);
    }

    function waitLampa() {
        if (!window.Lampa || !window.Lampa.Listener) {
            setTimeout(waitLampa, 200);
            return;
        }
        if (window.appready) init();
        else {
            Lampa.Listener.follow('app', function (e) {
                if (e.type === 'ready') init();
            });
        }
    }

    waitLampa();
})();

(function () {
    'use strict';

    if (window.watch4k_plugin_v10) return;
    window.watch4k_plugin_v10 = true;

    var COMPONENT = 'watch4k_v10';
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

    var CSS = '.w5c{height:100%}' +
        '.w5c__body{padding:0 1.5em 2em}' +
        '.w5c__head{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin-bottom:1em}' +
        '.w5c__btn,.w5c__card{background:rgba(255,255,255,0.1);border-radius:0.6em;border:0}' +
        '.w5c__btn{padding:0.7em 1.1em;margin:0 0.8em 0.8em 0}' +
        '.w5c__card{padding:1em 1.2em;margin-bottom:0.7em}' +
        '.w5c__title{font-size:1.2em;line-height:1.35;word-break:break-word;margin-bottom:0.6em}' +
        '.w5c__meta{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap}' +
        '.w5c__badge{padding:0.2em 0.6em;margin:0 0.5em 0.3em 0;border-radius:0.3em;background:#444;color:#fff}' +
        '.w5c__badge--4k{background:#1565c0}.w5c__badge--fhd{background:#2e7d32}' +
        '.w5c__badge--hdr{background:#b26a00}.w5c__badge--dv{background:#6a1b9a}' +
        '.w5c__badge--cam{background:#c62828}.w5c__badge--seen{background:#00796b}' +
        '.w5c__status{padding:1em 0;opacity:0.8}' +
        '.w5c .selector.focus{background:#fff;color:#000}' +
        '.w5c .w5c__card{background:rgba(0,0,0,0.3);border:0.2em solid transparent}' +
        '.w5c .w5c__card.focus{background:rgba(0,0,0,0.45);color:#fff;border-color:#fff}' +
        '.w5c__mid,.w5c__foot,.w5c__right,.w5c__left,.w5c__se{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center}' +
        '.w5c__mid{-webkit-align-items:flex-start;align-items:flex-start}' +
        '.w5c__meta{-webkit-flex:1;flex:1;min-width:0}' +
        '.w5c__se{border:0.15em solid rgba(255,255,255,0.25);border-radius:0.6em;margin-right:0.8em;overflow:hidden;font-size:1.2em}' +
        '.w5c__se div{padding:0.8em 0.7em}.w5c__se div:first-child{background:rgba(255,255,255,0.2);font-weight:bold}' +
        '.w5c__badge{display:-webkit-inline-flex;display:inline-flex;-webkit-align-items:center;align-items:center;border:0.1em solid transparent}' +
        '.w5c__badge svg{width:1em;height:1em;margin-right:0.4em}' +
        '.w5c .w5c__badge--4k{background:transparent;border-color:#5fc7a0;color:#7fe0ba;font-weight:bold}' +
        '.w5c .w5c__badge--fhd{background:transparent;border-color:#f2c94c;color:#ffd866;font-weight:bold}' +
        '.w5c__foot{-webkit-flex-wrap:wrap;flex-wrap:wrap;-webkit-justify-content:space-between;justify-content:space-between;margin-top:0.5em}' +
        '.w5c__left span{opacity:0.6;margin-right:1.2em}' +
        '.w5c__right{-webkit-flex-wrap:wrap;flex-wrap:wrap}' +
        '.w5c__stat{margin-left:0.9em}.w5c__stat b{display:inline-block;border:0.13em solid;border-radius:0.4em;padding:0.1em 0.5em;margin-left:0.3em}' +
        '.w5c__stat--seed b{color:#6fd6a8}.w5c__stat--leech b{color:#ef7b83}.w5c__stat--size b{color:#b7b0ee}';

    var ICONS = {
        film: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="2" width="14" height="12" rx="2"/><path d="M5 2v12M11 2v12M1 8h14"/></svg>',
        wave: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 6v4M5 3v10M8 1v14M11 4v8M14 6v4"/></svg>',
        mic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="1" width="6" height="9" rx="3" fill="currentColor"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/></svg>',
        sub: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M4 9h3M9 9h3"/></svg>'
    };

    var MONTHS = ['Января', 'Февраля', 'Марта', 'Апреля', 'Мая', 'Июня', 'Июля', 'Августа', 'Сентября', 'Октября', 'Ноября', 'Декабря'];

    function formatDate(value) {
        var m = String(value || '').match(/^(\d{4})-(\d\d)-(\d\d)/);
        if (!m || m[1] < '2000' || !MONTHS[m[2] - 1]) return '';
        return Number(m[3]) + ' ' + MONTHS[m[2] - 1];
    }

    function parseEpisodes(title) {
        var t = String(title).toLowerCase();
        var m = t.match(/s\d{1,2}[ ._]?e(\d{1,3})(?:\s*-\s*(?:s\d{1,2})?e?(\d{1,3})(?!\d))?/) ||
            t.match(/сери[ияй]\s*:?\s*(\d{1,3})(?!\d)(?:\s*[\-–]\s*(\d{1,3}))?/) ||
            t.match(/(\d{1,3})(?:\s*[\-–]\s*(\d{1,3}))?\s*сери/);
        if (!m) return '';
        return Number(m[1]) + (m[2] ? '-' + Number(m[2]) : '');
    }

    // дорожки берём из ffprobe (его отдаёт JacRed), иначе из названия
    function mediaInfo(title, probe) {
        var info = { size: '', channels: '', audio: [], subs: [] };
        var i, stream, tags, lang, name, m;

        function add(list, value) {
            if (value && list.indexOf(value) < 0 && list.length < 5) list.push(value);
        }

        if (probe && probe.length) {
            for (i = 0; i < probe.length; i++) {
                stream = probe[i] || {};
                tags = stream.tags || {};
                lang = String(tags.language || '').toUpperCase();
                if (lang === 'UND') lang = '';
                if (stream.codec_type === 'video' && stream.width > 700 && !info.size) {
                    info.size = stream.width + 'x' + stream.height;
                }
                if (stream.codec_type === 'audio') {
                    if (!info.channels && stream.channels) {
                        info.channels = stream.channels === 8 ? '7.1' : stream.channels === 6 ? '5.1' : stream.channels === 2 ? '2.0' : '';
                    }
                    name = trim(tags.title);
                    if (name.length > 24) name = name.slice(0, 23) + '…';
                    add(info.audio, lang && name ? lang + ' - ' + name : lang || name);
                }
                if (stream.codec_type === 'subtitle') add(info.subs, lang);
            }
        }

        if (!info.channels) {
            m = title.match(/(?:^|[^\d.])(2\.0|5\.1|7\.1)(?![\d.])/);
            if (m) info.channels = m[1];
        }
        if (!info.audio.length) {
            if (/(^|[^a-zа-яё])(dub|дубляж|дублированный)(?![a-zа-яё])/i.test(title)) add(info.audio, 'Дубляж');
            if (/(^|[^a-z])mvo(?![a-z])|многоголос/i.test(title)) add(info.audio, 'Многоголосый');
            if (/(^|[^a-z])dvo(?![a-z])|двухголос/i.test(title)) add(info.audio, 'Двухголосый');
            if (/(^|[^a-z])avo(?![a-z])|авторск/i.test(title)) add(info.audio, 'Авторский');
            if (/original|оригинал/i.test(title)) add(info.audio, 'Original');
        }
        if (!info.subs.length) {
            m = title.match(/(?:subs?|субтитры)\s*:?\s*\(([^)]*)\)/i);
            if (m) {
                m = m[1].split(/[,\/]/);
                for (i = 0; i < m.length; i++) add(info.subs, trim(m[i]).toUpperCase());
            }
        }
        return info;
    }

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
            episodes: parseEpisodes(title),
            media: mediaInfo(title, raw.ffprobe),
            date: formatDate(prowlarr ? raw.publishDate : raw.PublishDate),
            peers: parseInt(prowlarr ? raw.leechers : raw.Peers, 10) || 0,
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
        var root = $('<div class="w5c"></div>');
        var body = $('<div class="w5c__body"></div>');
        var head = $('<div class="w5c__head"></div>');
        var list = $('<div></div>');
        var btnSource = $('<div class="w5c__btn selector"></div>');
        var btnFilter = $('<div class="w5c__btn selector"></div>');
        var btnRefresh = $('<div class="w5c__btn selector">Обновить</div>');
        var movie = object.movie || {};
        var isTv = !!(movie.name || movie.original_name || movie.number_of_seasons);
        var btnSeason = $('<div class="w5c__btn selector"></div>');
        var season = 0;
        var extra = false;
        var PAGE = 15;
        var rows = [];
        var shown = 0;
        var viewed = [];
        var waiting = false;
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
            list.append($('<div class="w5c__status"></div>').text(text));
        }

        function badge(box, text, type, icon) {
            var el = $('<div class="w5c__badge"></div>').addClass(type ? 'w5c__badge--' + type : '');
            if (icon) el.append(ICONS[icon]);
            el.append($('<span></span>').text(text));
            box.append(el);
        }

        function stat(box, label, value, type) {
            var el = $('<div class="w5c__stat"></div>').addClass('w5c__stat--' + type).text(label);
            el.append($('<b></b>').text(value));
            box.append(el);
        }

        function card(item) {
            var el = $('<div class="w5c__card selector"></div>');
            var mid = $('<div class="w5c__mid"></div>');
            var meta = $('<div class="w5c__meta"></div>');
            var foot = $('<div class="w5c__foot"></div>');
            var left = $('<div class="w5c__left"></div>');
            var right = $('<div class="w5c__right"></div>');
            var info = item.info;
            var media = item.media;
            var seasons = item.seasons.slice().sort(function (a, b) {
                return a - b;
            });
            var box, i;

            el.data('key', item.key);
            el.append($('<div class="w5c__title"></div>').text(item.title));

            if (isTv && seasons.length) {
                box = $('<div class="w5c__se"></div>');
                box.append($('<div></div>').text('S' + seasons[0] + (seasons.length > 1 ? '-' + seasons[seasons.length - 1] : '')));
                if (item.episodes) box.append($('<div></div>').text(item.episodes));
                mid.append(box);
            }

            if (viewed.indexOf(viewHash(item)) >= 0) badge(meta, 'Просмотрено', 'seen');
            if (info.cam) badge(meta, 'Экранка', 'cam');
            if (info.quality === '4k') badge(meta, '4K', '4k');
            else if (info.quality === 'fhd') badge(meta, 'Full HD', 'fhd');
            else badge(meta, 'HD/SD');
            if (info.hdr) badge(meta, 'HDR', 'hdr');
            if (info.dv) badge(meta, 'Dolby Vision', 'dv');
            if (media.size) badge(meta, media.size, '', 'film');
            if (media.channels) badge(meta, media.channels, '', 'wave');
            for (i = 0; i < media.audio.length; i++) badge(meta, media.audio[i], '', 'mic');
            for (i = 0; i < media.subs.length; i++) badge(meta, media.subs[i], '', 'sub');
            mid.append(meta);

            if (item.date) left.append($('<span></span>').text(item.date));
            left.append($('<span></span>').text(item.tracker));
            stat(right, 'Раздают:', item.seeds, 'seed');
            stat(right, 'Качают:', item.peers, 'leech');
            stat(right, '', item.size ? (item.size / 1073741824).toFixed(2) + ' ГБ' : '? ГБ', 'size');
            foot.append(left).append(right);
            el.append(mid).append(foot);

            track(el);
            // ближе к концу списка подгружаем следующую порцию
            el.on('hover:focus', function () {
                var current = generation;
                if (waiting || shown >= rows.length) return;
                if (list.find('.w5c__card').index(el) < shown - 4) return;
                waiting = true;
                setTimeout(function () {
                    waiting = false;
                    if (current !== generation) return;
                    appendPage();
                    refocus();
                }, 0);
            });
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
            var index = list.find('.w5c__card').index(last);
            draw();
            var next = index >= 0 ? reveal(index) : null;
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
            if (!el.find('.w5c__badge--seen').length) {
                el.find('.w5c__meta').prepend($('<div class="w5c__badge w5c__badge--seen">Просмотрено</div>'));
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

        function appendPage() {
            var end = Math.min(shown + PAGE, rows.length);
            var more;

            list.find('.w5c__more').remove();
            viewed = viewedList();
            for (; shown < end; shown++) list.append(card(rows[shown]));

            // запасной способ для сенсорного экрана
            if (shown < rows.length) {
                more = $('<div class="w5c__btn w5c__more selector"></div>').text('Показать ещё (' + (rows.length - shown) + ')');
                track(more);
                more.on('hover:enter', function () {
                    var index = shown;
                    appendPage();
                    last = list.find('.w5c__card')[index] || btnRefresh[0];
                    refocus();
                });
                list.append(more);
            }
        }

        // дорисовывает список до нужной раздачи и возвращает её
        function reveal(index) {
            while (shown <= index && shown < rows.length) appendPage();
            return list.find('.w5c__card')[index];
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
            rows = [];
            shown = 0;
            updateButtons();

            if (!source) status('Нет источников. Укажите Jackett или Prowlarr в настройках парсера Lampa и нажмите «Обновить».');
            else if (loading) status('Идёт поиск…');
            else if (failed) status('Источник не отвечает. Проверьте адрес и ключ или выберите другой источник.');
            else if (!visible.length) status(items.length ? 'Под этот фильтр ничего нет. Смените фильтр.' : 'Ничего не найдено.');
            else {
                if (extra) status('Дополняю по оригинальному названию…');
                rows = visible;
                appendPage();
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
                var i;

                draw();
                for (i = 0; key && i < rows.length; i++) {
                    if (rows[i].key === key) {
                        target = reveal(i);
                        break;
                    }
                }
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
            body.append(head).append($('<div class="w5c__status">Версия 10</div>')).append(list);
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
        if (!movie || page.find('.view--watch4k10').length) return;

        var button = $('<div class="full-start__button selector view--watch4k10">' + ICON + '<span>Смотреть</span></div>');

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

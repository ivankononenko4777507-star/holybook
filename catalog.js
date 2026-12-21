'use strict';

// SQLite is the interchange format used by all three editions. IndexedDB commits
// the whole snapshot atomically, even when two tabs edit the catalog at once.
const Catalog = (() => {
    const databaseName = 'holybook:' + new URL('./', document.baseURI).pathname;
    const schema = [
        "CREATE TABLE songs(id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', song_key TEXT NOT NULL, body TEXT NOT NULL, favorite INTEGER NOT NULL DEFAULT 0)",
        "CREATE TABLE song_keys(song_id INTEGER PRIMARY KEY REFERENCES songs(id) ON DELETE CASCADE, selected_key TEXT NOT NULL)",
        "CREATE TABLE setlists(id INTEGER PRIMARY KEY, name TEXT NOT NULL)",
        "CREATE TABLE setlist_songs(setlist_id INTEGER NOT NULL REFERENCES setlists(id) ON DELETE CASCADE, song_id INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE, position INTEGER NOT NULL, PRIMARY KEY(setlist_id,song_id))",
        "CREATE TABLE settings(name TEXT PRIMARY KEY,value TEXT)",
        "INSERT INTO settings VALUES('initialized','1')"
    ];
    let engine, store;
    const open = (async () => {
        engine = await initSqlJs({locateFile: file => new URL('vendor/' + file, document.baseURI).href});
        store = await new Promise((resolve, reject) => {
            const req = indexedDB.open(databaseName, 1);
            req.onupgradeneeded = () => req.result.createObjectStore('library').put(true,'install-starter');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        store.onversionchange = () => store.close();
        await installStarter();
    })();

    async function installStarter() {
        const marker = await new Promise((resolve,reject) => {
            const request=store.transaction('library').objectStore('library').get('install-starter');
            request.onsuccess=()=>resolve(request.result);
            request.onerror=()=>reject(request.error);
        });
        if(!marker)return;
        const response=await fetch(new URL('starter.sqlite3',document.baseURI));
        if(!response.ok)throw Error(t('Не удалось загрузить стартовый каталог'));
        const bytes=new Uint8Array(await response.arrayBuffer());
        const check=new engine.Database(bytes);
        try {catalog(check);} finally {check.close();}
        await new Promise((resolve,reject)=>{
            const tx=store.transaction('library','readwrite'), table=tx.objectStore('library');
            const pending=table.get('install-starter');
            pending.onsuccess=()=>{
                if(!pending.result)return;
                const saved=table.getKey('sqlite');
                saved.onsuccess=()=>{
                    if(saved.result===undefined)table.put(bytes,'sqlite');
                    table.delete('install-starter');
                };
            };
            tx.oncomplete=resolve;
            tx.onabort=()=>reject(tx.error);
        });
    }

    function fresh() {
        const db = new engine.Database();
        schema.forEach(sql => db.run(sql));
        return db;
    }
    function rows(db, sql, params = []) {
        const statement = db.prepare(sql), result = [];
        try {
            statement.bind(params);
            while (statement.step()) result.push(statement.getAsObject());
            return result;
        } finally { statement.free(); }
    }
    function catalog(db) {
        return {
            songs: rows(db, 'SELECT s.*, COALESCE(k.selected_key,s.song_key) AS current_key FROM songs s LEFT JOIN song_keys k ON s.id=k.song_id'),
            lists: rows(db, 'SELECT id,name FROM setlists ORDER BY id DESC'),
            members: rows(db, 'SELECT setlist_id,song_id,position FROM setlist_songs ORDER BY setlist_id,position,song_id')
        };
    }
    async function transact(write, fn) {
        await open;
        return new Promise((resolve,reject) => {
            const tx = store.transaction('library',write ? 'readwrite' : 'readonly');
            const table = tx.objectStore('library');
            let value, failure;
            tx.oncomplete = () => resolve(value);
            tx.onabort = () => reject(failure || tx.error || Error(t('Не удалось сохранить каталог')));
            const req = table.get('sqlite');
            req.onsuccess = () => {
                let db;
                try {
                    db = req.result ? new engine.Database(req.result) : fresh();
                    db.run('PRAGMA foreign_keys=ON');
                    value = fn(db);
                    if (write) table.put(db.export(),'sqlite');
                } catch (err) { failure = err; tx.abort(); }
                finally { if (db) db.close(); }
            };
        });
    }
    function nonempty(value, msg) {
        if (typeof value !== 'string' || !value.trim()) throw Error(msg);
        return value.trim();
    }
    function key(value) {
        if (typeof value !== 'string' || !/^[A-GH][#b]?m?$/.test(value)) throw Error(t('Некорректная тональность'));
        return Chords.normalizeKey(value);
    }
    function change(action, p) {
        return transact(true, db => {
            let id = p.id;
            switch (action) {
                case 'song': {
                    const title = nonempty(p.title,t('Введите название песни'));
                    nonempty(p.body,t('Введите текст песни'));
                    const values = [title, p.author.trim(), key(p.key), Chords.normalizeBody(p.body)];
                    if (id) {
                        db.run("DELETE FROM song_keys WHERE song_id=? AND EXISTS(SELECT 1 FROM songs WHERE id=? AND (CASE song_key WHEN 'B' THEN 'H' WHEN 'Bm' THEN 'Hm' ELSE song_key END)<>?)",[id,id,key(p.key)]);
                        db.run('UPDATE songs SET title=?,author=?,song_key=?,body=? WHERE id=?',[...values,id]);
                        if (!db.getRowsModified()) throw Error(t('Эта песня уже удалена'));
                    } else {
                        db.run('INSERT INTO songs(title,author,song_key,body) VALUES(?,?,?,?)',values);
                        id = rows(db,'SELECT last_insert_rowid() AS id')[0].id;
                    }
                    break;
                }
                case 'key': db.run('INSERT OR REPLACE INTO song_keys VALUES(?,?)',[id,key(p.key)]); break;
                case 'removeSong': db.run('DELETE FROM songs WHERE id=?',[id]); break;
                case 'newList':
                    db.run('INSERT INTO setlists(name) VALUES(?)',[nonempty(p.name,t('Введите название списка'))]);
                    id = rows(db,'SELECT last_insert_rowid() AS id')[0].id;
                    break;
                case 'rename': db.run('UPDATE setlists SET name=? WHERE id=?',[nonempty(p.name,t('Введите название списка')),p.list]); break;
                case 'removeList': db.run('DELETE FROM setlists WHERE id=?',[p.list]); break;
                case 'add': db.run('INSERT OR IGNORE INTO setlist_songs SELECT ?,?,COALESCE(MAX(position),0)+1 FROM setlist_songs WHERE setlist_id=?',[p.list,id,p.list]); break;
                case 'remove': db.run('DELETE FROM setlist_songs WHERE setlist_id=? AND song_id=?',[p.list,id]); break;
                case 'move': {
                    const pair = rows(db,'SELECT song_id,position FROM setlist_songs WHERE setlist_id=? AND song_id IN (?,?) ORDER BY song_id',[p.list,id,p.other]);
                    if (pair.length === 2) db.run('UPDATE setlist_songs SET position=CASE song_id WHEN ? THEN ? ELSE ? END WHERE setlist_id=? AND song_id IN (?,?)',[pair[0].song_id,pair[1].position,pair[0].position,p.list,id,p.other]);
                    break;
                }
                default: throw Error(t('Неизвестное действие'));
            }
            return {id,data:catalog(db)};
        });
    }

    // Read only data from known tables. Never install the source schema or triggers.
    async function inspect(file) {
        await open;
        if (file.size > 64*1024*1024) throw Error(t('Размер копии превышает 64 МБ'));
        const input = new Uint8Array(await file.arrayBuffer());
        if (String.fromCharCode(...input.slice(0,16)) !== 'SQLite format 3\0') throw Error(t('Выберите резервную копию каталога (.db)'));
        const source = new engine.Database(input);
        try {
            source.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON');
            const invalid = () => { throw Error(t('Проверьте файл базы HolyPad. Каталог не изменён.')); };
            const tables = new Set(rows(source,'PRAGMA table_list').filter(t=>t.type==='table' && t.schema==='main').map(t=>t.name));
            if (!tables.has('songs')) throw Error(t('В файле нет каталога песен HolyPad'));
            if(rows(source,'PRAGMA quick_check(1)')[0]?.quick_check!=='ok') invalid();
            const hasFavorite = rows(source,"PRAGMA table_info('songs')").some(c=>c.name==='favorite');
            const songs = rows(source,hasFavorite
                ? 'SELECT id,title,author,song_key,body,favorite FROM songs ORDER BY id'
                : 'SELECT id,title,author,song_key,body,0 AS favorite FROM songs ORDER BY id');
            const keys = tables.has('song_keys') ? rows(source,'SELECT song_id,selected_key FROM song_keys') : [];
            const lists = tables.has('setlists') ? rows(source,'SELECT id,name FROM setlists ORDER BY id') : [];
            const members = tables.has('setlist_songs') ? rows(source,'SELECT setlist_id,song_id,position FROM setlist_songs ORDER BY setlist_id,position,song_id') : [];
            const ids = new Set(), listIds = new Set(), keyed = new Set();
            for(const s of songs){
                if(!Number.isSafeInteger(s.id)||ids.has(s.id)||(s.author!=null&&typeof s.author!=='string'))invalid();
                ids.add(s.id);
                nonempty(s.title,t('Пустое название в копии'));
                nonempty(s.body,t('Повреждённый текст'));
                s.song_key=key(s.song_key);
                s.body=Chords.normalizeBody(s.body.replace(/\r\n?/g,'\n'));
            }
            for(const k of keys){
                if(!ids.has(k.song_id)||keyed.has(k.song_id))invalid();
                keyed.add(k.song_id);
                k.selected_key=key(k.selected_key);
            }
            for(const l of lists){
                if(!Number.isSafeInteger(l.id)||listIds.has(l.id))invalid();
                listIds.add(l.id);
                nonempty(l.name,t('Пустое название в копии'));
            }
            for(const m of members){
                if(!listIds.has(m.setlist_id)||!ids.has(m.song_id)||!Number.isSafeInteger(m.position))invalid();
            }
            return {songs,keys,lists,members};
        } finally { source.close(); }
    }
    // Match Windows: title + original song text. Do not collapse spaces inside
    // a line: they align the chords. A different arrangement is a separate song.
    function identity(s) {
        const title=s.title.trim().toLowerCase().replace(/\s+/g,' ');
        const body=Chords.normalizeBody(s.body.replace(/\r\n?/g,'\n')).trim()
            .split('\n').map(line=>line.trimEnd()).join('\n');
        return JSON.stringify([title,body]);
    }
    const listName = name => name.trim().toLowerCase();
    function merge(copy) {
        // Read the latest local snapshot inside the write transaction, even if
        // another tab saved a song while the confirmation dialog was open.
        return transact(true,db=>{
            const known=new Map(), existing=new Map(), lastPosition=new Map();
            const songIds=new Map(), listIds=new Map();
            const selected=new Map(copy.keys.map(k=>[k.song_id,k.selected_key]));
            const added={songs:0,lists:0,members:0};
            const lastId=()=>rows(db,'SELECT last_insert_rowid() AS id')[0].id;
            for(const s of rows(db,'SELECT id,title,body FROM songs ORDER BY id DESC')) known.set(identity(s),s.id);
            for(const l of rows(db,'SELECT id,name FROM setlists ORDER BY id DESC')) existing.set(listName(l.name),l.id);
            for(const m of rows(db,'SELECT setlist_id,MAX(position) AS pos FROM setlist_songs GROUP BY setlist_id'))
                lastPosition.set(m.setlist_id,m.pos);

            for(const s of copy.songs){
                const match=identity(s);
                if(!known.has(match)){
                    db.run('INSERT INTO songs(title,author,song_key,body,favorite) VALUES(?,?,?,?,?)',
                        [s.title.trim(),s.author||'',s.song_key,s.body,s.favorite?1:0]);
                    const id=lastId(), chosen=selected.get(s.id);
                    known.set(match,id);
                    if(chosen && chosen!==s.song_key && chosen.endsWith('m')===s.song_key.endsWith('m'))
                        db.run('INSERT INTO song_keys(song_id,selected_key) VALUES(?,?)',[id,chosen]);
                    added.songs++;
                }
                songIds.set(s.id,known.get(match));
            }
            for(const l of copy.lists){
                const name=listName(l.name);
                if(!existing.has(name)){
                    db.run('INSERT INTO setlists(name) VALUES(?)',[l.name.trim()]);
                    existing.set(name,lastId());
                    added.lists++;
                }
                listIds.set(l.id,existing.get(name));
            }
            for(const m of copy.members){
                const lid=listIds.get(m.setlist_id),sid=songIds.get(m.song_id);
                const pos=(lastPosition.get(lid)??0)+1;
                db.run('INSERT INTO setlist_songs(setlist_id,song_id,position) VALUES(?,?,?) ON CONFLICT(setlist_id,song_id) DO NOTHING',[lid,sid,pos]);
                if(db.getRowsModified()){
                    lastPosition.set(lid,pos);
                    added.members++;
                }
            }
            return {data:catalog(db),added};
        });
    }
    return {read:()=>transact(false,catalog), change, inspect, merge, exportFile:()=>transact(false,db=>db.export())};
})();

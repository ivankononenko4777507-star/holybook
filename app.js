'use strict';
const by=id=>document.getElementById(id);
const view=by('view'), tabs=by('tabs'), over=by('overlay'), dialog=by('dialog');
let data={songs:[],lists:[],members:[]}, screen='library', tab='songs', list=0, selected=0, picking=false, query='', draft=null;
let zoom=Number(localStorage.getItem('zoom'))||16, timer;
function el(tag,text='',cls=''){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
function row(...items){const n=el('div','','row');n.append(...items);return n;}
function toast(msg){by('toast').textContent=msg;by('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>by('toast').hidden=true,3200);}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);}
function closeModal(){over.hidden=true;clear(dialog);}
function modal(title,...items){clear(dialog);dialog.append(el('h2',title),...items);over.hidden=false;}
function confirmAction(title,fn,yes=t('Удалить')){modal(title,row(button(t('Отмена'),closeModal),button(yes,()=>{closeModal();fn();},'primary')));}
function editName(title,value,fn){const field=el('input');field.value=value;modal(title,field,row(button(t('Отмена'),closeModal),button(t('Сохранить'),()=>{if(!field.value.trim())return field.focus();closeModal();fn(field.value.trim());},'primary')));field.focus();}
function entry(t,fn){return button(t,()=>{closeModal();fn();},'entry');}
let saving=false;
const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('holybook:' + new URL('./',document.baseURI).pathname) : null;
async function write(action,params,fn){
    if(saving)return;
    saving=true;
    try{
        const result=await Catalog.change(action,{...params});
        data=result.data;
        if(fn)fn(result.id);
        render();
        updates?.postMessage('changed');
        navigator.storage?.persist?.().catch(()=>{});
    }catch(e){toast(e.message);}
    finally{saving=false;}
}
function song(){
    const s=data.songs.find(item=>item.id===selected);
    return s&&{...s,song_key:Chords.normalizeKey(s.song_key),current_key:Chords.normalizeKey(s.current_key)};
}
function currentList(){return data.lists.find(s=>s.id===list);}
function memberIds(){return data.members.filter(m=>m.setlist_id===list).map(m=>m.song_id);}
async function refreshCatalog(){
    try{
        data=await Catalog.read();
        if(!currentList())list=data.lists[0]?.id||0;
        if(screen==='detail'&&!song())screen='library';
        if(screen!=='edit' && over.hidden && document.activeElement?.type!=='search')render();
    }catch(e){
        if(view.getAttribute('aria-busy')==='true'){
            clear(view);
            view.append(el('p',t('Не удалось открыть хранилище песен. Проверьте доступное место и разрешения Safari.')),button(t('Повторить'),()=>location.reload()));
        }
        toast(e.message);
    }finally{view.removeAttribute('aria-busy');}
}
function setTab(value){tab=value;screen='library';query='';picking=false;render();}
function choices(original){return original.endsWith('m')?Chords.keys.map(k=>k+'m'):Chords.keys;}
function selectBox(values,value,onchange){
    const n=el('select');values.forEach(([k,t])=>{const o=el('option',t);o.value=k;n.append(o);});
    n.value=value;n.onchange=()=>onchange(n.value);return n;
}
function openSong(id){selected=id;screen='detail';render();window.scrollTo(0,0);}
function addSetNavigation(actions,id){
    if(tab!=='sets'||picking||!currentList())return;
    // Follow the set order, not the filtered search results.
    const ids=memberIds(),at=ids.indexOf(id);
    if(at<0||ids.length<2)return;
    const nav=el('div','','set-navigation');
    for(const step of [-1,1]){
        const index=at+step;
        if(index<0||index>=ids.length)continue;
        const label=step<0?t('Предыдущая песня'):t('Следующая песня');
        const arrow=button('',()=>openSong(ids[index]),step<0?'set-prev':'set-next');
        arrow.title=label;
        arrow.setAttribute('aria-label',label);
        nav.append(arrow);
    }
    actions.classList.add('with-navigation');
    actions.append(nav);
}
// The SQLite snapshot replaces song objects on every write. Cache only for
// the lifetime of those objects, so an edit or import cannot leave stale hits.
const searchCache=new WeakMap();
function searchForm(text){
    return text.normalize('NFC').toLowerCase().replace(/ё/g,'е')
        .replace(/[\u00ad\u0300\u0301\u200b-\u200d\ufeff]/g,'')
        .replace(/['’ʼ]/g,'')
        .replace(/[\s.,!?;:…«»"“”()[\]{}–—‐‑-]+/g,' ').trim();
}
function searchable(song){
    if(searchCache.has(song))return searchCache.get(song);
    // Singers type complete words, even when a chord splits a syllable.
    const body=song.body||'';
    const lyrics=body.includes('[')
        ? Chords.sheet(body,song.song_key,song.song_key,false,false).map(row=>row[1]).join('\n')
        : body;
    let text=searchForm(song.title+' '+(song.author||'')+' '+lyrics);
    if(/[-‐‑]/.test(lyrics))text+=' '+searchForm(lyrics.replace(/[-‐‑]\s*/g,''));
    if(lyrics!==body)text+=' '+searchForm(body);
    searchCache.set(song,text);
    return text;
}
function filtered(){
    const words=searchForm(query).split(' ').filter(Boolean);
    const byId=new Map(data.songs.map(s=>[s.id,s]));
    const all=tab==='sets'&&!picking?memberIds().map(i=>byId.get(i)).filter(Boolean):
        data.songs.slice().sort((a,b)=>a.title.localeCompare(b.title,'ru')||a.id-b.id);
    if(!words.length)return all;
    return all.filter(s=>{
        const text=searchable(s);
        return words.every(w=>text.includes(w));
    });
}
function listRows(box){
    clear(box);const songs=filtered(),ids=memberIds();
    if(!songs.length){box.append(el('p',query?t('Ничего не найдено'):picking?t('Каталог пока пуст'):tab==='sets'?t('В этом списке пока нет песен'):t('Добавьте первую песню или перенесите базу с компьютера.'),'empty'));return;}
    const ul=el('ol','','list');box.append(ul);
    songs.forEach((s,i)=>{
        const item=el('li'), main=button('',()=>picking?write(ids.includes(s.id)?'remove':'add',{id:s.id,list}):openSong(s.id),'song');
        main.append(el('span',String(i+1)+'.','num'));
        if(picking){main.setAttribute('aria-pressed',String(ids.includes(s.id)));if(ids.includes(s.id))main.append(el('span','✓','tick'));}
        main.append(el('span',s.title,'caption'));item.append(main);
        if(tab==='sets'&&!picking){
            const idx=ids.indexOf(s.id);
            for(const [label,step] of [['↑',-1],['↓',1]]){
                const other=ids[idx+step],move=button(label,()=>write('move',{id:s.id,list,other}),'mini');
                move.setAttribute('aria-label',step<0?t('Выше'):t('Ниже'));move.disabled=!other||!!query;item.append(move);
            }
        }
        ul.append(item);
    });
}
function library(){
    if(tab==='sets'){
        if(!currentList()&&data.lists.length)list=data.lists[0].id;
        const bar=row();if(data.lists.length){
            const sel=selectBox(data.lists.map(l=>[l.id,l.name]),list,v=>{list=+v;query='';picking=false;render();});
            sel.setAttribute('aria-label',t('Список на служение'));bar.append(sel);
        }
        bar.append(button(t('+ Список'),()=>editName(t('Название списка'),'',name=>write('newList',{name},id=>{list=id;query='';picking=true;}))));
        view.append(bar);
        if(!currentList()){view.append(el('p',t('Создайте список, чтобы выбрать песни на служение.'),'empty'));return;}
        view.append(row(button(picking?t('Готово'):t('Выбрать песни из каталога'),()=>{picking=!picking;query='';render();},'primary')));
    }else view.append(row(button(t('+ Добавить песню'),()=>beginEditor(null),'primary')));
    const search=el('input');search.type='search';search.placeholder=t('Поиск по названию, автору, тексту');search.setAttribute('aria-label',t('Поиск песен'));search.value=query;
    search.value=query;
    const box=el('div');view.append(search,box);search.oninput=()=>{query=search.value;listRows(box);};listRows(box);
}
let currentPrint;
function detail(){
    const s=song();if(!s){screen='library';return render();}
    view.append(el('h1',s.title));
    const meta=el('p','','muted');view.append(meta);
    const keys=choices(s.song_key).slice();if(!keys.includes(s.current_key))keys.push(s.current_key);
    const mode=PerformanceControls.controls(s,keys,k=>write('key',{id:s.id,key:k}));
    meta.textContent=[s.author,t('Оригинал ')+s.song_key,t('Выбрана ')+s.current_key,mode.fret?t('Играть ')+mode.shapes:''].filter(Boolean).join(' · ');
    const sheet=el('div','','sheet');
    const rowsFor=show=>Chords.sheet(s.body,s.song_key,mode.shapes,mode.numbers,show);
    const lines=rowsFor(mode.visible);
    currentPrint=()=>{
        const print=show=>{
            closeModal();
            const rows=rowsFor(show);
            if(!rows.some(([,text])=>text.trim()))return toast(t('Нет текста для печати'));
            printRows(rows);
        };
        modal(t('Печать'),row(button(t('С аккордами'),()=>print(true),mode.visible?'primary':''),
                            button(t('Без аккордов'),()=>print(false),mode.visible?'':'primary')),
                       button(t('Отмена'),closeModal));
    };
    sheet.style.fontSize=zoom+'px';
    const fontBy=delta=>{
        zoom=Math.max(11,Math.min(32,zoom+delta));
        localStorage.setItem('zoom',zoom);
        sheet.style.fontSize=zoom+'px';
        columns.refresh();
    };
    const stepper=el('div','','font-stepper');
    stepper.setAttribute('role','group');stepper.setAttribute('aria-label',t('Размер шрифта'));
    for(const [symbol,delta,label] of [['−',-1,t('Уменьшить шрифт')],['+',1,t('Увеличить шрифт')]]){
        const half=button(symbol,()=>fontBy(delta));half.setAttribute('aria-label',label);
        stepper.append(half);
    }
    const caption=el('span',t('аА'));caption.setAttribute('aria-hidden','true');stepper.append(caption);
    mode.panel.append(stepper);
    const columns=SongColumns.mount(sheet,lines);
    const actions=row(mode.toggle,columns.toggle,button(t('Редактировать'),()=>beginEditor(s)));
    actions.classList.add('sheet-actions');
    addSetNavigation(actions,s.id);
    view.append(sheet,actions);
    columns.refresh();
}
function persistDraft(){if(draft){try{localStorage.setItem('draft',JSON.stringify(draft));}catch(e){/* The saved catalog remains available if draft storage is full. */}}}
function beginEditor(s){
    let old;try{old=JSON.parse(localStorage.getItem('draft'));}catch(e){}
    const start=resume=>{draft=resume?old:{id:s?s.id:0,title:s?s.title:'',author:s?s.author:'',key:s?s.song_key:'G',body:s?s.body:''};
        draft.key=Chords.normalizeKey(draft.key);
        draft.body=Chords.normalizeBody(draft.body);
        screen='edit';render();window.scrollTo(0,0);};
    if(old&&old.id===(s?s.id:0))modal(t('Открыть черновик?'),row(button(t('Начать заново'),()=>{closeModal();localStorage.removeItem('draft');start(false);}),button(t('Открыть'),()=>{closeModal();start(true);},'primary')));
    else start(false);
}
function editor(){
    view.append(el('h1',draft.id?t('Редактировать песню'):t('Добавить песню')));
    const getLink=()=>{
        persistDraft();
        const guide=el('section','','copy-guide');
        guide.append(el('small',t('В веб-приложении автоматическая загрузка текста и аккордов с HolyChords не работает.')));
        const list=el('ol');
        list.append(el('li',t('Откройте HolyChords.pro в Safari и найдите песню. Убедитесь, что аккорды видны над текстом.')));
        const step=el('li',t('Над песней нажмите значок с двумя листами «Скопировать текст». На узком экране кнопка может быть в другом ряду.'));
        const shot=el('img');
        shot.src='copy-toolbar.png';shot.alt=t('Кнопка «Скопировать текст» с двумя листами справа');
        const toolbar=el('span','','copy-toolbar');
        toolbar.append(shot);step.append(toolbar);
        list.append(step,el('li',t('Вернитесь в HolyPad и нажмите «Из буфера». Разрешите вставку, если iPhone спросит.')),el('li',t('Если вставка не сработала, удерживайте палец в поле ввода и выберите «Вставить». Проверьте название, тональность и аккорды. Нажмите «Сохранить песню».')));
        guide.append(list);
        const visit=button(t('Открыть HolyChords'),()=>window.open('https://holychords.pro/','_blank','noopener,noreferrer'));
        const insert=button(t('Из буфера'),()=>{closeModal();pasteSong();},'primary');
        modal(t('Песня из HolyChords'),guide,row(visit,insert),button(t('Закрыть'),closeModal));
        dialog.scrollTop=0;
    };
    view.append(row(button(t('Из HolyChords.pro'),getLink),button(t('Из буфера'),pasteSong)));
    for(const [name,label] of [['title',t('Название')],['author',t('Исполнитель')],['key',t('Оригинальная тональность')],['body',t('Текст и аккорды')]]){
        const lab=el('label',label);lab.htmlFor='field-'+name;let input;
        if(name==='key'){
            const ks=[...choices('C'),...choices('Cm')];if(!ks.includes(draft.key))ks.push(draft.key);
            input=selectBox(ks.map(k=>[k,k]),draft.key,k=>{draft.key=k;persistDraft();});
        }else{
            input=el(name==='body'?'textarea':'input');input.value=draft[name];input.oninput=()=>{draft[name]=input.value;persistDraft();};
            if(name==='body'){
                input.spellcheck=false;input.wrap='off';
                input.addEventListener('input',event=>{
                    if(!['insertFromPaste','insertFromDrop','insertReplacementText'].includes(event.inputType))return;
                    const value=Chords.normalizeBody(input.value);
                    if(input.value!==value){
                        const cursor=input.selectionStart;
                        input.value=draft.body=value;input.setSelectionRange(cursor,cursor);persistDraft();
                    }
                });
            }
        }
        input.id=lab.htmlFor;view.append(lab,input);
    }
    const foot=el('div','','editorfoot');foot.append(button(t('Сохранить песню'),()=>write('song',{...draft,body:Chords.normalizeBody(draft.body)},id=>{
        localStorage.removeItem('draft');draft=null;selected=id;screen='detail';
    }),'primary'));view.append(foot);
}
function receivedSong(p){
    if(screen!=='edit'||!draft)return;
    let text=(p.text||'').replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ').replace(/^\n+|\n+$/g,'');
    const lines=text.split('\n');let title=p.title||'',author=p.author||'';
    if(/^https?:\/\/(?:www\.)?holychords\.pro\/\d+\/?(?:[?#].*)?$/i.test(lines[lines.length-1].trim())){
        lines.pop(); if(lines.length>2&&!lines[1].trim()&&(title||!Chords.infer(lines[0]))){
            const heading=lines.shift().trim();if(!title)title=heading;
            lines.shift();
        }
        text=lines.join('\n').replace(/^\n+|\n+$/g,'');
    }
    if(!text.trim()){toast(t('В буфере нет текста песни'));return;}
    text=Chords.normalizeBody(text);
    const k=Chords.infer(text);
    const put=()=>{draft.title=title||draft.title;draft.author=author||draft.author;draft.body=text;draft.key=k||draft.key;persistDraft();render();};
    if(!k)confirmAction(t('В копии только слова. Вставить их?'),put,t('Вставить'));
    else if(draft.body.trim()||draft.title.trim())confirmAction(t('Заменить данные в редакторе?'),put,t('Заменить'));
    else put();
}
function printRows(rows){
    let paper=by('print-sheet');
    if(!paper){
        paper=el('div');
        paper.id='print-sheet';
        document.body.append(paper);
    }
    clear(paper);
    for(const [kind,line] of rows)paper.append(el('div',line||'\u00a0',kind));
    try{window.print();}
    catch{paper.remove();toast(t('Откройте песню в Safari для печати.'));}
}
window.addEventListener('afterprint',()=>by('print-sheet')?.remove());
function applyTheme(night){
    document.documentElement.classList.toggle('night',night);
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=night?'#102830':'#008896';
}
applyTheme(localStorage.getItem('theme')==='night');

function themeSwitch(){
    const toggle=button('',()=>{
        const night=!document.documentElement.classList.contains('night');
        localStorage.setItem('theme',night?'night':'day');
        applyTheme(night);
        toggle.setAttribute('aria-pressed',String(night));
    },'entry theme-switch');
    toggle.setAttribute('aria-pressed',String(document.documentElement.classList.contains('night')));
    toggle.append(el('span',t('Тема')),el('span','☀︎ '+t('День'),'day-option'),el('span','☾ '+t('Ночь'),'night-option'));
    return toggle;
}

function menu(){
    const entries=[];
    if(screen==='detail')entries.push(entry(t('Печать'),currentPrint),entry(t('Удалить песню'),()=>confirmAction(t('Удалить песню из каталога?'),()=>write('removeSong',{id:selected},()=>{screen='library';}))));
    if(screen==='library'&&tab==='sets'&&currentList()){
        entries.push(entry(t('Переименовать список'),()=>editName(t('Название списка'),currentList().name,name=>write('rename',{list,name}))),
            entry(t('Удалить список'),()=>confirmAction(t('Удалить список на служение? Песни останутся в каталоге.'),()=>write('removeList',{list},()=>{list=0;picking=false;}))));
    }
    entries.push(entry(t('Сохранить резервную копию'),exportBackup),entry(t('Импорт базы песен (.db)'),chooseImport),entry(t('На экран «Домой»'),installHelp),entry(t('Закрыть'),()=>{}));
    const languageItem=entry('Language '+language.toUpperCase(),toggleLanguage);
    languageItem.classList.add('language');
    const support=entry(t('Поддержать проект'),()=>window.open('https://ivankononenko4777507-star.github.io/HolyPad-download/donate.html','_blank','noopener,noreferrer'));
    support.classList.add('support');
    const heart=el('span','♥','heart');
    heart.setAttribute('aria-hidden','true');
    support.append(heart);
    entries.splice(entries.length-1,0,languageItem,themeSwitch(),support);
    modal(t('Меню'),...entries);
}
function goBack(){
    if(!over.hidden){closeModal();return true;}
    if(screen==='edit'){persistDraft();screen=draft.id?'detail':'library';draft=null;render();return true;}
    if(screen==='detail'){screen='library';render();return true;}
    if(picking||query){picking=false;query='';render();return true;}
    if(tab==='sets'){setTab('songs');return true;}
    return false;
}
function render(){
    SongColumns.detach();
    clear(view);tabs.hidden=screen!=='library';by('back').hidden=screen==='library'&&!picking;
    by('all').className=tab==='songs'?'active':'';by('services').className=tab==='sets'?'active':'';
    if(screen==='library')library();else if(screen==='detail')detail();else editor();
}
if(updates)updates.onmessage=refreshCatalog;
document.addEventListener('visibilitychange',()=>{if(!document.hidden && screen!=='edit')refreshCatalog();});
by('back').onclick=goBack;by('all').onclick=()=>setTab('songs');by('services').onclick=()=>setTab('sets');by('more').onclick=menu;
over.onclick=e=>{if(e.target===over)closeModal();};
refreshCatalog();

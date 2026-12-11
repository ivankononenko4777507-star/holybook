'use strict';

async function pasteSong(){
    try {
        const text=await navigator.clipboard.readText();
        if(!text.trim()) throw Error();
        receivedSong({text});
    } catch {
        const field=el('textarea');
        field.placeholder='Вставьте текст с аккордами';
        field.setAttribute('aria-label',field.placeholder);
        modal('Вставить из буфера',field,row(button('Отмена',closeModal),button('Вставить',()=>{
            if(!field.value.trim())return field.focus();
            closeModal();receivedSong({text:field.value});
        },'primary')));
        field.focus();
    }
}

async function exportBackup(){
    try{
        const content=await Catalog.exportFile();
        const file=new File([content],'HolyPad.db',{type:'application/octet-stream'});
        const url=URL.createObjectURL(file);
        const download=el('a','Сохранить файл','download');
        download.download=file.name;download.href=url;
        // Safari requires a fresh tap after asynchronously reading IndexedDB.
        const buttons=[download];
        if(navigator.canShare?.({files:[file]})){
            buttons.unshift(button('Поделиться…',async()=>{
                try{await navigator.share({files:[file],title:'HolyPad.db'});}
                catch(e){if(e.name!=='AbortError')toast('Выберите «Сохранить файл»');}
            },'primary'));
        }
        buttons.push(button('Закрыть',closeModal));
        modal('Резервная копия',el('p','В файле HolyPad.db сохраняются песни, тональности, избранное и списки. На iPhone можно выбрать «Сохранить в Файлы» и папку iCloud Drive.'),row(...buttons));
        const cleanup=new MutationObserver(()=>{
            if(!download.isConnected){URL.revokeObjectURL(url);cleanup.disconnect();}
        });
        cleanup.observe(dialog,{childList:true});
    }catch(e){toast('Не удалось создать копию: '+e.message);}
}

function chooseBackup(){
    const picker=el('input');picker.type='file';picker.accept='.db,.sqlite,.sqlite3,application/octet-stream,application/vnd.sqlite3';
    picker.onchange=async()=>{
        const file=picker.files[0];if(!file)return;
        try{
            const copy=await Catalog.inspect(file);
            modal('Восстановить каталог?',el('p','Песен в копии: '+copy.songs.length+'. Списков на служение: '+copy.lists.length+'. Текущий каталог будет заменён.'),
                row(button('Отмена',closeModal),button('Восстановить',async()=>{
                    if(saving)return;
                    saving=true;
                    try{data=await Catalog.restore(copy);draft=null;localStorage.removeItem('draft');list=0;selected=0;favorite=false;closeModal();setTab('songs');updates?.postMessage('changed');toast('Каталог восстановлен');}
                    catch(e){toast('Не удалось восстановить копию: '+e.message);}
                    finally{saving=false;}
                },'primary')));
        }catch(e){toast('Не удалось прочитать копию: '+e.message);}
    };
    picker.click();
}
let offlineReady=false;
function installHelp(){
    modal('HolyPad на iPhone',el('p','В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить». Затем откройте HolyPad с иконки.'),
        el('p',offlineReady?'Приложение готово к работе без интернета.':'Для первой загрузки и подготовки офлайн-режима нужен интернет.'),
        el('p','Для переноса песен между браузером и установленной версией используйте резервную копию.'),button('Готово',closeModal));
}
if('serviceWorker' in navigator){
    const workers=navigator.serviceWorker;
    const banner=by('app-update');
    let waiting=null, declined=null, applying=false;
    function offer(worker){
        if(!worker||!workers.controller||worker===declined)return;
        waiting=worker;
        worker.postMessage({type:'get-version'});
    }
    workers.addEventListener('message',event=>{
        const version=event.data?.version;
        if(event.data?.type!=='release-version'||event.source!==waiting||waiting===declined||!/^\d+\.\d+\.\d+$/.test(version))return;
        const current=document.querySelector('footer.version').textContent.split(' ').pop().split('.').map(Number);
        const next=version.split('.').map(Number);
        const change=next.map((value,i)=>value-current[i]).find(value=>value!==0);
        if(!(change>0))return;
        banner.querySelector('span').textContent='Доступно обновление HolyPad '+version;
        banner.hidden=false;
    });
    by('update-later').onclick=()=>{declined=waiting;banner.hidden=true;};
    by('update-apply').onclick=()=>{
        if(saving){toast('Дождитесь сохранения песни');return;}
        persistDraft();
        if(!waiting||waiting.state==='redundant'||waiting.state==='activated'){location.reload();return;}
        applying=true;
        by('update-apply').disabled=true;
        waiting.postMessage({type:'apply-update'});
    };
    workers.addEventListener('controllerchange',()=>{
        if(applying){applying=false;location.reload();}
        else if(workers.controller)offer(workers.controller);
    });
    workers.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
        offer(reg.waiting||workers.controller);
        function watch(worker){
            if(!worker)return;
            const installed=()=>{if(worker.state==='installed')offer(worker);};
            worker.addEventListener('statechange',installed);installed();
        }
        watch(reg.installing);
        reg.addEventListener('updatefound',()=>watch(reg.installing));
        const check=()=>{if(navigator.onLine)reg.update().catch(()=>{});};
        window.addEventListener('online',check);
        document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
        window.setInterval(()=>{if(!document.hidden)check();},30*60*1000);
        check();
        return workers.ready;
    }).then(()=>{offlineReady=true;}).catch(()=>toast('Не удалось подготовить офлайн-режим. Откройте HolyPad ещё раз с интернетом.'));
}

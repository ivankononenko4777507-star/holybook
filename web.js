'use strict';

async function pasteSong(){
    try {
        const text=await navigator.clipboard.readText();
        if(!text.trim()) throw Error();
        receivedSong({text});
    } catch {
        const field=el('textarea');
        field.placeholder=t('Вставьте текст с аккордами');
        field.setAttribute('aria-label',field.placeholder);
        modal(t('Вставить из буфера'),field,row(button(t('Отмена'),closeModal),button(t('Вставить'),()=>{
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
        const download=el('a',t('Сохранить файл'),'download');
        download.download=file.name;download.href=url;
        // Safari requires a fresh tap after asynchronously reading IndexedDB.
        const buttons=[download];
        if(navigator.canShare?.({files:[file]})){
            buttons.unshift(button(t('Поделиться…'),async()=>{
                try{await navigator.share({files:[file],title:'HolyPad.db'});}
                catch(e){if(e.name!=='AbortError')toast(t('Выберите «Сохранить файл»'));}
            },'primary'));
        }
        buttons.push(button(t('Закрыть'),closeModal));
        modal(t('Резервная копия'),el('p',t('В файле HolyPad.db сохраняются песни, тональности и списки. На iPhone можно выбрать «Сохранить в Файлы» и папку iCloud Drive.')),row(...buttons));
        const cleanup=new MutationObserver(()=>{
            if(!download.isConnected){URL.revokeObjectURL(url);cleanup.disconnect();}
        });
        cleanup.observe(dialog,{childList:true});
    }catch(e){toast(t('Не удалось создать копию: ')+e.message);}
}

function chooseImport(){
    const picker=el('input');picker.type='file';picker.accept='.db,.sqlite,.sqlite3,application/octet-stream,application/vnd.sqlite3';
    picker.onchange=async()=>{
        const file=picker.files[0];if(!file)return;
        try{
            const copy=await Catalog.inspect(file);
            modal(t('Добавить песни из файла?'),
                el('p',t('Песен в файле: ')+copy.songs.length+t('. Списков на служение: ')+copy.lists.length+'.'),
                el('p',t('Ваши песни и списки сохранятся. Песни с тем же названием и текстом повторно не добавятся.')),
                row(button(t('Отмена'),closeModal),button(t('Добавить'),async()=>{
                    if(saving)return;
                    saving=true;
                    let result;
                    try{result=await Catalog.merge(copy);}
                    catch{toast(t('Не удалось добавить песни. Каталог не изменён.'));return;}
                    finally{saving=false;}
                    data=result.data;
                    const {songs,lists,members}=result.added;
                    closeModal();
                    if(screen!=='edit')setTab('songs');
                    if(songs||lists||members){
                        updates?.postMessage('changed');
                        modal(t('Импорт завершён'),el('p',t('Новых песен: ')+songs+t('. Новых списков: ')+lists+t('. Добавлено в списки: ')+members+'.'),
                            button(t('Готово'),closeModal,'primary'));
                    }else toast(t('В файле нет новых песен или списков'));
                },'primary')));
        }catch(e){toast(t('Не удалось прочитать копию: ')+e.message);}
    };
    picker.click();
}
let offlineReady=false;
function installHelp(){
    modal(t('HolyPad на iPhone'),el('p',t('В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить». Затем откройте HolyPad с иконки.')),
        el('p',offlineReady?t('Приложение готово к работе без интернета.'):t('Для первой загрузки и подготовки офлайн-режима нужен интернет.')),
        el('p',t('Для переноса песен между браузером и установленной версией используйте резервную копию.')),button(t('Готово'),closeModal));
}
if('serviceWorker' in navigator){
    const workers=navigator.serviceWorker;
    const banner=by('app-update');
    const installedVersion=document.querySelector('footer.version').textContent.split(' ').pop();
    let waiting=null, declined=null, applying=false;
    function offer(worker){
        if(!worker||!workers.controller||worker===declined)return;
        waiting=worker;
        worker.postMessage({type:'get-version'});
    }
    workers.addEventListener('message',event=>{
        const version=event.data?.version;
        if(event.data?.type==='updated'&&version===installedVersion&&event.source===workers.controller){
            toast(t('HolyPad обновлён до версии ')+version);
            return;
        }
        if(event.data?.type!=='release-version'||event.source!==waiting||waiting===declined||typeof version!=='string'||!/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(version))return;
        const current=installedVersion.split('.').map(Number);
        const next=version.split('.').map(Number);
        const change=[0,1,2,3].map(i=>(next[i]??0)-(current[i]??0)).find(Boolean);
        if(!(change>0))return;
        banner.dataset.version=version;
        applyLanguage();
        banner.hidden=false;
    });
    by('update-later').onclick=()=>{declined=waiting;banner.hidden=true;};
    by('update-apply').onclick=()=>{
        if(saving){toast(t('Дождитесь сохранения песни'));return;}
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
    }).then(()=>{
        offlineReady=true;
        workers.controller?.postMessage({type:'opened',version:installedVersion});
    }).catch(()=>toast(t('Не удалось подготовить офлайн-режим. Откройте HolyPad ещё раз с интернетом.')));
}

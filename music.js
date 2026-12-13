'use strict';

const PerformanceControls = (() => {
    let fret=0, numbers=false, visible=true, bpm=90;
    function labelled(text,control){
        control.setAttribute('aria-label',text);
        const label=el('label','','music-field');
        label.append(el('span',text),control);return label;
    }
    function controls(s, availableKeys, pick){
        const notationValue='notation';
        const keys=availableKeys.map(k=>[k,k===s.current_key&&numbers?k+' · 1–7':k]);
        keys.push([notationValue,numbers?t('Буквы A–H'):t('Ступени 1–7')]);
        const select=selectBox(keys,s.current_key,value=>{
            if(value===notationValue){numbers=!numbers;render();}
            else pick(value);
        });
        const frets=Array.from({length:13},(_,i)=>[String(i),(i===0?t('Без капо'):language==='en'?'Fret '+i:i+' лад')+' · '+Chords.capoKey(s.current_key,i)]);
        const capo=selectBox(frets,String(fret),value=>{fret=Number(value);render();});
        const toggle=button(visible?t('выкл акк'):t('вкл акк'),()=>{visible=!visible;render();});
        toggle.setAttribute('aria-pressed',String(visible));
        toggle.title=visible?t('Скрыть аккорды'):t('Показать аккорды');
        const tempo=el('input');tempo.type='number';tempo.min='30';tempo.max='240';tempo.value=bpm;tempo.inputMode='numeric';
        tempo.onchange=()=>{
            bpm=Math.min(240,Math.max(30,Math.round(Number(tempo.value)||90)));tempo.value=bpm;
        };
        const panel=el('div','','song-tools');
        panel.append(labelled(t('Тональность'),select),labelled(t('Каподастер'),capo),labelled(t('Темп'),tempo));
        view.append(panel);
        const shapes=Chords.capoKey(s.current_key,fret);
        return {shapes,fret,numbers,visible,panel,toggle};
    }
    return {controls};
})();

// Split at complete blocks. Never separate a chord fragment from its lyric.
const SongColumns=(()=>{
    let split=localStorage.getItem('songColumns')==='2';
    let detach=()=>{};
    function blocks(rows,width){
        const groups=[];
        let heading=[];
        for(let i=0;i<rows.length;i++){
            const [kind,line]=rows[i];
            if(kind==='section'&&i+1<rows.length){heading.push([kind,line]);continue;}
            const pair=kind==='chord'&&rows[i+1]?.[0]==='lyric'?rows[++i][1]:null;
            const size=Math.max(line.length,pair?.length||0);
            let start=0;
            do{
                let end=Math.min(start+width,size);
                if(end<size){
                    const lyric=pair===null?line:pair;
                    const insideChord=p=>kind==='chord'&&p<line.length&&/\S/.test(line[p-1])&&/\S/.test(line[p]);
                    let space=end;
                    while(space>start&&(insideChord(space)||(space<lyric.length&&/\S/.test(lyric[space-1])&&/\S/.test(lyric[space]))))space--;
                    if(space>start&&(space>start+Math.floor(width/2)||lyric.slice(start,space).trim()))end=space;
                    else if(insideChord(end)){
                        const prior=line.lastIndexOf(' ',end-1)+1;
                        if(prior>start)end=prior;
                    }
                    // Do not divide a UTF-16 surrogate pair.
                    if(/[\uD800-\uDBFF]/.test(lyric[end-1]))end--;
                }
                const group=heading;heading=[];
                const text=line.slice(start,end);
                if(pair===null||text.trim())group.push([kind,text]);
                if(pair!==null)group.push(['lyric',pair.slice(start,end)]);
                groups.push(group);
                start=end;
            }while(start<size);
        }
        return groups;
    }
    function mount(sheet,rows){
        const append=(node,lines)=>{for(const [kind,text] of lines)node.append(el('div',text||'\u00a0',kind));};
        const toggle=button('#',()=>{
            split=!split;
            try{localStorage.setItem('songColumns',split?'2':'1');}catch{}
            refresh();
            sheet.scrollIntoView({block:'start'});
        },'split-toggle');
        let lastWidth=0;
        function refresh(){
            const label=split?t('Одна колонка'):t('Две колонки');
            toggle.title=label;toggle.setAttribute('aria-label',label);
            toggle.setAttribute('aria-pressed',String(split));
            sheet.classList.toggle('split-sheet',split);
            sheet.replaceChildren();
            lastWidth=sheet.clientWidth;
            if(!split){append(sheet,rows);return;}
            const left=el('section','','song-column'),right=el('section','','song-column');
            sheet.append(left,right);
            const measure=el('span','0000000000','char-width');left.append(measure);
            const cell=measure.getBoundingClientRect().width/10;measure.remove();
            const count=Math.max(4,Math.floor((left.clientWidth-1)/(cell||10)));
            const parts=blocks(rows,count);
            const heights=parts.map(group=>group.reduce((n,[,line])=>n+Math.max(1,Math.ceil(line.length/count)),0));
            const total=heights.reduce((n,h)=>n+h,0);
            let used=0,at=0;
            while(at<parts.length&&(at===0||Math.abs(total-2*(used+heights[at]))<=Math.abs(total-2*used))){
                used+=heights[at++];
            }
            parts.forEach((group,i)=>append(i<at?left:right,group));
        }
        let frame;
        const check=()=>{
            if(!split||sheet.clientWidth===lastWidth)return;
            cancelAnimationFrame(frame);
            frame=requestAnimationFrame(()=>{if(sheet.isConnected&&split&&sheet.clientWidth!==lastWidth)refresh();});
        };
        if(typeof ResizeObserver==='function'){
            const observer=new ResizeObserver(check);
            observer.observe(sheet);
            detach=()=>{observer.disconnect();cancelAnimationFrame(frame);};
        }else{
            window.addEventListener('resize',check);
            detach=()=>{window.removeEventListener('resize',check);cancelAnimationFrame(frame);};
        }
        return {refresh,toggle};
    }
    return {mount,detach:()=>detach()};
})();

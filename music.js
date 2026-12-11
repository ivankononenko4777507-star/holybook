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
        keys.push([notationValue,numbers?'Буквы A–G':'Ступени 1–7']);
        const select=selectBox(keys,s.current_key,value=>{
            if(value===notationValue){numbers=!numbers;render();}
            else pick(value);
        });
        const frets=Array.from({length:13},(_,i)=>[String(i),(i===0?'Без капо':i+' лад')+' · '+Chords.capoKey(s.current_key,i)]);
        const capo=selectBox(frets,String(fret),value=>{fret=Number(value);render();});
        const toggle=button(visible?'выкл акк':'вкл акк',()=>{visible=!visible;render();});
        toggle.setAttribute('aria-pressed',String(visible));
        const star=button(s.favorite?'★':'☆',()=>write('favorite',{id:s.id}),'mini');
        toggle.title=visible?'Скрыть аккорды':'Показать аккорды';
        const tempo=el('input');tempo.type='number';tempo.min='30';tempo.max='240';tempo.value=bpm;tempo.inputMode='numeric';
        tempo.onchange=()=>{
            bpm=Math.min(240,Math.max(30,Math.round(Number(tempo.value)||90)));tempo.value=bpm;
        };
        const panel=el('div','','song-tools');
        panel.append(labelled('Тональность',select),labelled('Каподастер',capo),labelled('Темп',tempo),toggle,star);
        view.append(panel);
        const shapes=Chords.capoKey(s.current_key,fret);
        return {shapes,fret,numbers,visible};
    }
    return {controls};
})();

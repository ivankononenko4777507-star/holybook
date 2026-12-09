'use strict';

const PerformanceControls = (() => {
    const meters = {'2/4':[2,1], '3/4':[3,1], '4/4':[4,1], '6/8':[6,3]};
    let fret=0, numbers=false, visible=true, meter='4/4', bpm=90;
    let audio=null, gain=null, timer=null, generation=0, currentSong=null;

    function stop(){
        generation++;
        clearInterval(timer);
        timer=null;
        if(gain){gain.disconnect();gain=null;}
        if(audio?.state==='running')audio.suspend().catch(()=>{});
        const button=document.getElementById('metronome');
        if(button){button.textContent='Пуск';button.setAttribute('aria-pressed','false');}
    }
    async function start(){
        stop();
        const token=generation;
        try {
            const Context=window.AudioContext||window.webkitAudioContext;
            audio=audio||new Context();
            await audio.resume();
            if(token!==generation)return;
            gain=audio.createGain();
            gain.gain.value=0.24;gain.connect(audio.destination);
            const [beats,subdivision]=meters[meter];
            const interval=60/(bpm*subdivision);
            let next=audio.currentTime+0.025,beat=0;
            const schedule=()=>{
                // Use the audio clock so animation and rendering do not affect the pulse.
                if(next<audio.currentTime)next=audio.currentTime+0.01;
                while(next<audio.currentTime+0.12){
                    const tone=audio.createOscillator(),envelope=audio.createGain();
                    tone.frequency.value=beat===0?1400:subdivision===3&&beat===3?1050:780;
                    envelope.gain.setValueAtTime(0.001,next);
                    envelope.gain.exponentialRampToValueAtTime(1,next+0.002);
                    envelope.gain.exponentialRampToValueAtTime(0.001,next+0.045);
                    tone.connect(envelope);envelope.connect(gain);
                    tone.onended=()=>{tone.disconnect();envelope.disconnect();};
                    tone.start(next);tone.stop(next+0.05);
                    next+=interval;beat=(beat+1)%beats;
                }
            };
            schedule();timer=setInterval(schedule,35);
            const control=document.getElementById('metronome');
            if(control){control.textContent='Стоп';control.setAttribute('aria-pressed','true');}
        } catch {stop();toast('Звук метронома недоступен. Проверьте звук устройства.');}
    }
    function switchSong(id){
        if(currentSong!==id){stop();currentSong=id;}
    }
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
        const toggle=button(visible?'Скрыть аккорды':'Показать аккорды',()=>{visible=!visible;render();});
        toggle.setAttribute('aria-pressed',String(visible));
        const star=button(s.favorite?'★':'☆',()=>write('favorite',{id:s.id}),'mini');
        view.append(row(labelled('Тональность',select),labelled('Каподастер',capo)));
        view.append(row(toggle,star));
        const meterSelect=selectBox(Object.keys(meters).map(m=>[m,m]),meter,m=>{
            meter=m;if(timer!==null)start();
        });
        const tempo=el('input');tempo.type='number';tempo.min='30';tempo.max='240';tempo.value=bpm;tempo.inputMode='numeric';
        tempo.onchange=()=>{
            bpm=Math.min(240,Math.max(30,Math.round(Number(tempo.value)||90)));tempo.value=bpm;
            if(timer!==null)start();
        };
        const play=button(timer===null?'Пуск':'Стоп',()=>timer===null?start():stop());
        play.id='metronome';play.setAttribute('aria-pressed',String(timer!==null));
        view.append(row(labelled('Метроном',meterSelect),labelled('Темп, BPM',tempo),play));
        const shapes=Chords.capoKey(s.current_key,fret);
        return {shapes,fret,numbers,visible};
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    window.addEventListener('pagehide',stop);
    return {controls,switchSong,stop};
})();


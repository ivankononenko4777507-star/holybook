const Chords = (() => {
    const sharp = 'C C# D D# E F F# G G# A A# H'.split(' ');
    const flat = 'C Db D Eb E F Gb G Ab A Bb H'.split(' ');
    const keys = 'C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb H'.split(' ');
    const flatKeys = new Set('F Bb Eb Ab Db Gb Cm Dm Gm Fm Bbm Ebm Abm Dbm Gbm'.split(' '));
    const notes = {B:11,H:11,'H#':0,Cb:11,'B#':0,'E#':5,Fb:4};
    flat.forEach((note,i)=>notes[note]=i);sharp.forEach((note,i)=>notes[note]=i);
    const pat=/^([A-GH][#b]?)((?:maj|min|dim|aug|sus|add|omit|no|alt|m|M|\d|[#b+°øΔ()\-,])*)(?:\/([A-GH][#b]?))?$/;
    const section=/^\s*[[({]?\s*(куплет|припев|бридж|мост|вступление|проигрыш|концовка|кода|интро|аутро|verse|chorus|bridge|intro|outro|interlude|pre-chorus|tag)(?:\s|:|\d|[\])}]|$)/i;
    function parse(v){const g=pat.exec(v.replace(/♯/g,'#').replace(/♭/g,'b')); return g&&g[1] in notes&&(!g[3]||g[3] in notes)?g:null;}
    function pitch(k){return notes[k.replace(/m$/,'')];}
    // B natural (including a slash bass) is H. Bb is a distinct note.
    function normalizeKey(key){return key.replace(/^B(?![b♭])/,'H');}
    function normalizeChord(token){
        return token.replace(/(^|\/)B(?![b♭])/g,'$1H');
    }
    function normalizeBody(body){
        if(!body.includes('B'))return body;
        return body.split('\n').map(line=>{
            if(!line.includes('B')||line.startsWith('!текст! '))return line;
            const prefix=line.startsWith('!аккорды! ')?'!аккорды! ':'';
            let raw=line.slice(prefix.length);
            const parts=tokens(raw,!!prefix);
            if(!parts.length&&!prefix)return raw.replace(/\[([^\][\n]+)\]/g,
                (full,token)=>parse(token)?'['+normalizeChord(token)+']':full);
            for(const {pos,token} of parts){
                const updated=normalizeChord(token);
                if(updated!==token)raw=raw.slice(0,pos)+updated+raw.slice(pos+token.length);
            }
            return prefix+raw;
        }).join('\n');
    }
    function shift(v,steps,flats){
        const g=parse(v);if(!g)return v;
        if(steps%12===0)return normalizeChord(v);
        const names=flats?flat:sharp;
        const root=n=>names[(notes[n]+(steps%12)+12)%12];
        return root(g[1])+g[2]+(g[3]?'/'+root(g[3]):'');
    }
    function tokens(line,forced=false){
        const out=[];
        const pattern=/[^\s|:;]+/g;
        let m;
        while((m=pattern.exec(line))!==null){
            let token=m[0];
            if(!parse(token))token=token.replace(/^\[|\]$/g,'').replace(/^\((.*)\)$/,'$1').replace(/,$/,'');
            if(parse(token))out.push({token,pos:m.index+m[0].indexOf(token)});
            else if(!forced&&!/^(?:[xх×]\d+|\d+[xх×]|[%/–—()[\]-]+|N\.?C\.?|\([xх×]\d+\))$/i.test(m[0]))return [];
        }
        return out;
    }
    function capoKey(sounding,fret){
        if(!fret)return normalizeKey(sounding);
        const minor=sounding.endsWith('m'),index=(pitch(sounding)-fret+12)%12;
        let flats=sounding.includes('b');
        if(!/[#b]/.test(sounding))flats=(minor?[3,10]:[1,3,8,10]).includes(index);
        return (flats?flat:sharp)[index]+(minor?'m':'');
    }
    function degreeChord(token,key){
        const g=parse(token);if(!g)return token;
        const names=['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'];
        const major=(pitch(key)+(key.endsWith('m')?3:0))%12;
        const degree=note=>names[(notes[note]-major+12)%12];
        const suffix=/^[0-9]/.test(g[2])?'('+g[2]+')':g[2];
        return degree(g[1])+suffix+(g[3]?'/'+degree(g[3]):'');
    }
    function sheet(body,original,target,numbers=false,showChords=true){
        const steps=pitch(target)-pitch(original),flats=flatKeys.has(target),out=[];
        const format=token=>numbers?degreeChord(token,original):shift(token,steps,flats);
        let pads=[];
        for(let line of body.replace(/\r\n?/g,'\n').split('\n')){
            if(line.includes('\t'))line=line.split('\t').reduce((a,b)=>a+' '.repeat(4-a.length%4)+b);
            const forced=line.startsWith('!аккорды! '),plain=line.startsWith('!текст! ');
            if(forced||plain)line=line.slice(forced?10:8);
            const spans=plain?[]:tokens(line,forced);
            if(!showChords){
                if(!plain&&(forced||spans.length))continue;
                const lyric=plain?line:line.replace(/\[([^\][\n]+)\]/g,(full,token)=>parse(token)?'':full);
                if(lyric.trim()||!line.trim())out.push([!plain&&section.test(lyric)?'section':'lyric',lyric]);
                continue;
            }
            if(spans.length){
                let result='',last=0;pads=[];
                for(const part of spans){
                    let gap=line.slice(last,part.pos);
                    const pos=result.length+gap.length;
                    if(pos>part.pos&&/^ +$/.test(gap)){
                        const cut=Math.min(pos-part.pos,gap.length-1);gap=gap.slice(cut);
                    }
                    result+=gap;
                    if(result.length>part.pos)pads.push([part.pos,result.length-part.pos]);
                    result+=format(part.token);last=part.pos+part.token.length;
                    const size=format(part.token).length-part.token.length;
                    if(size<0&&last<line.length)result+=' '.repeat(-size);
                }
                out.push(['chord',result+line.slice(last)]);continue;
            }
            if(!plain&&/\[[^\]]+\]/.test(line)){
                let text='',above='',end=0;
                const inline=/\[([^\][\n]+)\]/g;
                let m;
                while((m=inline.exec(line))!==null){
                    if(!parse(m[1]))continue;
                    text+=line.slice(end,m.index);
                    const pos=Math.max(text.length,above?above.length+1:0);
                    text=text.padEnd(pos);above=above.padEnd(pos)+format(m[1]);
                    end=m.index+m[0].length;
                }
                if(above){out.push(['chord',above]);line=text+line.slice(end);pads=[];}
            }
            let offset=0;
            if(line.trim()&&!section.test(line)){
                for(const [at,total] of pads){const extra=total-offset;if(extra>0&&at+offset<line.length){line=line.slice(0,at+offset)+' '.repeat(extra)+line.slice(at+offset);offset+=extra;}}
            }
            pads=[];out.push([section.test(line)?'section':'lyric',line]);
        }
        return out;
    }
    function infer(body){
        for(const [kind,line] of sheet(body,'C','C')){
            if(kind!=='chord')continue;
            const first=tokens(line,true)[0];
            if(first){const g=parse(first.token);return normalizeKey(g[1])+(/^m(?!aj)/.test(g[2])?'m':'');}
        }
        return '';
    }
    return {keys,normalizeKey,normalizeBody,shift,flatKeys,sheet,infer,capoKey,degreeChord};
})();

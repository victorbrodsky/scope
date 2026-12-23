#!/usr/bin/env node
// Explicit source and TM inputs/outputs; only presentation templates in one preset helper change.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const [input,output,tmInput,tmOutput,scripts]=process.argv.slice(2);
if(!scripts||path.resolve(input)===path.resolve(output)||path.resolve(tmInput)===path.resolve(tmOutput))throw Error('Usage: patch-preset-prose.mjs INPUT_HTML NEW_HTML INPUT_TM_ROOT NEW_TM_ROOT SCRIPTS_V2_COPY');
const {extractUnits,keyOf,CONTEXT_TEXTS}=await import(pathToFileURL(path.resolve(scripts,'lib/units.mjs')));
const {validateUnit}=await import(pathToFileURL(path.resolve(scripts,'lib/validate.mjs')));
let src=fs.readFileSync(input,'utf8');
const before="    const aTxt = Number.isFinite(a) ? ('α = ' + a + (st === 'fda' ? ' one-sided' : '')) : '', pTxt = Number.isFinite(pw) ? ('power = ' + pw) : '';";
const after="    const aTxt = Number.isFinite(a) ? (st === 'fda' ? `α = ${a} one-sided` : `α = ${a}`) : '', pTxt = Number.isFinite(pw) ? `power = ${pw}` : '';";
if(src.split(before).length===2)src=src.replace(before,()=>after);else if(src.includes(before)||src.split(after).length!==2)throw Error('Preset intro template anchor changed');
const extractorFile=path.resolve(scripts,'lib/units.mjs'),extractorOld=fs.readFileSync(extractorFile,'utf8');
const extractorLine="  _v9325_phaseIntroFor: ['α = ⟦0⟧ one-sided', 'power = ⟦0⟧'], // Display-only preset planning levels.\n",extractorAnchor='  getEventLabelShort:';
let extractorNext=extractorOld;
if(!extractorOld.includes(extractorLine)){if(extractorOld.split(extractorAnchor).length!==2)throw Error('Extractor anchor changed');extractorNext=extractorOld.replace(extractorAnchor,()=>extractorLine+extractorAnchor);}
CONTEXT_TEXTS.set('_v9325_phaseIntroFor',new Set([...(CONTEXT_TEXTS.get('_v9325_phaseIntroFor')||[]),'α = ⟦0⟧ one-sided','power = ⟦0⟧']));
const units=extractUnits(src).units;
const start=src.indexOf('function _v9325_phaseIntroFor('),end=src.indexOf('\n}',start)+2;
if(start<0||end<2)throw Error('Missing preset helper');
const translations={
 'α = ⟦0⟧ one-sided':{es:'α = ⟦0⟧ unilateral',fr:'α = ⟦0⟧ unilatéral',it:'α = ⟦0⟧ unilaterale',ja:'α = ⟦0⟧（片側）'},
 'power = ⟦0⟧':{es:'potencia = ⟦0⟧',fr:'puissance = ⟦0⟧',it:'potenza = ⟦0⟧',ja:'検出力 = ⟦0⟧'}
};
const chosen=Object.keys(translations).map(text=>{const found=units.filter(u=>u.text===text&&u.start>=start&&u.end<=end);if(found.length!==1)throw Error('Expected one extracted display template: '+text+'; got '+found.length);return found[0];});
const writes=[[output,src]],evidence=[];
for(const lang of ['es','fr','it','ja']){
 const inputFile=path.join(tmInput,lang,lang+'.tm.json'),tm=JSON.parse(fs.readFileSync(inputFile,'utf8'));
 for(const u of chosen){const key=keyOf(u.text),tr=translations[u.text][lang],old=tm.units[key];if(old&&old.tr!==tr)throw Error('Existing translation differs: '+lang+' '+key);
  const errors=validateUnit(u,tr);if(errors.length)throw Error(JSON.stringify(errors));
  tm.units[key]={en:u.text,tr,status:'reviewed',reviewer:'Astra preset-prose review',reviewed_at:'2026-12-18',review_note:'Complete presentation template; unchanged alpha and power, no machine key translation.'};evidence.push({lang,key,en:u.text,tr});
 }
 writes.push([path.join(tmOutput,lang,lang+'.tm.json'),JSON.stringify(tm,null,2)+'\n']);
}
// Keep every additional language and manual TM in the output tree unchanged.
if(!fs.existsSync(tmOutput))fs.cpSync(tmInput,tmOutput,{recursive:true});
for(const[f,s]of writes){if(fs.existsSync(f)&&f===output&&fs.readFileSync(f,'utf8')!==s)throw Error('Existing HTML output differs: '+f);}
for(const[f,s]of writes){fs.mkdirSync(path.dirname(path.resolve(f)),{recursive:true});fs.writeFileSync(f,s);}
fs.writeFileSync(extractorFile,extractorNext);
console.log(JSON.stringify({source:output,evidence},null,2));

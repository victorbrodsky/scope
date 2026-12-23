#!/usr/bin/env node
// Audit-copy patch. CLI: input.html output.html input-TM-root output-TM-root [extractor-copy.mjs]
import fs from 'node:fs';import path from 'node:path';
import {extractUnits,keyOf,ctxKeyOf,CONTEXT_TEXTS} from '../scripts-v2/lib/units.mjs';
import {validateUnit} from '../scripts-v2/lib/validate.mjs';
const [input,output,tmRoot,tmOut,extractorFile=path.resolve(new URL('../scripts-v2/lib/units.mjs',import.meta.url).pathname)]=process.argv.slice(2);
if(!tmOut)throw Error('Expected input/output source and input/output TM roots');
let s=fs.readFileSync(input,'utf8');const baseline=s;
function once(old,next){const n=s.split(old).length-1;if(n!==1)throw Error('Expected one source anchor, found '+n+': '+old.slice(0,100));s=s.replace(old,()=>next);}
const marker='// i18n: complete methods messages and display-only row vocabulary.';
if(!s.includes(marker)){
once('function _v9231_modePreamble(mode,phase,timing,V,cites){',`${marker}
function _i18n_methodsRowNoun(outcome) {
  switch(outcome){ case 'single':return 'class'; case 'multi':return 'label'; case 'ordinal':return 'category'; case 'cont-segmented':return 'bin'; case 'prognostic-time-to-event':return 'stratum'; default:return ''; }
}
function _i18n_methodsCountNoun(outcome) { return outcome==='prognostic-time-to-event' ? 'patients' : 'cases'; }
function _i18n_methodsCount(n,shown,outcome,unit) {
  if(outcome==='prognostic-time-to-event')return _i18n_pl(n,n===1,[shown],'{0} patient','{0} patients');
  switch(unit){
    case 'object':return _i18n_pl(n,n===1,[shown],'{0} object','{0} objects');
    case 'cell':return _i18n_pl(n,n===1,[shown],'{0} cell','{0} cells');
    case 'patch-nonover':case 'patch-over':return _i18n_pl(n,n===1,[shown],'{0} image patch','{0} image patches');
    case 'wsi':return _i18n_pl(n,n===1,[shown],'{0} whole slide image','{0} whole slide images');
    case 'slide':return _i18n_pl(n,n===1,[shown],'{0} slide','{0} slides');
    case 'tissueblock':return _i18n_pl(n,n===1,[shown],'{0} tissue block','{0} tissue blocks');
    default:return _i18n_pl(n,n===1,[shown],'{0} case','{0} cases');
  }
}
function _i18n_methodsSamplingName(code) { return code==='natural' ? 'natural' : (code==='enriched' ? 'enriched' : 'the specified'); }
function _i18n_methodsList(parts,oxford) {
  if(parts.length<2)return parts[0]||'';
  // The build's locale is data, not user-visible text. CLDR supplies conjunctions and punctuation.
  // English retains each original site's Oxford-comma convention; an unsupported locale uses its catalog pair.
  const lang=typeof _I18N_PLURALS!=='undefined'&&_I18N_PLURALS&&_I18N_PLURALS.lang;
  if(lang&&!/^en(?:-|$)/i.test(lang)&&typeof Intl!=='undefined'&&typeof Intl.ListFormat==='function')try{
    if(Intl.ListFormat.supportedLocalesOf([lang]).length)return new Intl.ListFormat(lang,{style:'long',type:'conjunction'}).format(parts.map(String));
  }catch(_e){}
  const head=parts.slice(0,-1).join(', '),last=parts[parts.length-1];
  return oxford&&parts.length>2 ? \`\${head}, and \${last}\` : \`\${head} and \${last}\`;
}
function _i18n_methodsReasonClause(reason) { return \`, because \${reason}\`; }
function _v9231_modePreamble(mode,phase,timing,V,cites){`);
const vmap="  const verbMap={validation:'validate','verification-samd':'verify','verification-ivd':'verify'};\n  const verb=verbMap[phase]||'evaluate';";
once(vmap,"  const verificationPhase=(phase==='verification-samd'||phase==='verification-ivd');");
const begin=s.indexOf('function _v9231_modePreamble('),end=s.indexOf('\nfunction _v9231_outcomeNoun',begin);let pre=s.slice(begin,end);const verbs=pre.match(/verb==='verify'/g)||[];if(verbs.length!==7)throw Error('Expected seven verification decisions, got '+verbs.length);pre=pre.replaceAll("verb==='verify'",'verificationPhase');s=s.slice(0,begin)+pre+s.slice(end);
once("  return 'To '+verb+' '+V.indexTest+', an autonomous '+outcomeNoun+', against '+V.referenceStandard+', we sized the study as follows. '+_v9231_strataSamplingClause();",`  if(phase==='validation') return \`To validate \${V.indexTest}, an autonomous \${outcomeNoun}, against \${V.referenceStandard}, we sized the study as follows. \`+_v9231_strataSamplingClause();
  if(verificationPhase) return \`To verify \${V.indexTest}, an autonomous \${outcomeNoun}, against \${V.referenceStandard}, we sized the study as follows. \`+_v9231_strataSamplingClause();
  return \`To evaluate \${V.indexTest}, an autonomous \${outcomeNoun}, against \${V.referenceStandard}, we sized the study as follows. \`+_v9231_strataSamplingClause();`);
once("const _u18=({single:'class',multi:'label',ordinal:'category','cont-segmented':'bin','prognostic-time-to-event':'stratum'})[outcome];","const _u18=_i18n_methodsRowNoun(outcome);");
once("const _unit=({single:'class',multi:'label',ordinal:'category','cont-segmented':'bin'})[outcome]||'';","const _unit=outcome==='prognostic-time-to-event'?'':_i18n_methodsRowNoun(outcome);");
once("const _u=(outcome==='multi')?'label':'class';","const _u=_i18n_methodsRowNoun(outcome);");
once("const _list9308=(a)=>(a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]);","const _list9308=(a)=>_i18n_methodsList(a,false);");
once("_att9308('category',false)","_att9308(_i18n_methodsRowNoun('ordinal'),false)");
once("const _M9302=_P9301.multiplicity||null, _nn9302=(outcome==='multi')?'labels':'classes';","const _M9302=_P9301.multiplicity||null, _nn9302=_i18n_rowWords(outcome).plural;");
once("const _nn9302=(outcome==='multi')?'labels':'classes', _n19308=(outcome==='multi')?'label':'class';","const _nn9302=_i18n_rowWords(outcome).plural, _n19308=_i18n_methodsRowNoun(outcome);");
once("_v9327_fdrSentence(_M9301.v9327StepUp, _M9301.v9327StepUp.K, (outcome==='multi')?'labels':'classes', cites, false)","_v9327_fdrSentence(_M9301.v9327StepUp, _M9301.v9327StepUp.K, _i18n_rowWords(outcome).plural, cites, false)");
once("const f = x => (+x).toFixed(3), K = pis.length, w = multi ? 'labels' : 'classes';","const f = x => (+x).toFixed(3), K = pis.length, w = _i18n_rowWords(multi?'multi':'single').plural;");
once("var _unitN9304 = (_oc9304==='prognostic-time-to-event') ? 'patients' : (_uw9335r ? _uw9335r.many : 'cases');","var _unitN9304 = _uw9335r && _oc9304!=='prognostic-time-to-event' ? _uw9335r.many : _i18n_methodsCountNoun(_oc9304);");
once("s=(_sampOn9335 ? (' Under '+(getRadio('sampling')||'the specified')+' sampling, this yields a ') : ' This yields a ')+_cohortNoun49+' of '+nTotal+' '+_unitN9304;",`var _count9304=_i18n_methodsCount(V.nTotalValue,nTotal,_oc9304,_uw9335r?_v9231_readInput('diagnosticUnit'):null);
      s=_sampOn9335 ? \` Under \${_i18n_methodsSamplingName(getRadio('sampling'))} sampling, this yields a \${_cohortNoun49} of \${_count9304}\` : \` This yields a \${_cohortNoun49} of \${_count9304}\`;`);
once("nTotal:_v9231_txt('nTotal'), nPerClass:_v9231_txt('nPerClass'), nTotalCI:_v9231_nTotalCIText(),","nTotal:_v9231_txt('nTotal'), nTotalValue:_v9339_numShown('nTotal'), nPerClass:_v9231_txt('nPerClass'), nTotalCI:_v9231_nTotalCIText(),");
once("if (reasons.length) { out.reason = reasons.join('; '); return out; }","if (reasons.length) { out.reasonMessages = reasons.slice(); out.reason = reasons.join('; '); return out; }");
once("if (nPos < 1 || nNeg < 1) { out.reason = 'expected test-positive or test-negative count below 1'; return out; }","if (nPos < 1 || nNeg < 1) { out.reason = 'expected test-positive or test-negative count below 1'; out.reasonMessages=[out.reason]; return out; }");
once("(', because '+_pvR9308.replace(/; (?=[^;]*$)/, (/; /.test(_pvR9308.replace(/; (?=[^;]*$)/,''))?', and ':' and ')).replace(/; /g, ', '))","_i18n_methodsReasonClause(_i18n_methodsList(Array.isArray(_pvM.reasonMessages)?_pvM.reasonMessages:[_pvR9308],true))");
}
// Only explicitly presentation-only helper returns are exposed. Protocol identifiers and comparisons remain stable.
const contexts={_i18n_methodsRowNoun:['class','label','category','bin','stratum'],_i18n_methodsCountNoun:['patients','cases'],_i18n_methodsSamplingName:['natural','enriched','the specified'],_i18n_methodsList:['⟦0⟧ and ⟦1⟧','⟦0⟧, and ⟦1⟧'],_i18n_methodsReasonClause:[', because ⟦0⟧']};
let ext=fs.readFileSync(extractorFile,'utf8');for(const [fn,texts]of Object.entries(contexts)){const line='  '+fn+': '+JSON.stringify(texts)+',\n';if(!ext.includes(line)){const a='  getEventLabelShort:';if(ext.split(a).length!==2)throw Error('Extractor anchor changed');ext=ext.replace(a,()=>line+a);}CONTEXT_TEXTS.set(fn,new Set([...(CONTEXT_TEXTS.get(fn)||[]),...texts]));}
const {units}=extractUnits(s);
const translations=JSON.parse(fs.readFileSync(new URL('./translations.json',import.meta.url),'utf8'));
const writes=[];
for(const lang of['ja','es','fr','it']){
 const tm=JSON.parse(fs.readFileSync(path.join(tmRoot,lang,lang+'.tm.json'),'utf8'));
 for(const entry of translations){const matches=units.filter(u=>u.text===entry.en&&(!entry.ctx||u.ctx===entry.ctx));if(!matches.length)throw Error('Translation not extracted: '+entry.en);const u=matches[0],k=entry.ctx?ctxKeyOf(u):keyOf(entry.en),tr=entry[lang];const errors=validateUnit(u,tr,{lang});if(errors.length)throw Error(lang+' '+entry.en+': '+JSON.stringify(errors));if(tm.units[k]&&tm.units[k].en!==entry.en)throw Error('TM key collision');tm.units[k]={...tm.units[k],en:entry.en,tr,status:'reviewed',reviewer:'Astra semantic review',reviewed_at:'2026-12-18',context:entry.ctx||u.ctx};}
 writes.push([path.join(tmOut,lang,lang+'.tm.json'),JSON.stringify(tm,null,1)+'\n']);
}
writes.push([output,s],[extractorFile,ext]);
// Preserve other languages, manual memories and their review metadata. Only the reviewed page entries above are changed.
if(path.resolve(tmOut).startsWith(path.resolve(tmRoot)+path.sep))throw Error('Output TM root must not be inside input TM root');
if(path.resolve(tmRoot)!==path.resolve(tmOut))fs.cpSync(tmRoot,tmOut,{recursive:true,force:false,errorOnExist:false});
for(const [file,text]of writes){fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});fs.writeFileSync(file+'.tmp',text);fs.renameSync(file+'.tmp',file);}
console.log(JSON.stringify({changed:s!==baseline,translations:translations.length,source:output,tmOut}));

#!/usr/bin/env node
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const a=process.argv.slice(2),get=k=>a[a.indexOf(k)+1];
if(!a.includes('--out')||!a.includes('--tm')) throw Error('--out and --tm required');
const out=path.resolve(get('--out')),tm=path.resolve(get('--tm'));
if(fs.existsSync(out)) throw Error('Output must be new');
fs.mkdirSync(path.dirname(out),{recursive:true});
const stage=fs.mkdtempSync(path.join(path.dirname(out),'.update-stage-'));
const tmCopy=path.join(stage,'translation-memory.json'); fs.copyFileSync(tm,tmCopy);
const work=path.join(stage,'work'); a[a.indexOf('--out')+1]=work; a[a.indexOf('--tm')+1]=tmCopy;
try { execFileSync(process.execPath,[path.join(path.dirname(fileURLToPath(import.meta.url)),'update-core.mjs'),...a],{stdio:'inherit'});
 fs.renameSync(stage,out); // Updated TM is an output artifact, never silently replaces the source TM.
} catch(e) { const kept=out+'.failed-'+new Date().toISOString().replace(/[:.]/g,'-'); fs.renameSync(stage,kept); console.error('update failed; the staged TM (with every translation already paid for) is kept in '+kept); process.exitCode=1; throw e; }

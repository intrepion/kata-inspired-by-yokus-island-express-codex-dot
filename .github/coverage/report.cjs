const {mkdtempSync,copyFileSync,cpSync,readFileSync,writeFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');const {resolve,join,dirname}=require('node:path');
const {execFileSync}=require('node:child_process');
const root=resolve(__dirname,'../..'), temp=require('node:fs').realpathSync(tmpdir()), work=mkdtempSync(join(temp,'lantern-tide-coverage-'));
const pins=['typescript','istanbul-lib-instrument','istanbul-lib-coverage'].map(p=>dirname(dirname(require.resolve(p+'/package.json'))));
const env={...process.env,NODE_PATH:[...new Set(pins)].join(require('node:path').delimiter)};
try {
 for (const f of ['engine.ts','game.ts','index.html','engine.js','game.js'])copyFileSync(join(root,f),join(work,f));
 require('node:fs').mkdirSync(join(work,'tests'));
 copyFileSync(join(root,'tests','game.test.js'),join(work,'tests','game.test.js'));
 for (const f of ['make-baseline.cjs','app-check.cjs'])copyFileSync(join(__dirname,f),join(work,f));
 const run=(args)=>execFileSync(process.execPath,args,{cwd:work,env,stdio:'inherit'});
 run(['make-baseline.cjs']);run(['--test','baseline/tests/game.test.js']);run(['--test','app-check.cjs']);
 const report=readFileSync(join(work,'baseline','ui-report.json'),'utf8');
 process.stdout.write(report);writeFileSync(join(__dirname,'coverage-report.json'),report);
} finally {
 const real=require('node:fs').realpathSync(work);
 require('node:assert/strict').ok(real===work&&dirname(real)===temp&&require('node:path').basename(real).startsWith('lantern-tide-coverage-'));
 rmSync(real,{recursive:true,force:true});
}

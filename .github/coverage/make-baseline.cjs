const fs=require('node:fs'),ts=require('typescript'), {createInstrumenter}=require('istanbul-lib-instrument');
fs.mkdirSync('baseline/tests',{recursive:true});
for(const name of ['game','engine']) {
 const file=name+'.ts',i=createInstrumenter({parserPlugins:['typescript'],esModules:false});
 const js=ts.transpileModule(i.instrumentSync(fs.readFileSync(file,'utf8'),file),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
 fs.writeFileSync('baseline/'+name+'.js',js);
 fs.writeFileSync('baseline/'+name+'.json',JSON.stringify(i.lastFileCoverage()));
}
const original=fs.readFileSync('tests/game.test.js','utf8');
fs.writeFileSync('baseline/tests/game.test.js',original+`
require('node:test').after(()=>{
 const fs=require('node:fs'),C=require('istanbul-lib-coverage'),assert=require('node:assert/strict');
 const expected=require('../engine.json'),actual=globalThis.__coverage__['engine.ts'];
 for(const k of ['statementMap','branchMap','fnMap'])assert.deepEqual(JSON.parse(JSON.stringify(actual[k])),expected[k]);
 fs.writeFileSync('baseline/model-raw.json',JSON.stringify({'engine.ts':actual})); const m=C.createCoverageMap({'engine.ts':actual,'game.ts':require('../game.json')});
 const report={scope:m.files(),total:m.getCoverageSummary().toJSON(),files:Object.fromEntries(m.files().map(f=>[f,m.fileCoverageFor(f).toSummary().toJSON()]))};
 fs.writeFileSync('baseline/report.json',JSON.stringify(report,null,2)+'\\n');
});
`);

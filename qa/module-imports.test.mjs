import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Follow the URLs the browser actually resolves from the production entry.
// Different query strings instantiate separate ES modules even when their
// filesystem pathname is identical; that can split asset registries/caches.
async function productionGraph(){
  const entry=new URL('../dist/index.html',import.meta.url),html=await readFile(entry,'utf8');
  const roots=[...html.matchAll(/<script\b(?=[^>]*\btype="module")(?=[^>]*\bsrc="([^"]+)")[^>]*>/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'),entry));
  assert.ok(roots.length,'production module entry missing');
  const visited=new Set(),byPath=new Map();
  async function visit(url){
    if(visited.has(url.href))return;visited.add(url.href);
    if(!byPath.has(url.pathname))byPath.set(url.pathname,new Set());byPath.get(url.pathname).add(url.href);
    const file=new URL(url);file.search='';file.hash='';
    const source=await readFile(file,'utf8');
    for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/g)){
      if(match[1].startsWith('.'))await visit(new URL(match[1],url));
    }
  }
  for(const root of roots)await visit(root);
  const app=roots.find(url=>url.pathname.endsWith('/app.js'));
  assert.ok(app,'production app entry missing');
  const revision=app.searchParams.get('v');assert.match(revision||'',/^campus-\d+[a-z]*$/,'production entry needs an explicit campus revision');
  return {graph:byPath,revision};
}

test('production menu and classroom share one URL per physical module',async()=>{
  const {graph,revision}=await productionGraph(),duplicates=[...graph].filter(([,urls])=>urls.size>1);
  assert.equal(duplicates.length,0,duplicates.map(([file,urls])=>`${file}: ${[...urls].join(', ')}`).join('\n'));
  for(const file of ['app.js','network-client.js','classroom.js','student-assets.js','imported-actors.js','hand-motion.js']){
    const match=[...graph].find(([path])=>path.endsWith('/dist/'+file));assert.ok(match,`${file} is not reachable from the production menu`);
    assert.equal(new URL([...match[1]][0]).searchParams.get('v'),revision,`${file} still points at a stale module revision`);
  }
  for(const file of ['prop-assets.js','game-actors.js','classroom-layout.js','vendor/three.module.js'])assert.ok([...graph].some(([path])=>path.endsWith('/dist/'+file)),`shared dependency ${file} was not inspected`);
});

// Workers have their own module realm. Pin the rules chain as well as the page
// so an existing browser cannot host a new room with cached older use timers.
test('multiplayer worker and authoritative rules use the current release cache key',async()=>{
  const {graph,revision}=await productionGraph();
  const client=await readFile(new URL('../dist/peer-room79.js',import.meta.url),'utf8');
  // Bus fixtures affect radio reach and storage. Both the shared floor
  // rules and the worker must use the same patch as the room client.
  const urlFor=name=>new URL([...graph.get(new URL('../dist/'+name,import.meta.url).pathname)][0]);
  const patch=urlFor('peer-room79.js').searchParams.get('rev');
  assert.match(patch||'',/^\d+$/);
  const roomRevision=revision+'&rev='+patch;
  assert.equal(urlFor('teacher-roster304.js').search,'?v='+roomRevision);
  assert.ok(client.includes(`new URL('./peer-room-worker79.js?v=${roomRevision}'`));
  const chain={
    'peer-room-worker79.js':['peer-room-host79.js'],
    'peer-room-host79.js':['room-simulation.js'],
    'room-simulation.js':['teacher-roster304.js','classroom-rules.js','teacher-rules.js'],
    'teacher-rules.js':['classroom-rules.js'],
    'classroom-rules.js':['workshop-rules309.js','campus-radio93.js','field-items116.js','cleanup215.js'],
  };
  for(const [file,dependencies]of Object.entries(chain)){
    const source=await readFile(new URL('../dist/'+file,import.meta.url),'utf8');
    for(const name of dependencies){
      assert.ok(source.includes(`'./${name}?v=${roomRevision}'`),`${file} can load stale ${name}`);
    }
  }
  for(const name of ['workshop-kits309.js','workshop-pick320.js','workshop-menu309.js','workshop-fx309.js']){
    assert.equal(urlFor(name).searchParams.get('rev'),patch,'stale workshop module '+name);
  }
  const motion=urlFor('school-door-motion65.js');
  assert.equal(motion.searchParams.get('rev'),patch);
  for(const file of ['classroom-rules.js','interaction-intent54.js','rescue-drone439.js']){
    const source=await readFile(new URL('../dist/'+file,import.meta.url),'utf8');
    assert.ok(source.includes("'./school-door-motion65.js"+motion.search+"'"),file+' has stale door rules');
  }
  const hostSource=await readFile(new URL('../dist/room-simulation.js',import.meta.url),'utf8');
  for(const name of ['teacher-roster304.js','classroom-rules.js','teacher-rules.js','elevator-session.js','campus-destinations.js','classroom-layout.js']){
    assert.ok(hostSource.includes(`'./${name}${urlFor(name).search}'`),'worker and page must share '+name);
  }
});

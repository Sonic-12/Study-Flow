import assert from 'node:assert/strict';
import { prepareMaterial, makeFlashcards, makeQuiz, ask } from '../services/study';
import { analyse } from '../services/intelligence';
import { demoData } from '../services/demo';

const text = `A process is a program in execution that owns memory and resources. Deadlock is a state where processes wait forever for resources held by each other.

Deadlock prevention removes one of the four necessary conditions for deadlock. Scheduling decides which process runs on the processor next. Scheduling algorithms include round robin and priority scheduling.

Paging divides memory into fixed size frames to avoid fragmentation of memory. Memory paging uses a page table to map pages to frames in memory. Semaphore is a synchronization primitive used to control access to shared resources.

A semaphore can be binary or counting and processes use it to coordinate shared resources. Deadlock detection builds a resource allocation graph to find cycles among processes.`;
const m = await prepareMaterial('os.pdf', text, null);
assert.ok(m.notes.length > 0 && m.concepts.includes('deadlock'));
assert.ok(makeFlashcards(m).length >= 3);
const qs = makeQuiz(m); assert.ok(qs.length >= 3 && qs.every(q => q.options.includes(q.answer) && q.options.length === 4));
assert.equal(ask('What is deadlock?', null, [m]).found, true);
assert.equal(ask('Explain photosynthesis in plants', null, [m]).found, false);
const ins = analyse(demoData());
assert.ok(ins.flow !== null && ins.recs.some(r => r.id.startsWith('att')) && ins.weak.some(w => w.concept === 'Deadlock'));
console.log('flow', ins.flow, '| recs', ins.recs.length, '| first:', ins.recs[0].title, '| weak', ins.weak.map(w => w.concept).join(','));
console.log('sample q:', qs[0].question);
console.log('engine tests passed');
const leak = makeQuiz(m, 12).filter(q => new RegExp(`\\b${q.answer}\\b`, 'i').test(q.question));
assert.equal(leak.length, 0, 'answer leaked into question text');
console.log('no answer leakage');

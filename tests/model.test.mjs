import assert from 'node:assert/strict';
import {
  templates, exportCSV, importCSV, exportProjectXML, normalizeProject,
  addWorkdays, taskEnd
} from '../js/model.js';

const project = templates('en').productLaunch;
assert.equal(project.tasks.length, 8);
assert.ok(project.tasks.some(task => task._critical));
assert.ok(project.tasks.some(task => !task._critical && task._slack > 0));

const csvRoundTrip = importCSV(exportCSV(project), 'en');
assert.equal(csvRoundTrip.tasks.length, project.tasks.length);
assert.ok(csvRoundTrip.tasks.some(task => task.parentId));
assert.ok(csvRoundTrip.tasks.some(task => task.predecessors.length));

const xml = exportProjectXML(project);
assert.equal((xml.match(/<Task>/g) || []).length, project.tasks.length);
assert.ok(xml.includes('<PredecessorLink>'));

assert.equal(addWorkdays('2026-12-04', 1, {skipWeekends:true}), '2026-12-07');
const linked = normalizeProject({
  title:'Links', settings:{skipWeekends:true, holidays:['2026-12-08']},
  tasks:[
    {id:'a', code:'T1', name:'A', start:'2026-12-04', duration:1, buffer:1},
    {id:'b', code:'T2', name:'B', start:'2026-12-04', duration:1, predecessors:[{id:'a',type:'FS',lag:0}]}
  ]
}, 'en');
assert.equal(linked.tasks[1].start, '2026-12-09');
assert.equal(taskEnd(linked.tasks[1], linked.settings), '2026-12-09');

const legacy = normalizeProject({title:'Legacy', tasks:[
  {id:'phase',type:'stream',name:'Phase',start:'2026-11-23',end:'2026-11-27'},
  {id:'task',type:'task',parentId:'phase',name:'Task',start:'2026-11-23',end:'2026-11-24'}
]}, 'fr');
assert.equal(legacy.tasks[0].type, 'phase');
assert.equal(legacy.tasks[1].duration, 2);

console.log('GanttFlow model tests passed.');

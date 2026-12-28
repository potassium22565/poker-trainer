// Plays thousands of random hands and checks that chips are never created or lost.
// Run: node tests/rules.test.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
eval('const DATA=' + src('data.json') + ';\n' + src('types.js') + src('engine.js') + `
let bad = 0, hands = 0;
for (let t = 0; t < 400; t++) {
  const n = 2 + (t % 5);
  const g = newGame(Array.from({length: n - 1}, (_, i) => ({name: 'b' + i, style: 'fish'})), 1500, 3);
  while (!g.over && hands < 30000) {
    startHand(g); hands++; let steps = 0;
    while (!g.done) {
      const L = legal(g), x = Math.random();
      act(g, x < .3 ? {type: 'fold'} : x < .65 ? {type: 'call'} : {type: 'raise', to: L.min + Math.random() * (L.max - L.min) * .1});
      if (++steps > 200) throw new Error('hand did not finish');
    }
    if (g.players.reduce((a, p) => a + p.stack, 0) !== 1500 * n || g.players.some(p => p.stack < 0)) bad++;
  }
}
console.log('hands played:', hands, 'chip errors:', bad);
process.exit(bad ? 1 : 0);`);

// 合出自带一切的界面样板 demo/ui.html
import fs from 'fs'; const R = new URL('..', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8');
const code = ['src/ooo.js', 'src/draw.js', 'ui/roam.js'].map(rd).join('\n').replace(/^import .*$/gm, '').replace(/^export /gm, ''); new Function(code);
const html = rd('ui/template.html').replace('/*CODE*/', () => code).replace('/*ACTIONS*/[]', () => rd('actions/index.json')); new Function(html.match(/<script>([\s\S]*)<\/script>/)[1]); fs.writeFileSync(new URL('demo/ui.html', R), html); console.log('demo/ui.html', html.length);

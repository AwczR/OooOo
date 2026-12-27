// 合出 actions/index.json 和自带一切的预览页 demo/index.html
import fs from 'fs'; const R = new URL('..', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8');
const order = ['idle', 'wake', 'wave', 'computer', 'shake-off', 'snow'], acts = fs.readdirSync(new URL('actions/', R)).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => JSON.parse(rd('actions/' + f))).sort((a, b) => ((order.indexOf(a.name) + 99) % 99) - ((order.indexOf(b.name) + 99) % 99) || (a.name < b.name ? -1 : 1));
fs.writeFileSync(new URL('actions/index.json', R), JSON.stringify(acts)); const code = (rd('src/ooo.js') + rd('src/draw.js')).replace(/^export /gm, ''); new Function(code); // 两个文件拼在一起有重名就在这里报错
fs.writeFileSync(new URL('demo/index.html', R), rd('demo/template.html').replace('/*VER*/', '第 ' + rd('demo/version').trim() + ' 版').replace('/*CODE*/', () => code).replace('/*ACTIONS*/[]', () => JSON.stringify(acts))); console.log(acts.length, '个动作，demo/index.html');

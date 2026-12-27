// 把引擎拷进 me-app：node tools/me-app.mjs <me-app 目录>。me-app 里 ooo-*.js 这四个文件由这里生成，别在那边改
import fs from 'fs'; import path from 'path'; const R = new URL('..', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8'), to = path.join(process.argv[2] || (console.error('缺目录'), process.exit(1)), 'public');
const bare = s => s.split('\n').filter(l => !/^\s*(\/\/|\/\*\*.*\*\/\s*$)/.test(l)).join('\n').replace(/^\n+/, ''), put = (f, s) => fs.writeFileSync(path.join(to, f), s);
put('ooo-engine.js', bare(rd('src/ooo.js'))); put('ooo-draw.js', bare(rd('src/draw.js'))); put('ooo-roam.js', bare(rd('ui/roam.js')).replace("'../src/ooo.js'", "'./ooo-engine.js'").replace("'../src/draw.js'", "'./ooo-draw.js'"));
put('ooo-actions.js', 'export const OOO_ACTIONS = ' + rd('actions/index.json').trim() + ';\n'); console.log('写进', to);

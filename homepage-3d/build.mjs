// npm run build : writes dist/index.html, one self-contained page with its scripts, font and photo inside
import {readFileSync as r,writeFileSync as w,mkdirSync} from 'node:fs';import {buildSync} from 'esbuild';
process.chdir(import.meta.dirname);
const b=(f,t)=>`data:${t};base64,${r(f).toString('base64')}`,parts=r('src/parts.html','utf8'),mark=r('src/mark.svg','utf8').trim();
let h=r('src/index.html','utf8').replace(/\{\{part:(\w+)\}\}/g,(_,n)=>parts.split(`<!--${n}-->`)[1].split('<!--/-->')[0].trim());
h=h.replace('{{base}}',()=>r('src/base.css','utf8')).replace('{{js}}',()=>r('src/base.js','utf8')).replace(/\{\{img:(\d+)\}\}/g,(_,i)=>b(`assets/${i}.webp`,'image/webp')).replace(/\{\{font:(\w+)\}\}/g,(_,f)=>b(`assets/${f}.woff2`,'font/woff2'));
// hover styles only where there is a real pointer
h=h.replace(/<style>[\s\S]*?<\/style>/,c=>c.replace(/([^{}]*:hover[^{}]*)\{([^{}]*)\}/g,'@media (hover:hover) and (pointer:fine){$1{$2}}'));
h=h.replace('{{motion}}',()=>buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'none'}).outputFiles[0].text.replaceAll('</script','<\\/script'));
h=h.replaceAll('{{mark}}',mark.replace('<svg','<svg aria-hidden="true" width="32" height="32"')).replaceAll('{{icon}}',b('src/mark.svg','image/svg+xml'));
mkdirSync('dist',{recursive:true});w('dist/index.html',h);console.log((h.length/1024|0)+' KB');

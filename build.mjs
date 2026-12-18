import { build } from 'esbuild'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const resolve = createRequire(import.meta.url).resolve
const read = (p) => fs.readFileSync(p, 'utf8')
let js = (
  await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, target: 'es2020' })
).outputFiles[0].text
let fonts = [
  ['barlow-condensed', '900-italic', 'Race'],
  ['barlow-condensed', '700-normal', 'Narrow'],
  ['dm-mono', '400-normal', 'Mono'],
  ['space-grotesk', '500-normal', 'Body'],
]
  .map(
    ([name, w, n]) =>
      '@font-face{font-family:' +
      n +
      ';src:url(data:font/woff2;base64,' +
      fs
        .readFileSync(resolve('@fontsource/' + name + '/files/' + name + '-latin-' + w + '.woff2'))
        .toString('base64') +
      ')}',
  )
  .join('')
let license = fs
  .readdirSync('licenses')
  .map((f) => read('licenses/' + f))
  .join('\n')
fs.writeFileSync(
  'index.html',
  read('src/ui.html')
    .replace('<!--tracks-->', () =>
      [0, 1, 2]
        .map(
          (i) =>
            '<script type="application/octet-stream" id="track' +
            i +
            '">data:audio/mpeg;base64,' +
            fs.readFileSync('music/' + i + '.mp3').toString('base64') +
            '</script>',
        )
        .join(''),
    )
    .replace('/*style*/', () => fonts + read('src/ui.css'))
    .replace('/*code*/', () => js.replaceAll('</script', '<\\/script')) +
    '\n<!--' +
    license.replaceAll('--', '- -') +
    '-->',
)

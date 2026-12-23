import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'

// Clean dist so deleted files never linger.
rmSync('dist', { recursive: true, force: true })
cpSync('web', 'dist', { recursive: true })

const files = readdirSync('web', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => path.posix.join(path.relative('web', f.parentPath).split(path.sep).join('/'), f.name))
  .sort()

const version = createHash('sha256')
for (const rel of files) {
  version.update(rel).update(readFileSync(path.join('web', rel)))
}

const precache = ['./', ...files.filter((rel) => rel !== 'sw.js' && !rel.endsWith('.txt')).map((rel) => './' + rel)]
const swSource = readFileSync('web/sw.js', 'utf8')
  .replace('mimipet-1', 'mimipet-' + version.digest('hex').slice(0, 16))
  .replace(
    /\/\* PRECACHE_START \*\/[\s\S]*?\/\* PRECACHE_END \*\//,
    `/* PRECACHE_START */ ${JSON.stringify(precache, null, 2)} /* PRECACHE_END */`,
  )

writeFileSync('dist/sw.js', swSource)

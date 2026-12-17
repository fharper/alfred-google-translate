// Builds dist/alfred-google-translate.alfredworkflow: the code and its dependencies bundled into one file
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as esbuild from 'esbuild';

const root = import.meta.dirname;
const dist = path.join(root, 'dist');
const stage = path.join(dist, 'workflow');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// Replaces exact code in a dependency, and stops the build if that code is gone
function rewrite(file, from, to) {
    const code = fs.readFileSync(file, 'utf8');
    if (!code.includes(from)) {
        throw new Error(`${file} changed, the build needs updating: "${from}" not found`);
    }
    return { contents: code.replace(from, to), loader: 'js' };
}

const fixAlfy = {
    name: 'fix-alfy',
    setup(build) {
        // alfy's npm update notifier; the workflow has its own GitHub release check
        build.onLoad({ filter: /alfy[\\/]lib[\\/]update-notification\.js$/ }, () => ({ contents: 'export default function () {}', loader: 'js' }));
        // alfy loads cache-conf through createRequire, which esbuild can't follow
        build.onLoad({ filter: /alfy[\\/]index\.js$/ }, args => rewrite(args.path, "const CacheConf = require('cache-conf');", "import CacheConf from 'cache-conf';"));
        // A bundle has no module.parent; alfy passes cwd, so the project name looked up from it isn't used
        build.onLoad({ filter: /cache-conf[\\/]index\.js$/ }, args => rewrite(args.path, 'path.dirname(module.parent.filename)', "path.dirname((module.parent && module.parent.filename) || '.')"));
    },
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

const result = await esbuild.build({
    entryPoints: [path.join(root, 'index.js')],
    outfile: path.join(stage, 'index.mjs'),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    minify: true,
    metafile: true,
    logLevel: 'warning',
    plugins: [fixAlfy],
    // CommonJS globals some bundled packages still use
    banner: { js: "import {createRequire as __cr} from 'node:module'; import {fileURLToPath as __fu} from 'node:url'; const require = __cr(import.meta.url); const __filename = __fu(import.meta.url); const __dirname = __filename.replace(/\\/[^/]*$/, '');" },
});

// The bundle is a copy of each package's code, so their license texts ship with it
const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
    const match = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (match) {
        packages.add(path.resolve(root, match[1]));
    }
}
let licenses = '';
for (const dir of [...packages].sort()) {
    const info = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const file = fs.readdirSync(dir).find(name => /^(licen[cs]e|copying)/i.test(name));
    const text = file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : `${info.license} (the package ships no license file)`;
    licenses += `## ${info.name} ${info.version}\n\n${text}\n\n`;
}
fs.writeFileSync(path.join(stage, 'THIRD_PARTY_LICENSES.md'), licenses);

for (const file of ['icon.png', 'info.plist', 'license']) {
    fs.copyFileSync(path.join(root, file), path.join(stage, file));
}
const plist = path.join(stage, 'info.plist');
execFileSync('plutil', ['-replace', 'version', '-string', pkg.version, plist]);
const objects = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', plist])).objects;
const index = objects.findIndex(object => object.config?.script?.includes('node index.js'));
if (index === -1) {
    throw new Error('info.plist changed, the build needs updating: no script runs "node index.js"');
}
execFileSync('plutil', ['-replace', `objects.${index}.config.script`, '-string', objects[index].config.script.replace('node index.js', 'node index.mjs'), plist]);

const output = path.join(dist, 'alfred-google-translate.alfredworkflow');
execFileSync('zip', ['-q', '-X', '-r', output, '.'], { cwd: stage });
console.log(`${path.relative(root, output)}: ${Math.round(fs.statSync(output).size / 1024)} KB, ${packages.size} packages bundled`);

'use strict';
import alfy from 'alfy';
import * as scraper from './translate.js';
import * as cloud from './cloud.js';
import Configstore from 'configstore';
import languages from './languages.js';
import { SocksProxyAgent } from 'socks-proxy-agent';
import pkg from './package.json' with { type: 'json' };

const languagePair = new Configstore('language-config-pair');
const history = new Configstore('translate-history');
const proxy = process.env.socks_proxy ? new SocksProxyAgent(process.env.socks_proxy) : undefined;

const config = {
    apiKey: process.env.api_key,
    save: process.env.save_count || 20,
    domain: process.env.domain || 'https://translate.google.com',
    agent: proxy ? { http: proxy, https: proxy } : undefined
};

// Ask GitHub for the latest release once a day, in parallel with the translation
const version = pkg.version;
const update = alfy.fetch('https://api.github.com/repos/fharper/alfred-google-translate/releases/latest', { maxAge: 86400000, timeout: { request: 1000 }, retry: { limit: 0 } })
    .then(function (release) {
        const latest = release.tag_name.replace(/^v/, '');
        if (!isNewer(latest, version)) {
            return null;
        }
        return {
            title: `Update available: ${version} → ${latest}`,
            subtitle: 'Press Enter to download and install it',
            arg: `https://github.com/fharper/alfred-google-translate/releases/download/${release.tag_name}/alfred-google-translate.alfredworkflow`,
            variables: { update: 'true' }
        };
    })
    .catch(function () {
        return null;
    });

function isNewer(a, b) {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        if ((x[i] || 0) !== (y[i] || 0)) {
            return (x[i] || 0) > (y[i] || 0);
        }
    }
    return false;
}

// With an API key, always use the official Cloud Translation API; without one, scrape translate.google.com
function translate(text, from, to) {
    const opts = { from, to, domain: config.domain, client: 'gtx', agent: config.agent, apiKey: config.apiKey };
    return config.apiKey ? cloud.translate(text, opts) : scraper.translate(text, opts);
}

const pair = languagePair.get('pair');
if (pair) {
    // auto
    const pair0 = pair[0];
    const pair1 = pair[1];
    if (pair0 === 'auto' || pair1 === 'auto') {
        doTranslate(alfy.input, 'auto', 'en');
    } else {
        // Translate to the second language right away: when the input is in the first one, that is the answer
        translate(alfy.input, 'auto', pair1)
            .then(function (res) {
                const detect = res.from.language.iso;
                if (pair0 === detect) {
                    return show(res, pair0, pair1);
                }
                if (pair1 === detect) {
                    return doTranslate(alfy.input, pair1, pair0);
                }
                return doTranslate(alfy.input, 'auto', 'en');
            })
            .catch(showError);
    }

} else {
    // manual
    const source = languagePair.get('source');
    const target = languagePair.get('target');
    let from = 'auto';
    let to = 'en';
    if (source && target) {
        from = source;
        to = target;
    }

    doTranslate(alfy.input, from, to);
}

function doTranslate(text, from, to) {
    return translate(text, from, to)
        .then(function (res) {
            return show(res, from, to);
        })
        .catch(showError);
}

function showError(err) {
    alfy.output([{
        title: 'Translation failed',
        subtitle: err.message,
        valid: false
    }]);
}

function show(res, from, to) {
    const items = [];

    if (from === 'auto' || res.from.language.didYouMean) {
        // Detected the input language not in configuration
        items.push({
            title: res.to.text.value,
            subtitle: `Detected the input language is ${languages[res.from.language.iso]}, not one of your configuration.`,
            arg: res.to.text.value
        });

    } else if (res.from.corrected.corrected || res.from.corrected.didYouMean) {

        const corrected = res.from.corrected.value
            .replace(/\[/, '')
            .replace(/\]/, '');

        // Correct
        items.push({
            title: res.to.text.value,
            subtitle: `Show translation for ${corrected}?`,
            autocomplete: corrected
        });

    } else {

        // The input is already visible in Alfred's bar, so only the translation is listed
        const toPhonetic = res.to.text.phonetic;
        const toText = res.to.text.value;
        // Translation
        items.push({
            title: toText,
            subtitle: toPhonetic ? `Phonetic: ${toPhonetic}` : '',
            arg: toText,
            text: {
                copy: toText,
                largetype: toText
            }
        });

        // Definitions
        res.to.definitions.forEach(definition => {
            items.push({
                title: `Definition[${definition.partsOfSpeech}]: ${definition.value}`,
                subtitle: `Example: ${definition.example}`,
                arg: definition.value,
                text: {
                    copy: definition.value,
                    largetype: `Definition: ${definition.value}\n\nExample: ${definition.example}`
                }
            });
        });

        // Translation Of
        res.to.translations.forEach(translation => {
            items.push({
                title: `Translation[${translation.partsOfSpeech}]: ${translation.value}`,
                subtitle: `Frequency: ${translation.frequency.toFixed(4)} Synonyms: ${translation.synonyms}`,
                arg: translation.value,
                text: {
                    copy: translation.value,
                    largetype: `Translation: ${translation.value}\n\nSynonyms: ${translation.synonyms}`
                }
            });
        });
    }

    update.then(function (item) {
        if (item) {
            items.push(item);
        }
        alfy.output(items);
    });

    // history, todo: could be optimized
    if (config.save > 0) {
        const value = {
            time: Date.now(),
            from: res.from.text.value,
            to: res.to.text.value
        };
        const histories = history.get('history') ? JSON.parse(history.get('history')) : [];
        if (histories.length >= config.save) histories.shift();
        histories.push(value);
        history.set('history', JSON.stringify(histories));
    }
}

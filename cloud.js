// Google Cloud Translation API (v2, Basic), used when an API key is configured.
// Returns the same shape as translate.js so index.js can use either one.
import got from 'got';

const API_URL = 'https://translation.googleapis.com/language/translate/v2';

function translate(text, opts) {
    opts = opts || {};

    const body = { q: text, target: opts.to, format: 'text' };
    if (opts.from && opts.from !== 'auto') {
        body.source = opts.from;
    }

    return got.post(API_URL, {
        form: body,
        headers: { 'X-Goog-Api-Key': opts.apiKey },
        agent: opts.agent
    }).then(function (res) {
        const translation = JSON.parse(res.body).data.translations[0];
        const detected = translation.detectedSourceLanguage || opts.from;

        return {
            from: {
                language: { didYouMean: false, iso: detected },
                corrected: { corrected: false, didYouMean: false, value: '' },
                text: { array: [text], value: text, phonetic: '' }
            },
            to: {
                text: { array: [translation.translatedText], value: translation.translatedText, phonetic: '' },
                translations: [],
                definitions: []
            }
        };
    }).catch(function (err) {
        // Surface Google's own message (bad key, API not enabled, quota) instead of a bare status code
        try {
            err.message = JSON.parse(err.response.body).error.message;
        } catch (e) {}
        throw err;
    });
}

export { translate };

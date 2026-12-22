# alfred-google-translate

Fork of [xfslove/alfred-google-translate](https://github.com/xfslove/alfred-google-translate) that can use your own Google Cloud Translation API key, so you stop getting rate-limited by the free endpoint.

## Heads-up

This is a fork of [xfslove's original workflow](https://github.com/xfslove/alfred-google-translate), which hasn't had a commit since December 2021. Its README was asking for someone to fork it and keep it going, but I don't have the time to maintain an official version. This is a quick fork to fix my own needs: I kept getting rate-limited by the free translate.google.com endpoint, so I added the option of using your own Cloud Translation API key.

I didn't write the changes in this fork, and I haven't reviewed them. They were written entirely by an AI coding agent, to solve one very specific problem in my own setup; the rest is xfslove's code. It works for me, but that's the only guarantee I can give, so read it before you run it.

I'm sharing it because it might be useful to someone else, and putting useful things online is still something I care about.

Since it's built around my own needs, I may not merge pull requests, especially ones that take it in a different direction. Suggestions and issues are still welcome: if something is broken or there's a better way to do it, I'd like to know. And if you need it to work differently, fork it and make it yours.

## Installation

*Requires the Alfred 5 or later [Powerpack](https://www.alfredapp.com/powerpack/) and [Node.js](https://nodejs.org) 22+.*

Without a language pair, everything is translated into English. To translate between two languages, like English and French, open the workflow in Alfred, click **Configure Workflow**, and pick them in **First language** and **Second language**. Text typed in one is translated into the other.

### Download

Download [alfred-google-translate.alfredworkflow](https://github.com/fharper/alfred-google-translate/releases/latest/download/alfred-google-translate.alfredworkflow) and open it. Alfred asks for an optional [API key](#google-cloud-api-key-optional), then click **Install**.

When a new version is out, a result at the end of the list says so: press <kbd>enter</kbd> on it to download and install it.

## Google Cloud API key (optional)

Without a key, the workflow scrapes translate.google.com, which starts refusing requests when you translate a lot. With a key, every translation goes through the official [Cloud Translation API](https://cloud.google.com/translate/docs/basic/translating-text) instead.

1. In the [Google Cloud console](https://console.cloud.google.com/), create or pick a project. It needs billing enabled; the first 500,000 characters each month are free.
2. Enable the [Cloud Translation API](https://console.cloud.google.com/apis/library/translate.googleapis.com).
3. Create an API key under [APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials). Restricting it to the Cloud Translation API is a good idea.
4. In Alfred, open the workflow, click **Configure Workflow**, and paste the key in **API key**.

![configure-workflow.png](media/configure-workflow.png)

The official API only returns the translation and the detected language, so with a key you no longer get definitions, alternate translations, phonetics or spelling suggestions. Clear the field to go back to scraping.

## Changelog

- **4.0.0**: the language pair is set in **Configure Workflow**, so it syncs with Alfred's preferences. The pair set with alfred-language-configuration is no longer read.
- **3.0.0**: optional Google Cloud Translation API key. Results no longer list the input, text-to-speech is gone, and <kbd>enter</kbd> copies the translation. Errors show in Alfred.

For 2.0.9 and earlier, see [upstream's releases](https://github.com/xfslove/alfred-google-translate/releases).

## Usage

Alfred workflow Keyword: `tr [word or sentence]`
Example: `tr kitchen sink` or `tr Hello, my name is Alfred`

When translating a word you will see the translation as well as alternate translations if available.

With the translation, the first result, you can…
- press <kbd>enter</kbd> to copy the item.
- press <kbd>cmd</kbd>+<kbd>C</kbd> to copy the item.
- press <kbd>cmd</kbd>+<kbd>L</kbd> to show the translation in large text.

The workflow will attempt to correct spelling mistakes which can be accepted with <kbd>enter</kbd>.

## Environment Variables

| name       | default value                | description                                                  |
| ---------- | ---------------------------- | ------------------------------------------------------------ |
| domain     | https://translate.google.com | if you cannot access the default domain, you can config this. |
| save_count | 20                           | limit the translation history, see [alfred-translate-history](https://github.com/xfslove/alfred-translate-history).  <br />a value of 0 will keep no history |
| socks_proxy| -                            | not turned by default. you can specify local or remote socks proxy. format: `socks://{host}:{port}` example: local shadowsocks proxy 'socks://127.0.0.1:1086' |

##### environment variables config snapshot:

![env-config.png](media/env-config.png)

## Hotkey

Alfred removes hotkeys from imported workflows. To translate the selected text with a hotkey, double-click the Hotkey object and set one.

##### hotkey config snapshot:

![hotkey.png](media/hotkey.png)

![hotkey-config.png](media/hotkey-config.png)

##### hotkey and largetype snapshot:

![result](media/result.gif)



## Screenshots

  ![](media/detect-lang.png)

  ![corrected.png](media/corrected.png)

- press <kbd>enter</kbd> or <kbd>cmd</kbd>+<kbd>C</kbd> to copy

    ![general.png](media/general.png)

- press <kbd>cmd</kbd>+<kbd>L</kbd> to show the translation in large text [like this](#hotkey-and-largetype-snapshot).

## Building

`npm run build` bundles the code and its dependencies into `dist/alfred-google-translate.alfredworkflow`, ready to open in Alfred. It needs Node.js 22+.

```sh
npm install
npm run build
```

## Related

- [alfy](https://github.com/sindresorhus/alfy) - Create Alfred workflows with ease
- [google-translate-api](https://github.com/vitalets/google-translate-api) - A free and unlimited API for Google Translate


## License

MIT, see [license](license).

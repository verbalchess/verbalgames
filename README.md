# Verbal Games

Board games you play by talking. From the author of [Verbal Chess](https://www.verbalchess.fun/).

Free. No ads. No registration. Open source (MIT license).

You say what's on a button, and the program says what it does. Every screen works by
voice, and every screen also works by tapping. It's for anyone who would rather talk
than tap: people who can't use their hands, and people whose hands are busy.

**This is a first version.** One game, in English: four in a row against the computer.

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer.

    npm install
    npm run get-models     # once: downloads the English speech model (41 MB) into public/
    npm run dev

Then open the address it prints, in Chrome, Edge, Firefox or Safari, and press Start.
The browser asks to use the microphone. What you say stays on your device: the speech
recognizer ([Vosk](https://alphacephei.com/vosk/)) runs in the page.

| Command | What it does |
| --- | --- |
| `npm run dev` | run it on your machine |
| `npm run devhost` | the same, reachable from a phone on your network (the microphone needs https or localhost) |
| `npm run build` | build it into `dist/`; it works at any address, in a folder or at the top of a site |
| `npm test` | test the game's rules and the computer player |
| `npm run get-models` | download the speech model into `public/` |

Without a microphone, in the dev version, you can hand a screen its words in the
browser's console: `verbalHeard("four")`.

## How it is put together

    src/voice/          listening and speaking
      voice.js            the one file a game uses: startVoice, listenFor, say
      useChoices.js       a screen's buttons, which are also its voice commands
      browserListen.js    listening in a browser (Vosk in the page)
      browserSpeak.js     speaking in a browser (the device's voices)
      nativeBridge.js     the messages to and from a store app
    src/games/fourinarow/
      rules.js            the rules, nothing else
      computer.js         the computer player
      FourInARow.vue      the screens
    src/text/text.js    everything shown and said goes through t(), ready for translation
    src/views/          the start screen and the menu

**A game never knows who listens and speaks.** It tells `voice.js` which phrases it
understands and what to say. In a browser the page does the work. In a store app the
app does, and the page only exchanges messages with it: the same messages as the
Verbal Chess apps, which have nothing about chess in them. (There are no store apps
yet.)

### Adding a game

1. Its rules in a file with no screen and no voice in it, with tests in `tests/`.
2. Its screens, with `useChoices` for every button, so each can be spoken. No more
   than five buttons in a toolbar.
3. Say everything that is shown: someone may be playing without looking.
4. Check that the speech model knows every word (a word it doesn't know is never heard).
5. A line in `src/views/MenuView.vue` and in `src/App.vue`.

## Publishing

Every push to `main` is tested, built and published at **https://verbal.games** by
`.github/workflows/publish.yml`. If a test fails, nothing is published.

Set up once:

1. In this repository on GitHub: Settings, Pages. Source: **GitHub Actions**. Custom
   domain: `verbal.games`. Tick **Enforce HTTPS** when it is offered: the microphone only
   works over HTTPS.
2. Then, at the domain's registrar: four A records for the bare domain, to
   `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, and a
   CNAME record for `www` to `verbalchess.github.io`. (GitHub's instructions say to do
   step 1 first.)

The domain points at the program itself. It is not a redirect: a redirect would put the
games under the chess program's address, where the two would share saved data.

## Not done yet

- Languages other than English (Verbal Chess has six; the same speech models will be used)
- The store apps
- On iPhone and iPad in Safari, the device's voice and an open microphone don't mix
  well. Verbal Chess works around it; that isn't brought over yet
- Working offline, and installing as an app from the browser

## Credits and licenses

The program is MIT licensed (`LICENSE`).

- `public/vosk.js`: [vosk-browser](https://github.com/ccoreilly/vosk-browser) 0.0.8 by
  Ciaran O'Reilly, Apache 2.0, with one addition by Henry Feldman (`setGrammar`, to
  change the words listened for without starting again). The same file as in Verbal Chess.
- The Vosk speech models (downloaded, not in the repository): Apache 2.0, from
  [alphacephei.com/vosk/models](https://alphacephei.com/vosk/models).
- `src/voice/`: worked out in [Verbal Chess](https://github.com/verbalchess/verbalchess.github.io).

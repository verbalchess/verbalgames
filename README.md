# Verbal Games

Board games you play by talking. From the author of [Verbal Chess](https://www.verbalchess.fun/).

Free. No ads. No registration. Open source (MIT license).

You say what's on a button, and the program says what it does. Every screen works by
voice, and every screen also works by tapping. It's for anyone who would rather talk
than tap: people who can't use their hands, and people whose hands are busy.

**This is an early version,** in English, with three games against the computer:

- **Four in a row.** Say a number from one to seven.
- **Checkers** (American checkers, also called English draughts). Say the square a piece
  is on and the square it goes to: "eleven fifteen". Every dark square shows its number,
  the way checkers books number them.
- **Backgammon.** The program rolls and says the dice. Say the point a checker is on and
  the point it goes to: "thirteen eight". "Bar" comes in from the bar, and "six off" bears
  a checker off. Single games, with no doubling cube.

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
    src/games/fourinarow/   and src/games/checkers/, each with
      rules.js            the rules, nothing else
      computer.js         the computer player
      FourInARow.vue      the screens (Checkers.vue)
    src/text/numbers.js numbers said and heard ("twenty two")
    src/games/backgammon/   the same three files, and
      heard.js            what the player said, as points, "bar" and "off"
      grebe.js, grebeWorker.js   asking Grebe, which runs in a worker
    src/text/text.js    everything shown and said goes through t(), ready for translation
    src/views/          the start screen and the menu

**A game never knows who listens and speaks.** It tells `voice.js` which phrases it
understands and what to say. In a browser the page does the work. In a store app the
app does, and the page only exchanges messages with it: the same messages as the
Verbal Chess apps, which have nothing about chess in them. (There are no store apps
yet.)

### Learn: how to play, for each game

Every game has a **Learn** button on its first screen: a few short steps that explain
the game and ask the player to make the move being taught, by voice or by tapping.
The steps are said aloud and shown, and gone through with Back, Repeat, Next and Done.

- `src/learn/useLesson.js` runs the steps. It is shared by every game.
- Each game's steps are in its `lessons.js`: what is said, the position, the move asked
  for, and what is said for a wrong one. The game's own screen shows them on its board.
- `tests/lessons.test.mjs` checks that every step's position is legal and the move it
  asks for can be made.

### Adding a game

1. Its rules in a file with no screen and no voice in it, with tests in `tests/`.
2. Its screens, with `useChoices` for every button, so each can be spoken. No more
   than five buttons in a toolbar.
3. Say everything that is shown: someone may be playing without looking.
4. Check that the speech model knows every word (a word it doesn't know is never heard).
   And watch for words that sound alike: "to" and "two" can't be told apart, so
   checkers listens only for "two" and works out which was meant (`numbers.js`).
5. Its `lessons.js`, for someone who has never played.
6. A line in `src/views/MenuView.vue` and in `src/App.vue`.

### Backgammon: the dice and the computer player

**The dice are fair, and you can check.** They come from the browser's own source of
randomness, with no number more likely than another (`rollDie` in
`src/games/backgammon/rules.js`, and a test that counts 60,000 rolls). All the rolls of a
game are made when it starts, so taking a move back can't change what comes next.

**The computer.** Easy is a simple player written here. **Medium and Hard are played by
[Grebe](https://backgammondb.com), by BackgammonDB,** a strong engine with a trained
neural network, under the MIT license. It is fetched when one of those levels is first
chosen (about 8 MB) and runs on the player's own device. If it can't be fetched, the
simple player plays and the screen says so. Grebe's license and notices are published
with the program, under `grebe/`; its notices describe how one part of it was written
apart from GPL code, and the limits of that.

### The checkers rules, as built

A man moves one square diagonally forward, and a king one square either way. A jump must
be taken when there is one, any of them, and it goes on with the same piece while it can.
A man reaching the far row is crowned and its move ends there. The side with no move
loses. It's a draw after 40 moves each with no capture and no crowning, or when the same
position comes a third time. The computer has no opening book or endgame tables: it is
for ordinary players, and a tournament player will beat it.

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
- Backgammon's Medium and Hard levels: [Grebe](https://github.com/chalkstreamdev/grebe) by
  BackgammonDB, MIT, built on HedgeHog (Eran Lambooij, MIT) and PureTD (Alex Strehl, MIT).
  It is an npm dependency, not copied into this repository.
- `src/voice/`: worked out in [Verbal Chess](https://github.com/verbalchess/verbalchess.github.io).

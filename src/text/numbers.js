// Numbers up to 99, said and heard ("twenty two"). Plain functions with nothing imported,
// so they can be tested without a browser; text.js gives them the player's language.
// English for now: another language gets its own words here, and its own way of joining
// tens and ones.


const UNITS = { en : ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
                      "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"] }
const TENS = { en : ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"] }

// the number that sounds like the word joining two numbers ("to")
const JOINING_SOUNDS_LIKE = { en : "two" }

export function numberPhrase(n, lang = "en") {
  const units = UNITS[lang] || UNITS.en, tens = TENS[lang] || TENS.en
  if (n < 20)
    return units[n]
  return tens[Math.floor(n / 10)] + (n % 10 ? " " + units[n % 10] : "")
}

// The words the recognizer needs in order to hear any number from 1 to max
export function numberVocabulary(max, lang = "en") {
  const words = new Set()
  for (let n = 1; n <= max; n++)
    for (const word of numberPhrase(n, lang).split(" "))
      words.add(word)
  return [...words]
}

// The numbers in what was heard, as every way it can be read: "twenty one" is 21, and
// could also be 20 then 1, so both come back and the game takes the one that makes sense.
// [] if there is a word that isn't part of a number (the words in skip are passed over).
export function numbersHeard(text, max, lang = "en", skip = []) {
  const units = UNITS[lang] || UNITS.en, tens = TENS[lang] || TENS.en
  const words = String(text || "").trim().split(/\s+/).filter((w) => w && !skip.includes(w))
  const readings = []
  function read(i, sofar) {
    if (i == words.length) {
      if (sofar.length > 0)
        readings.push(sofar)
      return
    }
    // "eleven to fifteen": the recognizer can't tell "to" from "two", and is given only
    // "two" to listen for. So between two other words it may also be the joining word.
    if (words[i] == (JOINING_SOUNDS_LIKE[lang] || JOINING_SOUNDS_LIKE.en) && i > 0 && i < words.length - 1)
      read(i + 1, sofar)
    const ten = tens.indexOf(words[i]), unit = units.indexOf(words[i])
    if (ten >= 2) {
      const next = i + 1 < words.length ? units.indexOf(words[i + 1]) : -1
      if (next >= 1 && next <= 9 && ten * 10 + next <= max)
        read(i + 2, [...sofar, ten * 10 + next])            // "twenty one": 21 (tried first)
      if (ten * 10 <= max)
        read(i + 1, [...sofar, ten * 10])
    }
    else if (unit >= 1 && unit <= max)
      read(i + 1, [...sofar, unit])
  }
  read(0, [])
  return readings
}

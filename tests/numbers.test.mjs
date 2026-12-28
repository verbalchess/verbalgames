// node --test tests/
import test from "node:test"
import assert from "node:assert/strict"

import { numberPhrase, numberVocabulary, numbersHeard } from "../src/text/numbers.js"

const heard = (text) => numbersHeard(text, 32).map((reading) => reading.join(","))

test("numbers are said in words", () => {
  assert.equal(numberPhrase(7), "seven")
  assert.equal(numberPhrase(15), "fifteen")
  assert.equal(numberPhrase(20), "twenty")
  assert.equal(numberPhrase(32), "thirty two")
  assert.deepEqual(numberVocabulary(32).length, 21)          // one to nineteen, twenty, thirty
})

test("numbers are heard, in every way they can be read", () => {
  assert.deepEqual(heard("eleven fifteen"), ["11,15"])
  assert.deepEqual(heard("twenty one"), ["21", "20,1"])
  assert.deepEqual(heard("twenty two eighteen"), ["22,18", "20,18", "20,2,18"])
  assert.deepEqual(heard("thirty two twenty seven"), ["32,27", "32,20,7", "30,27", "30,20,7", "30,2,27", "30,2,20,7"])
  assert.deepEqual(heard("thirty five"), ["30,5"])           // there is no square 35
})

test('"two" between numbers may be the word "to"', () => {
  assert.deepEqual(heard("eleven two fifteen"), ["11,15", "11,2,15"])
  assert.deepEqual(heard("nine two thirteen"), ["9,13", "9,2,13"])
  assert.deepEqual(heard("two six"), ["2,6"])                // first: it is the number
  assert.deepEqual(heard("six two"), ["6,2"])                // last: it is the number
})

test("anything that isn't a number gives nothing", () => {
  assert.deepEqual(heard("eleven banana"), [])
  assert.deepEqual(heard(""), [])
  assert.deepEqual(heard("fifty"), [])
})

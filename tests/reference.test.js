const {test} = require('node:test')
const assert = require('node:assert/strict')
const Board = require('..')

// The rules once more, as plainly as possible and sharing no code with the
// library: positions are arrays of rows, chains are found by flood fill.

function getChain(map, [x, y]) {
  let sign = map[y][x]
  let chain = []
  let liberties = new Set()
  let seen = new Set([`${x},${y}`])
  let queue = [[x, y]]

  while (queue.length > 0) {
    let [x, y] = queue.pop()
    chain.push([x, y])

    for (let [i, j] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      if (map[j] == null || map[j][i] == null) continue
      if (map[j][i] === 0) liberties.add(`${i},${j}`)
      if (map[j][i] !== sign || seen.has(`${i},${j}`)) continue

      seen.add(`${i},${j}`)
      queue.push([i, j])
    }
  }

  return {chain, liberties: [...liberties].sort()}
}

// Returns the position after the move and the number of stones each side
// lost. The vertex has to be empty.
function play(map, sign, [x, y]) {
  map = map.map((row) => [...row])
  map[y][x] = sign

  let lost = {[sign]: 0, [-sign]: 0}

  for (let color of [-sign, sign]) {
    // The opponent's stones first; the own ones only if nothing was captured
    if (color === sign && lost[-sign] > 0) break

    for (let j = 0; j < map.length; j++) {
      for (let i = 0; i < map[j].length; i++) {
        if (map[j][i] !== color) continue

        let {chain, liberties} = getChain(map, [i, j])
        if (liberties.length > 0) continue

        for (let [k, l] of chain) map[l][k] = 0
        lost[color] += chain.length
      }
    }
  }

  return {map, lost}
}

test('moves, captures, liberties and kos should agree with a naive reference', () => {
  let seed = 20
  let random = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n
  let kos = 0
  let suicides = 0
  let captures = 0

  for (let game = 0; game < 30; game++) {
    let [width, height] = [1 + random(7), 1 + random(7)]
    let board = Board.fromDimensions(width, height)
    // The position before the last stone was played, and who played it. A
    // pass leaves both alone, as it is the same as clone() for the library.
    let previousMap = null
    let previousSign = 0
    let sign = 1

    for (let turn = 0; turn < 60; turn++) {
      let map = board.signMap.map((row) => [...row])
      let legal = []

      for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) {
          let vertex = [x, y]
          let label = `game ${game}, turn ${turn}, ${sign} at ${vertex}`
          let analysis = board.analyzeMove(sign, vertex)

          if (map[y][x] !== 0) {
            let {chain, liberties} = getChain(map, vertex)

            assert.equal(analysis.overwrite, true, label)
            assert.deepEqual(board.getChain(vertex).sort(), chain.sort(), label)
            assert.deepEqual(
              board
                .getLiberties(vertex)
                .map((v) => v.join())
                .sort(),
              liberties,
              label,
            )
            assert.equal(board.hasLiberties(vertex), true, label)

            continue
          }

          let expected = play(map, sign, vertex)
          let move = board.makeMove(sign, vertex)
          let suicide = expected.lost[sign] > 0
          let ko =
            sign === -previousSign &&
            JSON.stringify(expected.map) === JSON.stringify(previousMap)

          assert.deepEqual(move.signMap, expected.map, label)
          assert.equal(
            move.getCaptures(sign) - board.getCaptures(sign),
            expected.lost[-sign],
            label,
          )
          assert.equal(
            move.getCaptures(-sign) - board.getCaptures(-sign),
            expected.lost[sign],
            label,
          )
          assert.deepEqual(
            analysis,
            {
              pass: false,
              overwrite: false,
              capturing: expected.lost[-sign] > 0,
              suicide,
              ko,
            },
            label,
          )
          assert.equal(move.isValid(), true, label)

          for (let [option, prevented] of [
            ['preventSuicide', suicide],
            ['preventKo', ko],
            ['preventOverwrite', false],
          ]) {
            let makeMove = () => board.makeMove(sign, vertex, {[option]: true})

            if (prevented) assert.throws(makeMove, label)
            else assert.deepEqual(makeMove().signMap, expected.map, label)
          }

          if (ko) kos++
          if (suicide) suicides++
          if (!ko && !suicide) legal.push(vertex)
        }
      }

      assert.deepEqual(board.signMap, map)

      if (legal.length === 0 || random(15) === 0) {
        board = board.makeMove(sign, [-1, -1])
      } else {
        let vertex = legal[random(legal.length)]

        previousMap = map
        previousSign = sign
        captures -= board.getCaptures(sign)
        board = board.makeMove(sign, vertex)
        captures += board.getCaptures(sign)
      }

      sign = -sign
    }
  }

  // Make sure the games got somewhere
  assert.ok(kos > 20, `${kos} kos`)
  assert.ok(suicides > 500, `${suicides} suicides`)
  assert.ok(captures > 500, `${captures} captures`)
})

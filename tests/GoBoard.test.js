const {describe, it, test} = require('node:test')
const assert = require('node:assert/strict')
const Board = require('..')
const data = require('./data')

test('constructor', () => {
  let board = new Board([
    [0, 0, 0],
    [0, 0, 0],
  ])

  assert.equal(board.width, 3)
  assert.equal(board.height, 2)

  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      assert.equal(board.get([x, y]), 0)
    }
  }

  assert.equal(board.getCaptures(1), 0)
  assert.equal(board.getCaptures(-1), 0)

  assert.throws(
    () =>
      new Board([
        [0, 0, 0],
        [0, 0],
        [0, 0, 0],
      ]),
  )
})

test('get should return null for a vertex that is not on the board', () => {
  let board = Board.fromDimensions(9).set([0, 0], 1).set([8, 8], -1)

  assert.equal(board.get([0, 0]), 1)
  assert.equal(board.get([8, 8]), -1)
  assert.equal(board.get([4, 4]), 0)

  for (let vertex of [
    [-1, 0],
    [9, 0],
    [0, -1],
    [0, 9],
    [-1, -1],
    [0.5, 0],
    [0, 0.5],
  ]) {
    assert.equal(board.get(vertex), null, JSON.stringify(vertex))
  }
})

test('fromDimensions', () => {
  let board = Board.fromDimensions(5, 4)

  assert.equal(board.width, 5)
  assert.equal(board.height, 4)
})

test('fromDimensions should use the width as the default height', () => {
  let board = Board.fromDimensions(7)

  assert.equal(board.width, 7)
  assert.equal(board.height, 7)
  assert.equal(board.isEmpty(), true)
  assert.equal(Board.fromDimensions(0).height, 0)
})

test('fromDimensions should reject dimensions that are not whole numbers', () => {
  for (let args of [
    ['19'],
    [19, '9'],
    [19.5],
    [19, 9.5],
    [-5],
    [9, -1],
    [NaN],
    [Infinity],
    [],
  ]) {
    assert.throws(
      () => Board.fromDimensions(...args),
      {name: 'RangeError', message: /non-negative integers/},
      JSON.stringify(args),
    )
  }
})

describe('has', () => {
  it('should return true when vertex is on board', () => {
    let board = Board.fromDimensions(19)
    assert.ok(board.has([0, 0]))
    assert.ok(board.has([13, 18]))
    assert.ok(board.has([5, 4]))
  })

  it('should return false when vertex is not on board', () => {
    let board = Board.fromDimensions(19)
    assert.ok(!board.has([-1, -1]))
    assert.ok(!board.has([5, -1]))
    assert.ok(!board.has([board.width, 0]))
    assert.ok(!board.has([board.width, board.height]))
  })
})

test('clear', () => {
  let board = Board.fromDimensions(9, 9)
  board.set([0, 0], 1).set([1, 1], -1).set([3, 5], 1)
  board.clear()

  assert.deepEqual(board.signMap, Board.fromDimensions(9, 9).signMap)
})

test('clear should forget the ko', () => {
  let board = new Board([
    [0, 1, -1, 0],
    [1, 0, 1, -1],
    [0, 1, -1, 0],
  ]).makeMove(-1, [1, 1])

  assert.equal(board.analyzeMove(1, [2, 1]).ko, true)

  board.clear()

  assert.equal(board.analyzeMove(1, [2, 1]).ko, false)
  assert.equal(board.makeMove(1, [2, 1], {preventKo: true}).get([2, 1]), 1)
})

describe('makeMove', () => {
  it('should not mutate board', () => {
    let board = Board.fromDimensions(19)
    board.makeMove(1, [5, 5])

    assert.deepEqual(board.signMap, Board.fromDimensions(19).signMap)
  })

  it('should make a move', () => {
    let board = Board.fromDimensions(19)
    let move = board.makeMove(1, [5, 5])
    board.set([5, 5], 1)

    assert.deepEqual(board.signMap, move.signMap)
  })

  it('should take any positive number for black and any negative one for white', () => {
    let board = Board.fromDimensions(3)

    assert.equal(board.makeMove(3, [0, 0]).get([0, 0]), 1)
    assert.equal(board.makeMove(-0.5, [0, 0]).get([0, 0]), -1)
  })

  it('should remove captured stones', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
    ]
    let white = [
      [1, 1],
      [2, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let move = board.makeMove(1, [3, 1])

    assert.equal(move.get([3, 1]), 1)
    black.forEach((x) => assert.equal(move.get(x), 1))
    white.forEach((x) => assert.equal(move.get(x), 0))

    // Edge capture

    board = Board.fromDimensions(19)
    board.set([0, 1], 1).set([0, 0], -1)
    move = board.makeMove(1, [1, 0])

    assert.equal(move.get([0, 0]), 0)
    assert.equal(move.get([1, 0]), 1)
    assert.equal(move.get([0, 1]), 1)
  })

  it('should count captures correctly', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
    ]
    let white = [
      [1, 1],
      [2, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let move = board.makeMove(1, [3, 1])
    assert.equal(move.getCaptures(-1), 0)
    assert.equal(move.getCaptures(1), white.length)

    board = Board.fromDimensions(19)
    board.set([0, 1], 1).set([0, 0], -1)

    move = board.makeMove(1, [1, 0])

    assert.equal(move.getCaptures(-1), 0)
    assert.equal(move.getCaptures(1), 1)
  })

  it('should handle suicide correctly', () => {
    let board = Board.fromDimensions(19)
    ;[
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 1],
    ].forEach((x) => board.set(x, 1))
    ;[[1, 1]].forEach((x) => board.set(x, -1))
    let move = board.makeMove(-1, [2, 1])

    assert.equal(move.get([1, 1]), 0)
    assert.equal(move.get([2, 1]), 0)
    assert.equal(move.get([3, 1]), 1)
    assert.equal(move.get([1, 2]), 1)
  })

  it('should prevent suicide if desired', () => {
    let board = Board.fromDimensions(19)
    ;[
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 1],
    ].forEach((x) => board.set(x, 1))
    ;[[1, 1]].forEach((x) => board.set(x, -1))

    assert.throws(() => board.makeMove(-1, [2, 1], {preventSuicide: true}))
  })

  it('should handle stone overwrites correctly', () => {
    let board = Board.fromDimensions(19)
    ;[
      [10, 9],
      [10, 10],
      [10, 11],
    ].forEach((x) => board.set(x, 1))
    ;[
      [10, 8],
      [9, 9],
      [11, 9],
    ].forEach((x) => board.set(x, -1))
    let move = board.makeMove(-1, [10, 10])

    assert.equal(move.get([10, 10]), -1)
    assert.equal(move.get([10, 9]), 0)
    assert.equal(move.get([10, 11]), 1)
  })

  it('should prevent stone overwrites if desired', () => {
    let board = Board.fromDimensions(19)
    ;[
      [10, 9],
      [10, 10],
      [10, 11],
    ].forEach((x) => board.set(x, 1))
    ;[
      [10, 8],
      [9, 9],
      [11, 9],
    ].forEach((x) => board.set(x, -1))

    assert.throws(() => board.makeMove(-1, [10, 10], {preventOverwrite: true}))
  })

  it('should make a pass', () => {
    let board = Board.fromDimensions(19)
    assert.deepEqual(board.makeMove(1, [-1, -1]).signMap, board.signMap)
    assert.deepEqual(board.makeMove(0, [1, 1]).signMap, board.signMap)

    board.set([1, 1], -1)
    assert.deepEqual(board.makeMove(1, [-1, -1]).signMap, board.signMap)
    assert.deepEqual(board.makeMove(0, [1, 1]).signMap, board.signMap)
  })

  it('should prevent ko if desired', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
    ]
    let white = [
      [2, 0],
      [2, 2],
      [3, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let move = board.makeMove(-1, [1, 1])
    assert.throws(() => move.makeMove(1, [2, 1], {preventKo: true}))
  })
})

describe('analyzeMove', () => {
  it('should detect passes', () => {
    let board = Board.fromDimensions(19)
    let analysis = board.analyzeMove(1, [19, 19])

    assert.deepEqual(analysis, {
      pass: true,
      overwrite: false,
      capturing: false,
      suicide: false,
      ko: false,
    })

    analysis = board.analyzeMove(0, [5, 5])

    assert.deepEqual(analysis, {
      pass: true,
      overwrite: false,
      capturing: false,
      suicide: false,
      ko: false,
    })

    // [-1, -1] is how a pass is usually written
    for (let sign of [-1, 0, 1]) {
      assert.deepEqual(board.analyzeMove(sign, [-1, -1]), {
        pass: true,
        overwrite: false,
        capturing: false,
        suicide: false,
        ko: false,
      })
    }
  })

  it('should detect overwrites', () => {
    let board = Board.fromDimensions(19)
    board.set([5, 5], -1)
    let analysis = board.analyzeMove(1, [5, 5])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: true,
      capturing: false,
      suicide: false,
      ko: false,
    })

    assert.equal(board.analyzeMove(0, [5, 5]).overwrite, false)

    analysis = board.analyzeMove(1, [5, 6])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: false,
      capturing: false,
      suicide: false,
      ko: false,
    })
  })

  it('should detect captures', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
    ]
    let white = [
      [1, 1],
      [2, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let analysis = board.analyzeMove(1, [3, 1])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: false,
      capturing: true,
      suicide: false,
      ko: false,
    })

    // Edge capture

    board = Board.fromDimensions(19)
    board.set([0, 1], 1).set([0, 0], -1)
    analysis = board.analyzeMove(1, [1, 0])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: false,
      capturing: true,
      suicide: false,
      ko: false,
    })
  })

  it('should detect kos', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
    ]
    let white = [
      [2, 0],
      [2, 2],
      [3, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let analysis = board.analyzeMove(-1, [1, 1])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: false,
      capturing: true,
      suicide: false,
      ko: false,
    })

    let move = board.makeMove(-1, [1, 1])
    analysis = move.analyzeMove(1, [2, 1])

    assert.deepEqual(analysis, {
      pass: false,
      overwrite: false,
      capturing: true,
      suicide: false,
      ko: true,
    })
  })

  it('should treat any positive or negative sign like 1 or -1', () => {
    let board = Board.fromDimensions(19)
    let black = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
    ]
    let white = [
      [2, 0],
      [2, 2],
      [3, 1],
    ]

    black.forEach((x) => board.set(x, 1))
    white.forEach((x) => board.set(x, -1))

    let move = board.makeMove(-1, [1, 1])

    assert.equal(board.analyzeMove(-2, [1, 1]).capturing, true)
    assert.deepEqual(move.analyzeMove(3, [2, 1]), move.analyzeMove(1, [2, 1]))
    assert.equal(move.analyzeMove(3, [2, 1]).ko, true)

    let eye = new Board([
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0],
    ])

    assert.equal(eye.analyzeMove(-0.5, [1, 1]).suicide, true)
    assert.equal(eye.analyzeMove(0.5, [1, 1]).suicide, false)
  })

  it('should not write to the board', () => {
    let signMap = [
      [0, -1, 0],
      [-1, 0, -1],
      [0, -1, 0],
    ].map((row) => Object.freeze(row))
    let board = new Board(Object.freeze(signMap))

    assert.deepEqual(board.analyzeMove(1, [1, 1]), {
      pass: false,
      overwrite: false,
      capturing: false,
      suicide: true,
      ko: false,
    })

    assert.equal(board.analyzeMove(-1, [1, 1]).suicide, false)
    assert.equal(board.analyzeMove(1, [0, 0]).suicide, true)
    assert.equal(board.analyzeMove(1, [1, 0]).overwrite, true)
  })
})

test('isSquare', () => {
  let board = Board.fromDimensions(15, 16)
  assert.ok(!board.isSquare())

  board = data.board
  assert.ok(board.isSquare())
})

test('isEmpty', () => {
  let board = Board.fromDimensions(15, 16)
  assert.ok(board.isEmpty())

  board = data.board
  assert.ok(!board.isEmpty())
})

describe('isValid', () => {
  it('should return true for valid board arrangements', () => {
    let board = Board.fromDimensions(19)
    assert.ok(board.isValid())

    board.set([1, 1], 1).set([1, 2], -1)
    assert.ok(board.isValid())
  })

  it('should return false for non-valid board arrangements', () => {
    let board = Board.fromDimensions(19)
    ;[
      [1, 0],
      [0, 1],
    ].forEach((x) => board.set(x, 1))
    ;[[0, 0]].forEach((x) => board.set(x, -1))
    assert.ok(!board.isValid())

    board = Board.fromDimensions(19)
    ;[
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 1],
    ].forEach((x) => board.set(x, 1))
    ;[
      [1, 1],
      [2, 1],
    ].forEach((x) => board.set(x, -1))
    assert.ok(!board.isValid())
  })
})

test('getDistance', () => {
  let board = Board.fromDimensions(19)
  assert.equal(board.getDistance([1, 2], [8, 4]), 9)
  assert.equal(board.getDistance([-1, -2], [8, 4]), 15)
})

describe('getNeighbors', () => {
  it('should return neighbors for vertices in the middle', () => {
    let board = Board.fromDimensions(19)
    assert.deepEqual(board.getNeighbors([1, 1]), [
      [0, 1],
      [2, 1],
      [1, 0],
      [1, 2],
    ])
  })

  it('should return neighbors for vertices on the side', () => {
    let board = Board.fromDimensions(19)
    assert.deepEqual(board.getNeighbors([1, 0]), [
      [0, 0],
      [2, 0],
      [1, 1],
    ])
  })

  it('should return neighbors for vertices in the corner', () => {
    let board = Board.fromDimensions(19)
    assert.deepEqual(board.getNeighbors([0, 0]), [
      [1, 0],
      [0, 1],
    ])
  })

  it('should return empty list for vertices not on board', () => {
    let board = Board.fromDimensions(19)
    assert.deepEqual(board.getNeighbors([-1, -1]), [])
    // Even if the vertex is next to the board
    assert.deepEqual(board.getNeighbors([-1, 0]), [])
    assert.deepEqual(board.getNeighbors([5, board.height]), [])
  })
})

describe('getConnectedComponent', () => {
  it('should be able to return the chain of a vertex', () => {
    let board = Board.fromDimensions(19)
    ;[
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
    ].forEach((x) => board.set(x, 1))
    ;[
      [1, 1],
      [2, 1],
    ].forEach((x) => board.set(x, -1))

    assert.deepEqual(
      board.getConnectedComponent([1, 1], (v) => board.get(v) === -1).sort(),
      [
        [1, 1],
        [2, 1],
      ],
    )
  })

  it('should be able to return the stone connected component of a vertex', () => {
    let board = Board.fromDimensions(19)
    ;[
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
    ].forEach((x) => board.set(x, 1))
    ;[
      [1, 1],
      [2, 1],
    ].forEach((x) => board.set(x, -1))

    assert.deepEqual(
      board.getConnectedComponent([1, 1], (v) => board.get(v) !== 0).sort(),
      [
        [0, 1],
        [1, 0],
        [1, 1],
        [1, 2],
        [2, 0],
        [2, 1],
        [2, 2],
      ],
    )
  })
})

test('getRelatedChains', () => {
  assert.deepEqual(data.board.getRelatedChains([0, 0]), [])
  assert.deepEqual(
    data.board.getRelatedChains([3, 0]).sort(),
    [
      [3, 0],
      [2, 1],
      [4, 1],
      [4, 0],
      [5, 0],
      [4, 2],
      [3, 2],
      [2, 2],
      [4, 3],
      [5, 3],
      [4, 4],
      [2, 5],
      [5, 5],
      [6, 5],
      [6, 4],
      [4, 6],
      [3, 6],
      [2, 7],
      [2, 8],
      [2, 9],
      [2, 10],
      [1, 10],
      [0, 10],
      [0, 11],
      [3, 10],
      [2, 11],
      [4, 11],
      [5, 11],
      [6, 11],
      [7, 11],
      [8, 11],
      [9, 11],
      [9, 10],
      [7, 10],
      [7, 9],
      [6, 9],
      [5, 9],
      [8, 9],
      [8, 8],
      [7, 7],
      [8, 7],
      [8, 12],
      [8, 13],
      [8, 14],
      [9, 14],
      [10, 15],
      [9, 15],
      [8, 16],
      [7, 17],
      [7, 18],
      [6, 18],
      [5, 18],
      [4, 18],
      [4, 17],
      [8, 18],
      [10, 18],
      [11, 18],
      [10, 17],
      [9, 17],
      [10, 16],
      [11, 16],
      [4, 12],
      [3, 8],
    ].sort(),
  )
})

describe('(has|get)Liberties', () => {
  it('should return the liberties of the chain of the given vertex', () => {
    let board = Board.fromDimensions(19)
    ;[
      [1, 1],
      [2, 1],
    ].forEach((x) => board.set(x, -1))

    assert.deepEqual(board.getLiberties([1, 1]).sort(), [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 1],
    ])
    assert.ok(board.hasLiberties([1, 1]))
    assert.deepEqual(board.getLiberties([1, 2]), [])
    assert.ok(!board.hasLiberties([1, 2]))
  })

  it('should return empty list for a vertex not on the board', () => {
    let board = Board.fromDimensions(19)

    assert.deepEqual(board.getLiberties([-1, -1]), [])
    assert.ok(!board.hasLiberties([-1, -1]))
  })
})

test('clone', () => {
  let board = Board.fromDimensions(19)
  ;[
    [0, 1],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ].forEach((x) => board.set(x, 1))
  ;[
    [1, 1],
    [2, 1],
  ].forEach((x) => board.set(x, -1))
  let clone = board.clone()

  assert.notEqual(board.signMap, clone.signMap)
  assert.deepEqual(board.signMap, clone.signMap)
})

test('clone should carry the captures and the ko, and be independent', () => {
  let board = new Board([
    [0, 1, -1, 0],
    [1, 0, 1, -1],
    [0, 1, -1, 0],
  ])
    .makeMove(-1, [1, 1])
    .setCaptures(1, 3)
  let clone = board.clone()

  assert.equal(clone.getCaptures(-1), 1)
  assert.equal(clone.getCaptures(1), 3)
  assert.equal(clone.analyzeMove(1, [2, 1]).ko, true)

  clone.setCaptures(-1, (x) => x + 4).set([3, 0], 1)

  assert.equal(clone.getCaptures(-1), 5)
  assert.equal(board.getCaptures(-1), 1)
  assert.equal(board.get([3, 0]), 0)
})

test('getCaptures and setCaptures should ignore signs that are no player', () => {
  let board = Board.fromDimensions(3)

  assert.equal(board.getCaptures(0), null)
  assert.equal(board.setCaptures(0, 5), board)
  assert.equal(board.getCaptures(1), 0)
  assert.equal(board.getCaptures(-1), 0)
})

test('a board without points', () => {
  let board = new Board()

  assert.equal(board.width, 0)
  assert.equal(board.height, 0)
  assert.equal(board.isEmpty(), true)
  assert.equal(board.isValid(), true)
  assert.equal(board.has([0, 0]), false)
  assert.deepEqual(board.getNeighbors([0, 0]), [])
  assert.deepEqual(board.getHandicapPlacement(9), [])
  assert.deepEqual(board.makeMove(1, [0, 0]).signMap, [])
})

test('diff', () => {
  let board1 = Board.fromDimensions(9, 9)
  let board2 = board1.makeMove(1, [3, 3]).set([4, 4], 1).set([3, 4], 1)

  assert.deepEqual(board1.diff(board2), board2.diff(board1))
  assert.deepEqual(board1.diff(board2).sort(), [
    [3, 3],
    [3, 4],
    [4, 4],
  ])

  let board3 = Board.fromDimensions(8, 9)

  assert.equal(board1.diff(board3), board3.diff(board1))
  assert.equal(board1.diff(board3), null)
})

test('stringifyVertex', () => {
  assert.equal(data.board.stringifyVertex([3, 3]), 'D16')
  assert.equal(data.board.stringifyVertex([16, 14]), 'R5')
  assert.equal(data.board.stringifyVertex([-1, 14]), '')
  assert.equal(data.board.stringifyVertex([0, 19]), '')
})

test('stringifyVertex should return an empty string where there is no letter', () => {
  let board = Board.fromDimensions(30)

  assert.equal(board.stringifyVertex([24, 0]), 'Z30')
  assert.equal(board.stringifyVertex([25, 0]), '')
  assert.equal(board.stringifyVertex([29, 29]), '')
  assert.equal(board.stringifyVertex([3.5, 3]), '')
  assert.equal(board.stringifyVertex([3, 3.5]), '')
})

test('parseVertex', () => {
  assert.deepEqual(data.board.parseVertex('d16'), [3, 3])
  assert.deepEqual(data.board.parseVertex('R5'), [16, 14])
  assert.deepEqual(data.board.parseVertex('R'), [-1, -1])
  assert.deepEqual(data.board.parseVertex('Z3'), [-1, -1])
  assert.deepEqual(data.board.parseVertex('pass'), [-1, -1])
  assert.deepEqual(data.board.parseVertex(''), [-1, -1])
})

test('parseVertex should only accept a letter followed by a number', () => {
  let board = data.board

  for (let coord of [
    'A1.5',
    'A1e1',
    'A 5',
    'A+5',
    'A-5',
    'A0x5',
    'AA5',
    'I5',
    'A0',
    'A20',
    'A',
    '5',
    '',
    'pass',
  ]) {
    assert.deepEqual(board.parseVertex(coord), [-1, -1], coord)
  }

  assert.deepEqual(board.parseVertex('A05'), [0, 14])
  assert.deepEqual(board.parseVertex(' t19\r\n'), [18, 0])

  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      assert.deepEqual(board.parseVertex(board.stringifyVertex([x, y])), [x, y])
    }
  }
})

describe('getHandicapPlacement', () => {
  let names = (board, vertices) =>
    vertices.map((v) => board.stringifyVertex(v)).join(' ')

  it('should place the stones of a 19x19 board in the usual order', () => {
    let board = Board.fromDimensions(19)
    let expected = [
      '',
      '',
      'D4 Q16',
      'D4 Q16 Q4',
      'D4 Q16 Q4 D16',
      'D4 Q16 Q4 D16 K10',
      'D4 Q16 Q4 D16 D10 Q10',
      'D4 Q16 Q4 D16 D10 Q10 K10',
      'D4 Q16 Q4 D16 D10 Q10 K16 K4',
      'D4 Q16 Q4 D16 D10 Q10 K16 K4 K10',
      'D4 Q16 Q4 D16 D10 Q10 K16 K4 K10',
    ]

    for (let count = 0; count < expected.length; count++) {
      assert.equal(
        names(board, board.getHandicapPlacement(count)),
        expected[count],
      )
    }
  })

  it('should swap the third and the fourth stone for tygem', () => {
    let board = Board.fromDimensions(19)
    let placement = (count) =>
      names(board, board.getHandicapPlacement(count, {tygem: true}))

    assert.equal(placement(2), 'D4 Q16')
    assert.equal(placement(3), 'D4 Q16 D16')
    assert.equal(placement(4), 'D4 Q16 D16 Q4')
    assert.equal(placement(9), 'D4 Q16 D16 Q4 D10 Q10 K16 K4 K10')
  })

  it('should use the star points of other board sizes', () => {
    let place = (width, height) => {
      let board = Board.fromDimensions(width, height)
      return names(board, board.getHandicapPlacement(9))
    }

    assert.equal(place(13, 13), 'D4 K10 K4 D10 D7 K7 G10 G4 G7')
    assert.equal(place(9, 9), 'C3 G7 G3 C7 C5 G5 E7 E3 E5')
    assert.equal(place(7, 7), 'C3 E5 E3 C5')
    assert.equal(place(9, 7), 'C3 G5 G3 C5 E5 E3')
    assert.equal(place(8, 9), 'C3 F7 F3 C7 C5 F5')
    assert.equal(place(13, 9), 'D3 K7 K3 D7 D5 K5 G7 G3 G5')
  })

  it('should return empty array for small boards', () => {
    assert.deepEqual(Board.fromDimensions(6, 19).getHandicapPlacement(9), [])
    assert.deepEqual(Board.fromDimensions(6, 6).getHandicapPlacement(9), [])
  })

  it('should not return tengen for even dimensions', () => {
    let square = Board.fromDimensions(8, 8).getHandicapPlacement(9)
    let portrait = Board.fromDimensions(8, 11).getHandicapPlacement(9)
    let landscape = Board.fromDimensions(11, 8).getHandicapPlacement(9)

    assert.ok(!square.some((v) => v[0] === 4 && v[1] === 4))
    assert.ok(!portrait.some((v) => v[0] === 4 && v[1] === 5))
    assert.ok(!landscape.some((v) => v[0] === 5 && v[1] === 4))
  })

  it('should return tengen for odd dimensions', () => {
    let square = Board.fromDimensions(9, 9).getHandicapPlacement(9)
    let portrait = Board.fromDimensions(9, 11).getHandicapPlacement(9)
    let landscape = Board.fromDimensions(11, 9).getHandicapPlacement(9)

    assert.ok(square.some((v) => v[0] === 4 && v[1] === 4))
    assert.ok(portrait.some((v) => v[0] === 4 && v[1] === 5))
    assert.ok(landscape.some((v) => v[0] === 5 && v[1] === 4))
  })
})

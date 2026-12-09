# @sabaki/go-board [![CI](https://github.com/SabakiHQ/go-board/actions/workflows/ci.yml/badge.svg)](https://github.com/SabakiHQ/go-board/actions/workflows/ci.yml)

A Go board data type.

## Installation

Use npm to install:

```
$ npm install @sabaki/go-board
```

## Usage

```js
const Board = require('@sabaki/go-board')

let board = new Board([
  [0, 0, 0, -1, -1, -1, 1, 0, 1, 1, -1, -1, 0, -1, 0, -1, -1, 1, 0],
  [0, 0, -1, 0, -1, 1, 1, 1, 0, 1, -1, 0, -1, -1, -1, -1, 1, 1, 0],
  [0, 0, -1, -1, -1, 1, 1, 0, 0, 1, 1, -1, -1, 1, -1, 1, 0, 1, 0],
  [0, 0, 0, 0, -1, -1, 1, 0, 1, -1, 1, 1, 1, 1, 1, 0, 1, 0, 0],
  [0, 0, 0, 0, -1, 0, -1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0],
  [0, 0, -1, 0, 0, -1, -1, 1, 0, -1, -1, 1, -1, -1, 0, 1, 0, 0, 1],
  [0, 0, 0, -1, -1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, 1, 1, 1],
  [0, 0, -1, 1, 1, 0, 1, -1, -1, 1, 0, 1, -1, 0, 1, -1, -1, -1, 1],
  [0, 0, -1, -1, 1, 1, 1, 0, -1, 1, -1, -1, 0, -1, -1, 1, 1, 1, 1],
  [0, 0, -1, 1, 1, -1, -1, -1, -1, 1, 1, 1, -1, -1, -1, -1, 1, -1, -1],
  [-1, -1, -1, -1, 1, 1, 1, -1, 0, -1, 1, -1, -1, 0, -1, 1, 1, -1, 0],
  [-1, 1, -1, 0, -1, -1, -1, -1, -1, -1, 1, -1, 0, -1, -1, 1, -1, 0, -1],
  [1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 0, 1, -1, 0, -1, 1, -1, -1, 0],
  [0, 1, -1, 1, 1, -1, -1, 1, -1, 1, 1, 1, -1, 1, -1, 1, 1, -1, 1],
  [0, 0, -1, 1, 0, 0, 1, 1, -1, -1, 0, 1, -1, 1, -1, 1, -1, 0, -1],
  [0, 0, 1, 0, 1, 0, 1, 1, 1, -1, -1, 1, -1, -1, 1, -1, -1, -1, 0],
  [0, 0, 0, 0, 1, 1, 0, 1, -1, 0, -1, -1, 1, 1, 1, 1, -1, -1, -1],
  [0, 0, 1, 1, -1, 1, 1, -1, 0, -1, -1, 1, 1, 1, 1, 0, 1, -1, 1],
  [0, 0, 0, 1, -1, -1, -1, -1, -1, 0, -1, -1, 1, 1, 0, 1, 1, 1, 0],
])

let move = board.makeMove(1, [9, 4])
```

The package comes with type definitions. In TypeScript, write
`import Board = require('@sabaki/go-board')`, or
`import Board from '@sabaki/go-board'` if your project is an ES module or uses
`esModuleInterop`. The types `Vertex`, `Sign` and `SignMap` can be imported by
name.

## Scoring

A board only knows where the stones are; which of them are dead and who owns
which point is a question for the players or for an engine. For a rough
automatic count, [`@sabaki/deadstones`](https://github.com/SabakiHQ/deadstones)
can guess the dead stones and
[`@sabaki/influence`](https://github.com/SabakiHQ/influence) can tell the areas
apart:

```js
const deadstones = require('@sabaki/deadstones')
const influence = require('@sabaki/influence')

async function getAreaScore(board) {
  // Take the stones that are dead off the board
  let dead = await deadstones.guess(board.signMap, {finished: true})
  let finished = board.clone()
  for (let vertex of dead) finished.set(vertex, 0)

  // 1 where a point is Black's stone or territory, -1 for White's
  let areaMap = influence.areaMap(finished.signMap)
  let count = (sign) => areaMap.flat().filter((x) => x === sign).length

  return count(1) - count(-1)
}
```

## API

### Sign Map

The board arrangement is represented by an array of arrays. Each of those
subarrays represent one row, all containing the same number of integers. `-1`
denotes a white stone, `1` a black stone, and `0` represents an empty vertex.

#### Example

```js
;[
  [0, 0, 1, 0, -1, -1, 1, 0, 0],
  [1, 0, 1, -1, -1, 1, 1, 1, 0],
  [0, 0, 1, -1, 0, 1, -1, -1, 0],
  [1, 1, 1, -1, -1, -1, 1, -1, 0],
  [1, -1, 1, 1, -1, 1, 1, 1, 0],
  [-1, -1, -1, -1, -1, 1, 0, 0, 0],
  [0, -1, -1, 0, -1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, -1, -1, -1, 1],
  [0, 0, 0, 0, 0, 0, 0, -1, 0],
]
```

### Vertex

Board positions are represented by a vertex, i.e. an array of the form `[x, y]`
where `x` and `y` are non-negative integers, zero-based coordinates. `[0, 0]`
denotes the upper left position of the board.

---

### `class Board`

#### Constructors

##### `new Board([signMap])`

- `signMap` [`<SignMap>`](#sign-map) _(optional)_ - Default: `[]`

##### `Board.fromDimensions(width[, height])`

- `width` `<Integer>`
- `height` `<Integer>` _(optional)_ - Default: `width`

Returns a new `Board` instance with a [sign map](#sign-map) of the given
dimensions that is filled with `0`. Throws a `RangeError` if a dimension is not
a non-negative integer.

#### Properties

##### `board.signMap`

[`<SignMap>`](#sign-map) - The underlying sign map of the board.

##### `board.width`

`<Integer>` - The board width.

##### `board.height`

`<Integer>` - The board height.

#### Stone Arrangement Functions

##### `board.get(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns the sign at the given `vertex`, or `null` if it is not on the board.

##### `board.set(vertex, sign)`

- `vertex` [`<Vertex>`](#vertex)
- `sign` `<Integer>` - One of `-1`, `0`, or `1`

Sets the sign at the given `vertex`. No validity checks will be made. This
function mutates the board and returns `this` to enable chaining.

##### `board.has(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns a boolean whether the given `vertex` is valid or can be found on the
board.

##### `board.clear()`

Sets the sign of all vertices to `0` and forgets about a ko. The capture counts
stay as they are. This function mutates the board and returns `this` to enable
chaining.

##### `board.makeMove(sign, vertex[, options])`

- `sign` `<Integer>` - One of `-1`, `0`, or `1`; any other positive number
  counts as `1` and any other negative number as `-1`
- `vertex` [`<Vertex>`](#vertex)
- `options` `<Object>` _(optional)_
  - `preventOverwrite` `<Boolean>` - Default: `false`
  - `preventSuicide` `<Boolean>` - Default: `false`
  - `preventKo` `<Boolean>` - Default: `false`

Returns a new board instance that represents the board state after the player
who corresponds to the given `sign` makes a move at `vertex`. The capture count
will also be updated correctly. If `board` is [valid](#boardisvalid) then the
new returned board instance will also be valid. This function will not mutate
`board`. If `sign` is `0` or `vertex` not valid, this function will be
equivalent to [`clone()`](#boardclone).

If `preventOverwrite` is set to `true`, this function will throw an error if the
attempted move is on a vertex that is already occupied by a stone.

If `preventSuicide` is set to `true`, this function will throw an error if the
attempted move is a suicide.

If `preventKo` is set to `true`, this function will throw an error if the
attempted move repeats the position that led to `board`. A pass in between does
not change that, since it is equivalent to [`clone()`](#boardclone).

##### `board.analyzeMove(sign, vertex)`

- `sign` `<Integer>` - One of `-1`, `0`, or `1`
- `vertex` [`<Vertex>`](#vertex)

Analyzes the hypothetical move that the player who corresponds to the given
`sign` would make at `vertex`. Returns an object with the following keys with
boolean values:

- `pass` - Specifies if the move would be a pass (`sign` is `0` or `vertex` is
  not valid)
- `overwrite` - Specifies if the move would overwrite an occupied stone on the
  board
- `capturing` - Specifies if the move would capture some enemy stone
- `suicide` - Specifies if the move would end up in a suicide
- `ko` - Specifies if the move would repeat the position that led to `board`

#### Capture Count Functions

##### `board.getCaptures(sign)`

- `sign` `<Integer>` - One of `-1` or `1`

Returns the number of stones that the player, who corresponds to the given
`sign`, captured.

##### `board.setCaptures(sign, mutator)`

- `sign` `<Integer>` - One of `-1` or `1`
- `mutator` `<Function | Integer>`

If `mutator` is a function of the following form

```js
(prevCaptures: <Integer>) -> <Integer>
```

we will update the capture count of the player who corresponds to the given
`sign` according to the `mutator` function. If `mutator` is an integer, we will
directly set the capture count to `mutator` instead. This function mutates the
board and returns `this` to enable chaining.

#### Board Property Functions

##### `board.isSquare()`

Equivalent to `board.width === board.height`.

##### `board.isEmpty()`

Returns `true` if [`signMap`](#boardsignmap) contains `0` only, otherwise
`false`.

##### `board.isValid()`

Returns `true` if all [chains](#boardgetchainvertex) have at least one liberty,
otherwise `false`.

#### Topology Functions

##### `board.getDistance(vertex1, vertex2)`

- `vertex1` [`<Vertex>`](#vertex)
- `vertex2` [`<Vertex>`](#vertex)

Returns the [Manhattan distance](https://en.wikipedia.org/wiki/Taxicab_geometry)
between the given vertices.

##### `board.getNeighbors(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns an array of [vertices](#vertex) on the board that are exactly
[Manhattan distance](https://en.wikipedia.org/wiki/Taxicab_geometry) `1` away
from the given `vertex`. If `vertex` is not on the board itself, the array is
empty.

##### `board.getConnectedComponent(vertex, predicate)`

- `vertex` [`<Vertex>`](#vertex)
- `predicate` `<Function>`

`predicate` is a function of the following form:

```js
(vertex: <Vertex>) -> <Boolean>
```

Returns a list of [vertices](#vertex) that fulfill `predicate` and connect to
`vertex` through a string of vertices that all fulfill `predicate`. The list
starts with `vertex` itself, whether it fulfills `predicate` or not.

##### `board.getChain(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Equivalent to
`board.getConnectedComponent(vertex, v => board.get(v) === board.get(vertex))`.

##### `board.getRelatedChains(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns an array of [vertices](#vertex) of the same sign as `vertex` that belong
to the same enemy area as `vertex`.

##### `board.getLiberties(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns an array of [vertices](#vertex) that represents the liberties of the
chain that `vertex` belongs to.

##### `board.hasLiberties(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Equivalent to `board.getLiberties(vertex).length > 0`, but faster.

#### Helper Functions

##### `board.clone()`

Returns a new `Board` instance that is equivalent to `board`, but mutations to
either of them will not affect one another.

##### `board.diff(otherBoard)`

- `board` [`<Board>`](#class-board)

Returns an array of [vertices](#vertex) whose signs are not identical in `board`
and `otherBoard`. If `otherBoard` has different dimensions from `board`, this
will return `null`.

##### `board.stringifyVertex(vertex)`

- `vertex` [`<Vertex>`](#vertex)

Returns a string that represents the given `vertex`, such as `'D16'`. Columns
are named `A` to `Z` without `I`, rows are counted from the bottom. If `vertex`
is invalid, not on the board or beyond the 25th column, an empty string will be
returned.

##### `board.parseVertex(coord)`

- `coord` `<String>`

Returns a [vertex](#vertex) that the given `coord` represents. If `coord` is
invalid or not on the board, `[-1, -1]` will be returned.

##### `board.getHandicapPlacement(count[, options])`

- `count` `<Integer>`
- `options` `<Object>` _(optional)_
  - `tygem` `<Boolean>` - Default: `false`

Returns a list of [vertices](#vertex) that represent the positions of black
handicap stones. If `tygem` is set to `true`, the third stone goes to the upper
left instead of the lower right, like on Tygem.

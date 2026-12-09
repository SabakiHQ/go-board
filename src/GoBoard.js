const alpha = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'

function vertexEquals([x1, y1], [x2, y2]) {
  return x1 === x2 && y1 === y2
}

class GoBoard {
  constructor(signMap = []) {
    this.signMap = signMap
    this.height = signMap.length
    this.width = this.height === 0 ? 0 : signMap[0].length

    if (signMap.some((row) => row.length !== this.width)) {
      throw new Error('signMap is not well-formed')
    }

    this._players = [1, -1]
    this._captures = [0, 0]
    this._koInfo = {sign: 0, vertex: [-1, -1]}
  }

  get([x, y]) {
    let row = this.signMap[y]
    let sign = row != null ? row[x] : null

    return sign != null ? sign : null
  }

  set([x, y], sign) {
    if (this.has([x, y])) {
      this.signMap[y][x] = sign
    }

    return this
  }

  has([x, y]) {
    return 0 <= x && x < this.width && 0 <= y && y < this.height
  }

  clear() {
    this.signMap = this.signMap.map((row) => row.map((_) => 0))
    this._koInfo = {sign: 0, vertex: [-1, -1]}

    return this
  }

  makeMove(
    sign,
    vertex,
    {preventSuicide = false, preventOverwrite = false, preventKo = false} = {},
  ) {
    let move = this.clone()
    if (sign === 0 || !this.has(vertex)) return move

    if (preventOverwrite && !!this.get(vertex)) {
      throw new Error('Overwrite prevented')
    }

    sign = sign > 0 ? 1 : -1

    if (
      preventKo &&
      this._koInfo.sign === sign &&
      vertexEquals(this._koInfo.vertex, vertex)
    ) {
      throw new Error('Ko prevented')
    }

    move.set(vertex, sign)

    // Remove captured stones

    let neighbors = move.getNeighbors(vertex)
    let deadStones = []
    let deadNeighbors = neighbors.filter(
      (n) => move.get(n) === -sign && !move.hasLiberties(n),
    )

    for (let n of deadNeighbors) {
      if (move.get(n) === 0) continue

      for (let c of move.getChain(n)) {
        move.set(c, 0).setCaptures(sign, (x) => x + 1)
        deadStones.push(c)
      }
    }

    // Detect future ko

    let liberties = move.getLiberties(vertex)
    let hasKo =
      deadStones.length === 1 &&
      liberties.length === 1 &&
      vertexEquals(liberties[0], deadStones[0]) &&
      neighbors.every((n) => move.get(n) !== sign)

    move._koInfo = {
      sign: hasKo ? -sign : 0,
      vertex: hasKo ? deadStones[0] : [-1, -1],
    }

    // Detect suicide

    if (deadStones.length === 0 && liberties.length === 0) {
      if (preventSuicide) {
        throw new Error('Suicide prevented')
      }

      for (let c of move.getChain(vertex)) {
        move.set(c, 0).setCaptures(-sign, (x) => x + 1)
      }
    }

    return move
  }

  analyzeMove(sign, vertex) {
    let pass = sign === 0 || !this.has(vertex)
    if (!pass) sign = sign > 0 ? 1 : -1

    let overwrite = !pass && !!this.get(vertex)
    let ko =
      !pass &&
      this._koInfo.sign === sign &&
      vertexEquals(this._koInfo.vertex, vertex)

    let move = this.clone().set(vertex, sign)

    let capturing =
      !pass &&
      move
        .getNeighbors(vertex)
        .some((n) => move.get(n) === -sign && !move.hasLiberties(n))
    let suicide = !pass && !capturing && !move.hasLiberties(vertex)

    return {pass, overwrite, capturing, suicide, ko}
  }

  getCaptures(sign) {
    let index = this._players.indexOf(sign)
    if (index < 0) return null

    return this._captures[index]
  }

  setCaptures(sign, mutator) {
    let index = this._players.indexOf(sign)

    if (index >= 0) {
      this._captures[index] =
        typeof mutator === 'function' ? mutator(this._captures[index]) : mutator
    }

    return this
  }

  isSquare() {
    return this.width === this.height
  }

  isEmpty() {
    return this.signMap.every((row) => row.every((x) => !x))
  }

  isValid() {
    let liberties = {}

    for (let x = 0; x < this.width; x++) {
      for (let y = 0; y < this.height; y++) {
        let vertex = [x, y]
        if (this.get(vertex) === 0 || vertex in liberties) continue
        if (!this.hasLiberties(vertex)) return false

        this.getChain(vertex).forEach((v) => (liberties[v] = true))
      }
    }

    return true
  }

  getDistance([x1, y1], [x2, y2]) {
    return Math.abs(x2 - x1) + Math.abs(y2 - y1)
  }

  getNeighbors(vertex) {
    if (!this.has(vertex)) return []

    let [x, y] = vertex
    return [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ].filter((v) => this.has(v))
  }

  getConnectedComponent(vertex, predicate, result = null) {
    if (!this.has(vertex)) return []
    if (!result) result = [vertex]

    // Recursive depth-first search

    for (let v of this.getNeighbors(vertex)) {
      if (!predicate(v)) continue
      if (result.some((w) => vertexEquals(w, v))) continue

      result.push(v)
      this.getConnectedComponent(v, predicate, result)
    }

    return result
  }

  getChain(vertex) {
    let sign = this.get(vertex)
    return this.getConnectedComponent(vertex, (v) => this.get(v) === sign)
  }

  getRelatedChains(vertex) {
    if (!this.has(vertex) || this.get(vertex) === 0) return []

    let signs = [this.get(vertex), 0]
    let area = this.getConnectedComponent(vertex, (v) =>
      signs.includes(this.get(v)),
    )

    return area.filter((v) => this.get(v) === this.get(vertex))
  }

  getLiberties(vertex) {
    if (!this.has(vertex) || this.get(vertex) === 0) return []

    let chain = this.getChain(vertex)
    let liberties = []
    let added = {}

    for (let c of chain) {
      let freeNeighbors = this.getNeighbors(c).filter((n) => this.get(n) === 0)

      liberties.push(...freeNeighbors.filter((n) => !(n in added)))
      freeNeighbors.forEach((n) => (added[n] = true))
    }

    return liberties
  }

  hasLiberties(vertex, visited = {}) {
    let sign = this.get(vertex)
    if (!this.has(vertex) || sign === 0) return false

    if (vertex in visited) return false
    let neighbors = this.getNeighbors(vertex)

    if (neighbors.some((n) => this.get(n) === 0)) return true

    visited[vertex] = true

    return neighbors
      .filter((n) => this.get(n) === sign)
      .some((n) => this.hasLiberties(n, visited))
  }

  clone() {
    let result = new GoBoard(this.signMap.map((row) => [...row]))
      .setCaptures(1, this.getCaptures(1))
      .setCaptures(-1, this.getCaptures(-1))

    result._koInfo = this._koInfo

    return result
  }

  diff(board) {
    if (board.width !== this.width || board.height !== this.height) {
      return null
    }

    let result = []

    for (let x = 0; x < this.width; x++) {
      for (let y = 0; y < this.height; y++) {
        let sign = board.get([x, y])
        if (this.get([x, y]) === sign) continue

        result.push([x, y])
      }
    }

    return result
  }

  stringifyVertex(vertex) {
    let [x, y] = vertex
    if (!this.has(vertex) || alpha[x] == null || !Number.isInteger(y)) return ''

    return alpha[x] + (this.height - y)
  }

  parseVertex(coord) {
    let match = coord.trim().match(/^([a-z])(\d+)$/i)
    if (match == null) return [-1, -1]

    let x = alpha.indexOf(match[1].toUpperCase())
    let y = this.height - +match[2]
    let v = [x, y]

    return this.has(v) ? v : [-1, -1]
  }

  getHandicapPlacement(count, {tygem = false} = {}) {
    if (Math.min(this.width, this.height) <= 6 || count < 2) return []

    let [nearX, nearY] = [this.width, this.height].map((x) => (x >= 13 ? 3 : 2))
    let [farX, farY] = [this.width - nearX - 1, this.height - nearY - 1]
    let [middleX, middleY] = [this.width, this.height].map((x) => (x - 1) / 2)

    let result = !tygem
      ? [
          [nearX, farY],
          [farX, nearY],
          [farX, farY],
          [nearX, nearY],
        ]
      : [
          [nearX, farY],
          [farX, nearY],
          [nearX, nearY],
          [farX, farY],
        ]

    if (
      this.width % 2 !== 0 &&
      this.height % 2 !== 0 &&
      this.width !== 7 &&
      this.height !== 7
    ) {
      if (count === 5) result.push([middleX, middleY])
      result.push([nearX, middleY], [farX, middleY])

      if (count === 7) result.push([middleX, middleY])
      result.push([middleX, nearY], [middleX, farY], [middleX, middleY])
    } else if (this.width % 2 !== 0 && this.width !== 7) {
      result.push([middleX, nearY], [middleX, farY])
    } else if (this.height % 2 !== 0 && this.height !== 7) {
      result.push([nearX, middleY], [farX, middleY])
    }

    return result.slice(0, count)
  }
}

GoBoard.fromDimensions = (width, height = null) => {
  if (height == null) height = width

  if (![width, height].every((x) => Number.isInteger(x) && x >= 0)) {
    throw new RangeError('Board dimensions have to be non-negative integers')
  }

  let signMap = [...Array(height)].map((_) => Array(width).fill(0))

  return new GoBoard(signMap)
}

module.exports = GoBoard

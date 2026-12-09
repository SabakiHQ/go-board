declare class GoBoard {
  constructor(signMap?: GoBoard.SignMap)
  static fromDimensions(width: number, height?: number): GoBoard

  signMap: GoBoard.SignMap
  height: number
  width: number

  get(vertex: GoBoard.Vertex): GoBoard.Sign | null
  set(vertex: GoBoard.Vertex, sign: GoBoard.Sign): GoBoard
  has(vertex: GoBoard.Vertex): boolean
  clear(): GoBoard
  makeMove(
    sign: GoBoard.Sign,
    vertex: GoBoard.Vertex,
    options?: {
      preventSuicide?: boolean
      preventOverwrite?: boolean
      preventKo?: boolean
    },
  ): GoBoard
  analyzeMove(
    sign: GoBoard.Sign,
    vertex: GoBoard.Vertex,
  ): {
    pass: boolean
    overwrite: boolean
    capturing: boolean
    suicide: boolean
    ko: boolean
  }
  getCaptures(sign: GoBoard.Sign): number
  setCaptures(
    sign: GoBoard.Sign,
    mutator: number | ((prevCaptures: number) => number),
  ): GoBoard
  isSquare(): boolean
  isEmpty(): boolean
  isValid(): boolean
  getDistance(vertex1: GoBoard.Vertex, vertex2: GoBoard.Vertex): number
  getNeighbors(vertex: GoBoard.Vertex): GoBoard.Vertex[]
  getConnectedComponent(
    vertex: GoBoard.Vertex,
    predicate: (vertex: GoBoard.Vertex) => boolean,
  ): GoBoard.Vertex[]
  getChain(vertex: GoBoard.Vertex): GoBoard.Vertex[]
  getRelatedChains(vertex: GoBoard.Vertex): GoBoard.Vertex[]
  getLiberties(vertex: GoBoard.Vertex): GoBoard.Vertex[]
  hasLiberties(vertex: GoBoard.Vertex): boolean
  clone(): GoBoard
  diff(board: GoBoard): GoBoard.Vertex[] | null
  stringifyVertex(vertex: GoBoard.Vertex): string
  parseVertex(coord: string): GoBoard.Vertex
  getHandicapPlacement(
    count: number,
    options?: {tygem?: boolean},
  ): GoBoard.Vertex[]
}

declare namespace GoBoard {
  type Vertex = [number, number]
  type Sign = 0 | -1 | 1
  type SignMap = Sign[][]
}

export = GoBoard

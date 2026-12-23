type Handle = number
type BoardModule = {
  HEAPU8: Uint8Array
  _Create(board: number, mono: number): Handle
  _Destroy(h: Handle): void
  _Restart(h: Handle, board: number, seed: number): void
  _Input(h: Handle, direction: number): void
  _Step(h: Handle, automatic: number, axis: number): void
  _Paint(h: Handle, pop: number, dim: number, intro: number, burst: number): number
  _Length(h: Handle): number
  _Width(h: Handle): number
  _Ended(h: Handle): number
  _Score(h: Handle): number
}

async function loadModule(src: string): Promise<BoardModule> {
  // Keep the module and its binary on the same client ABI after a site update.
  const url = new URL(src, location.href)
  url.searchParams.set('v', new URL(import.meta.url).pathname.split('/').pop()!)
  const {default: create} = await import(/* @vite-ignore */ url.href)
  return create({
    locateFile: (file:string) => new URL(file + url.search, url).href,
  })
}

// The cover and final chapter use one build. Cache only a successful load so
// a failed or timed-out request never prevents a new attempt.
let engine: BoardModule | undefined

export async function createGame(src: string, canvas: HTMLCanvasElement) {
  const api = engine ??= await loadModule(src)
  let image = new ImageData(canvas.width,canvas.height)
  const context = canvas.getContext('2d')
  if (!context) throw Error('Missing canvas context')
  // Draw charcoal ink and red accents over the card's own paper.
  const handle = api._Create(1, 1)
  if (!handle) throw Error('Game initialization failed')
  if (api._Length(handle) !== image.data.byteLength) {
    api._Destroy(handle)
    throw Error('Invalid game surface')
  }
  return {
    draw(pop: number, dim: boolean, intro: number, burst: number) {
      const address = api._Paint(handle, pop, Number(dim), intro, burst)
      if (!address) return
      const bytes = image.data.byteLength
      if (address < 0 || address + bytes > api.HEAPU8.byteLength) throw Error('Invalid frame')
      image.data.set(api.HEAPU8.subarray(address, address + bytes))
      context.putImageData(image,0,0)
    },
    restart(board: number) {
      const seed = Math.floor(Math.random() * 0x100000000)
      api._Restart(handle, board, seed)
      const width = api._Width(handle)
      if (width !== image.width) {
        const height = api._Length(handle) / (4 * width)
        image = new ImageData(width,height)
        canvas.width = width
        canvas.height = height
      }
    },
    step: (automatic: boolean, axis = 0) => api._Step(handle, Number(automatic), axis),
    ended: () => !!api._Ended(handle),
    score: () => api._Score(handle),
    input: (key: number) => api._Input(handle, key),
    destroy: () => api._Destroy(handle),
  }
}

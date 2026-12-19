type Handle = number
type BoardModule = {
  HEAPU8: Uint8Array
  _Create(): Handle
  _Destroy(h: Handle): void
  _Select(h: Handle, board: number): void
  _Resume(h: Handle): void
  _Pause(h: Handle): void
  _Restart(h: Handle): void
  _Input(h: Handle, direction: number, pressed: number): void
  _Step(h: Handle): void
  _Paint(h: Handle): number
  _Length(h: Handle): number
  _Status(h: Handle): number
  _Score(h: Handle): number
}

export async function createGames(src: string, canvases: HTMLCanvasElement[]) {
  const {default: create} = await import(/* @vite-ignore */ src)
  const api: BoardModule = await create()
  const contexts = canvases.map(c => {
    const context = c.getContext('2d')
    if (!context) throw Error('Missing canvas context')
    return context
  })
  const image = new ImageData(360,360)
  const handle = api._Create()
  if (!handle) throw Error('Game initialization failed')
  const bytes = 360 * 360 * 4
  if (api._Length(handle) !== bytes) {
    api._Destroy(handle)
    throw Error('Invalid game surface')
  }
  let index = 0
  function draw() {
    const address = api._Paint(handle)
    if (!address) return
    if (address < 0 || address + bytes > api.HEAPU8.byteLength) throw Error('Invalid frame')
    image.data.set(api.HEAPU8.subarray(address, address + bytes))
    contexts[index].putImageData(image,0,0)
  }
  function select(face: number) {
    index = face
    api._Select(handle, face)
    draw()
  }
  return {
    draw, select,
    status: () => api._Status(handle),
    score: () => api._Score(handle),
    resume: () => api._Resume(handle),
    pause: () => api._Pause(handle),
    restart: () => { api._Restart(handle); draw() },
    input: (key: number, down: boolean) => api._Input(handle, key, Number(down)),
    step: () => api._Step(handle),
    destroy: () => api._Destroy(handle),
  }
}

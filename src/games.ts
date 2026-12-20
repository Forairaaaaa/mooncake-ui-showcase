// Match the public board IDs in games/wasm_host.cc.
export const games = [
  {id:1, name:'Stack', hint:'Up rotates. Down drops the piece all the way.'},
  {id:0, name:'Trail', hint:'Steer to the dot.'},
  {id:2, name:'Bricks', hint:'Move the paddle left or right to return the ball.'},
] as const

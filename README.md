# MooncakeUI Showcase

Interactive web showcase and design notes for [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui).

Live site: https://forairaaaaa.github.io/mooncake-ui-showcase/

## Development

Requires Node.js 24, Git, CMake, Ninja, and Python 3 (`pip`). The first demo build fetches pinned upstream repos and the Emscripten SDK into `.cache/`.

```sh
npm ci
npm run build:demos
npm run dev
```

Open `http://127.0.0.1:4321/mooncake-ui-showcase/`.

### Scripts

- `npm run build:demos` — Build all WebAssembly demos into `public/demos/`
- `npm run build:shell` — Build the frontend shell only
- `npm run build` — Full build (demos + frontend + site checks)
- `npm run preview` — Preview the production build
- `npm run check` — Run TypeScript type check
- `npm test` — Run Playwright tests

## Acknowledgments

This work is deeply inspired by the following resources:

- [Eugenia Grab](https://www.eugeniagrab.com/en)
- [A24 Archive by Ravi Klaassens](https://a24.raviklaassens.com/)
- [David Carson — The End of Print / Pepsi](https://www.davidcarsondesign.com/)
- [Untitled Goose Game](https://goose.game/)
- [Splatoon 3](https://splatoon.nintendo.com/)

## License

[MIT](LICENSE)

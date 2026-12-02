# 🏎️ F1api.dev | Your free & open source F1 api, ready for development

<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-6-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END -->

[![Star on GitHub](https://img.shields.io/github/stars/rafacv23/F1-api?style=social)](https://github.com/rafacv23/F1-api) [![Fork on GitHub](https://img.shields.io/github/forks/rafacv23/F1-api?style=social)](https://github.com/rafacv23/F1-api/fork)

Project made with Next.js and Turso to take all the data about the Formula 1 Championship.

[f1api.dev](https://f1api.dev) | [Discord server](https://discord.gg/WHG9THxjqM)

> This project is unofficial and is not associated in any way with the Formula 1 companies. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trade marks of Formula One Licensing B.V.

![f1-connect-api-preview](https://i.imgur.com/BDxpw46.png)
![f1-connect-api-performance](https://i.imgur.com/9FiC5VK.png)

## 💛 Sponsors

The API is free and open source. [GitHub Sponsors](https://github.com/sponsors/Rafacv23) keeps the data updated and the servers running.

| Tier | Price | What you get |
| --- | --- | --- |
| Supporter | $5/month | Your name on the GitHub Sponsors page. |
| Backer | $50/month | Your logo in the README. |
| Partner | $250/month | Your logo on the landing page, in the documentation and in the README. |

<!-- sponsors:start -->
<!-- Generated from app/data/sponsors.json by `npm run sponsors`. Do not edit by hand. -->
No sponsors yet. [Become the first one](https://github.com/sponsors/Rafacv23).
<!-- sponsors:end -->

To add a sponsor, add one entry to [`app/data/sponsors.json`](app/data/sponsors.json) and run `npm run sponsors` to refresh this section. Logos live under `public/sponsors/`.

## 📈 Landing usage figures

The landing page shows the API usage figures stored in [`app/data/usage.json`](app/data/usage.json). Update the numbers and `updatedAt` once a month; no code changes are needed and the next deploy picks them up.

## 🛫 Endpoints

You can find all the available endpoints in the [docs](https://f1api.dev/docs) section of the website.

An OpenAPI YAML specification is also available in this repository at [`openapi.yaml`](openapi.yaml), so you can use tools like OpenAPI Generator directly.

## 🪄 Official SDK to use the API

You can use the official SDK to use the API. This is not mandatory, you can simply use fetch to get the data.

[F1 API SDK GitHub](https://github.com/Rafacv23/f1api-sdk) <br>
[F1 API SDK NPM](https://www.npmjs.com/package/@f1api/sdk)

### Installation

You can use npm, pnpm, yarn or bun to install this package.

```bash
npm install @f1api/sdk
```

### Usage

#### Initialize the SDK

You can use coommonjs or ES6 import to initialize the SDK.

```js
import F1Api from "@f1api/sdk"

const f1Api = new F1Api()
```

#### Use any method to retrieve endpoint data

```js
const drivers = await f1Api.getDrivers()
```

## ⌨️ Stack

- Next.js
- React
- Turso
- JavaScript
- TypeScript
- Tailwind
- Shadcn
- HyperUi
- Playwright

## 📱 Contact

You can contact with us [contact](https://f1api.dev/contact) section of the website.

## 👀 Be part of the project

Feel free to check my code and make comments about it. And use it in your daily work.

```
git clone https://github.com/Rafacv23/F1-api
```

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/mbhusty"><img src="https://avatars.githubusercontent.com/u/7149699?v=4?s=100" width="100px;" alt="Artem Anisimov"/><br /><sub><b>Artem Anisimov</b></sub></a><br /><a href="#translation-mbhusty" title="Translation">🌍</a> <a href="https://github.com/Rafacv23/F1-api/issues?q=author%3Ambhusty" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/brzzdev"><img src="https://avatars.githubusercontent.com/u/15687450?v=4?s=100" width="100px;" alt="Paul"/><br /><sub><b>Paul</b></sub></a><br /><a href="https://github.com/Rafacv23/F1-api/issues?q=author%3Abrzzdev" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/didoub74-off"><img src="https://avatars.githubusercontent.com/u/120744788?v=4?s=100" width="100px;" alt="Darlann Banache"/><br /><sub><b>Darlann Banache</b></sub></a><br /><a href="https://github.com/Rafacv23/F1-api/issues?q=author%3Adidoub74-off" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/zhenghaoyang24"><img src="https://avatars.githubusercontent.com/u/95458562?v=4?s=100" width="100px;" alt="zhenghaoyang24"/><br /><sub><b>zhenghaoyang24</b></sub></a><br /><a href="#ideas-zhenghaoyang24" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/ChuanZhiMa0415"><img src="https://avatars.githubusercontent.com/u/178723200?v=4?s=100" width="100px;" alt="Chanzy ma"/><br /><sub><b>Chanzy ma</b></sub></a><br /><a href="https://github.com/Rafacv23/F1-api/issues?q=author%3AChuanZhiMa0415" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://solidewebservices.com"><img src="https://avatars.githubusercontent.com/u/4710062?v=4?s=100" width="100px;" alt="Jelger Haanstra"/><br /><sub><b>Jelger Haanstra</b></sub></a><br /><a href="#design-jghaanstra" title="Design">🎨</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!

# My website

**[eduardosdv.github.io/cs-cv](https://eduardosdv.github.io/cs-cv/)**

![Three rowing boats on a river at dawn, each with a number of lottery tickets](assets/img/preview.png)

Three boats race on a river. Every stroke is a lottery draw, by the same rule as the scheduler I wrote for the xv6 kernel: count all the tickets, draw one, then walk along until its owner is found. Change the tickets and the shares settle around the new numbers.

| File | What it does |
|---|---|
| `src/lottery.js` | The draw |
| `src/scene.js` | The river, the hills and the boats, from simple shapes in Three.js |
| `src/race.js` | Runs the race and the numbers under it |
| `src/river.js` | The small water safety model further down the page |
| `index.html`, `style.css` | The page |

The race can be paused, waits when it's off the screen, and doesn't start by itself for people who asked their device for less motion. Without 3D, the page and its numbers still work.

## Change it

```
npm install
npm run build     # makes site.js from src/
npm test
npx serve .       # then open the address it shows
```

The font is Archivo, under the SIL Open Font License.

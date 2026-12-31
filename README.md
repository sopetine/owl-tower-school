# Owl Tower School

**[Play now in your browser](https://sopetine.github.io/owl-tower-school/)** · [Русская версия](README.ru.md)

![Maya and Danny walking through the snowy yard of Owl Tower](tools/guide/shot-yard.jpg)

A free 3D learning adventure for children aged about 5 to 8. It runs on phones, tablets and computers, with nothing to install.

- **23 mini-games:** sums and times tables, geometry, money, clocks, measuring, a globe, draughts, chess, cards and more.
- **A big world to walk around:** a magic yard, Tbilisi, a circus, a seaside, a country house, and a land of cubes where you can dig and build.
- **Kind by design:** the villains are silly, nobody loses, and every mistake leads to a short explanation.
- **Ten levels per topic:** tasks are generated, so they do not run out, and the ones a child gets wrong come back later.

## For parents

No ads, no purchases, no sign-up. The child's name, coins and progress stay on the device and are never sent anywhere. After the first full load the game works without the internet.

## Languages

| Language | Text | Voices |
|---|---|---|
| Russian | complete | 50 characters |
| English | complete, new | in progress |
| Polish | draft | not yet |

Some games teach Russian spelling, and those lessons stay Russian in every language for now.

## Run it yourself

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123. There is no build step: plain JavaScript, Three.js and the Rapier physics engine. Notes on adding characters, tasks and games are in [AGENTS.md](AGENTS.md) (in Russian).

Found a bug or have an idea? [Open an issue](https://github.com/sopetine/owl-tower-school/issues). Please do not include a child's name or photo.

## Credits

Voices: **Built with Fish Audio** (Drama 3, Fish Audio Community License 1.0). The voices were designed with Qwen3-TTS and VoxCPM2 and do not imitate real people.

Three.js (MIT), Rapier (Apache 2.0). Scenery: KayKit by Kay Lousberg (CC0). Animations: Quaternius and KayKit (CC0). Character base: MakeHuman (CC0). Earth map: Natural Earth (public domain). Fonts: PT Sans and PT Serif (OFL 1.1). Licence texts are next to the files. Heroes, world, music and sound effects were made for this game.

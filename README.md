# portfolio

# Illia Golovan. Front-end developer portfolio

## Project setup

```
npm install
```

### Compiles and hot-reloads for development

```
npm run serve
```

### Compiles and minifies for production

```
npm run build
```

## Updating portfolio content

- `src/components/HeroTehnologies/profile.js`: technology groups and their colors.
- `src/components/WorksBox/applications.js`: new application cards. Delete any object to remove its card.
- `src/components/WorksBox/projects.js`: the original website projects, kept in place.

Each application has `name`, `description`, `tags` and `platform` (`web`, `mobile`, `desktop`, `games` or `ai`). Optional `img`, `live` and `code` fields enable a screenshot and public links; without them the card uses initials and has no link buttons. Import a local screenshot at the top of the file before assigning it to `img`.

Projects are grouped into thematic planets in web, mobile, desktop, games and AI order. Empty planets are hidden. After the last card, the complete system rotates out along an orbital arc and the next planet arrives. Navigation jumps to a planet without filtering out the rest of the library. Counts and travel distance follow the data automatically. With reduced motion enabled, each planet becomes a static project group.

Stopping between planets automatically finishes the transition to the nearer scene. Scrolling through cards on the same planet remains continuous. Orbit depth keeps the front card near its natural reading size; planet size follows the available scene space.

All interface copy and project descriptions are in English; product names retain their original spelling.

## Tests

Run `npm test` for the Node test suite. It uses the existing Vue compiler, server renderer and Sass dependencies, without a production build or new packages.

Coverage includes catalogue/filter behavior, orbit boundaries, project cards, technology colors, SSR safety, footer markup, local images, public links, Google verification, and component template/style compilation. Source files are loaded from the working tree; asset references are checked against real files.

Animation lifecycle tests execute the planet and footer frame callbacks with a mocked renderer: hidden/inactive systems stop, rendering is rate limited, reduced motion is respected, and callbacks/listeners are released on unmount. These tests do not measure GPU performance.

Visual animation, layout and WebGL checks are documented in `tests/browser-regression.md`. These require a browser and are not implied by a passing Node test run.

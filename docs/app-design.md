# App design: a field guide, not a prop

Within the Collective is a companion to an in-person game. Keep reading and actions quick so players can look back up at the table. A restrained medieval feel comes from typography, colour, and a little ornament, not from making modern controls look antique.

- **Colour:** warm parchment and dark ink in light mode; deep forest green and pale parchment text in dark mode. Use bronze sparingly for accents and ornament. Use the roles in `src/theme.ts`, not screen-specific colours, and keep text legible in both palettes.
- **Type and layout:** serif titles and section headings, system sans-serif for body text and controls. Give related items room to breathe. Use thin rules and simple symbols; skip distressed textures, dense ornament, and heavy shadows. Cards are useful for distinct Rules sections, not for every row.
- **Navigation:** Game is the default destination. The drawer is for Game, Rules, and Settings; navigation during play belongs within Game. The start menu has disabled Create Lobby and Join Lobby actions until those flows exist. Rules is an offline quick reference to the [core spec](core-spec.md), not a view into a live game.
- **Appearance:** follow the device by default, with saved Light and Dark overrides in app Settings. These are device preferences, not lobby settings.
- **Motion:** use movement to show where UI comes from and immediate feedback to acknowledge a press. The drawer slides over the current page; peer destinations don't slide. Respect the device's Reduce Motion setting. No animated intro or looping decoration.
- **Accessibility:** retain system text scaling, keep controls reachable on small screens, and make selection and disabled states clear without relying on colour alone.

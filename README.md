# rmpp-studio

Multi-template, 100% client-side PDF generator optimized for the **reMarkable Paper Pro** (1620×2160 @ 229 DPI, Gallery 3 color display, toggleable 31pt toolbar safe area), while supporting other e-ink devices.

Derived from [`recalendar.js`](https://github.com/klimeryk/recalendar.js) under the **GNU AGPLv3** license.

## Features

- **100% browser-based PDF generation** via Web Worker + `@react-pdf/renderer` (no data leaves your device).
- **Multi-template architecture** with ReCalendar preserved as Template #1 and reusable PDF primitives ready for additional templates.
- **reMarkable Paper Pro defaults**: 1620×2160 @ 229 DPI, toggleable 31pt toolbar offset, portrait/landscape orientation toggle, and muted Gallery 3–friendly ink color themes.
- **Config save/restore** embedded inside every generated PDF (`config.json`), including backward compatibility for legacy `recalendar.js` v1–v4 PDFs and optional password encryption.

## Development

Use [Bun](https://bun.sh/) to install dependencies and run scripts:

```bash
bun install
bun run dev
bun run typecheck
bun run lint
bun run build
bun run preview
```

## Attribution & License

This project is derived from [`recalendar.js`](https://github.com/klimeryk/recalendar.js) by **klimeryk** and is licensed under the [GNU AGPLv3 License](./LICENSE). All modifications are published under the same license.

# Contributing to PLATWFC

Thanks for helping improve PLATWFC.

## Before changing code

- Keep the browser game full 3D on Three.js/WebGL.
- Check whether a feature belongs in the client, multiplayer server or Workshop schema.
- Prefer small modules with explicit responsibilities over expanding one large file.
- Keep the existing Windows BAT launch flow working.

## Validation

From the `server/` directory:

```bash
npm install
npm test
```

For client changes, launch the project with `START-PLATWFC.bat`, open the browser console, and verify the movement, touch controls, Workshop and multiplayer paths affected by the change.

## Commits and pull requests

Use descriptive messages such as:

- `feat(client): add persistent player progress`
- `fix(server): reject invalid multiplayer messages`
- `test(server): cover room lifecycle`
- `docs: explain local development`

A commit should represent a meaningful change. Do not create empty commits or split one trivial edit into artificial history.

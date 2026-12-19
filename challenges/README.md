# Practice challenges

15 small programs, each with a real bug and a test file that fails until it is fixed. Eight are JavaScript (software engineering), seven are Python (AI/ML). None needs any installation.

Publish them on a running Techsoul, each with its code attached as a zip:

```bash
npm run db:seed:challenges -- --owner you@yourteam.com
```

Check that every challenge still fails as written:

```bash
npm run challenges:verify
```

Reference solutions are deliberately not in git: anyone can read a public repository. If you keep them in `challenges/.solutions/<name>/`, the check also proves that each challenge can be solved.

To add one: a folder here with the code and its test, and an entry in `prisma/seed-data/challenges.ts`.

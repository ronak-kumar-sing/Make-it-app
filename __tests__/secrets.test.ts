import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// A Gemini key was once committed to this repository. Keys belong in the
// device's secure storage or in .env.local, never in source.
const filesUnder = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).flatMap((name) => filesUnder(join(path, name))) : [path];

it('has no Google API key in the source', () => {
  const files = ['app', 'src', '__tests__', 'app.json', 'eas.json', 'README.md', '.env.example'].flatMap(filesUnder);
  const leaks = files.filter((file) => /AIza[0-9A-Za-z_-]{30,}/.test(readFileSync(file, 'utf8')));
  expect(leaks).toEqual([]);
});

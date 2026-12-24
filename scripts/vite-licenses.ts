import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

/** Writes third-party-licenses.txt into the build: name, licence and licence
 *  text of every npm package that is really in the bundle. Their licences ask for that. */
export function thirdPartyLicenses(): Plugin {
  return {
    name: "third-party-licenses",
    apply: "build",
    generateBundle() {
      const dirs = new Set<string>();
      for (const id of this.getModuleIds()) {
        const file = id.replace(/^\0/, "").split("?")[0];
        const at = file.lastIndexOf("node_modules/");
        if (at < 0) continue;
        const [scope, name] = file.slice(at + 13).split("/");
        dirs.add(path.join(file.slice(0, at + 13), scope.startsWith("@") ? `${scope}/${name}` : scope));
      }
      const parts = [...dirs].sort().filter((d) => existsSync(path.join(d, "package.json"))).map((dir) => {
        const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
        const texts = readdirSync(dir)
          .filter((f) => /^(licen[cs]e|copying|notice)/i.test(f))
          .map((f) => readFileSync(path.join(dir, f), "utf8").trim());
        const licence = typeof pkg.license === "string" ? pkg.license : pkg.license?.type ?? pkg.licenses?.[0]?.type;
        if (!texts.length && licence !== "MIT") this.error(`${pkg.name}: licence ${licence ?? "unknown"} without its text, see NOTICE.md`);
        if (/GPL|SSPL|BUSL|CC-BY-NC|UNLICENSED/i.test(licence ?? "")) this.error(`${pkg.name}: licence ${licence} needs a decision, see NOTICE.md`);
        const author = typeof pkg.author === "string" ? pkg.author : pkg.author?.name;
        return [`${pkg.name} ${pkg.version} (${licence ?? "see text"})`, texts.join("\n\n") || `The package has no licence file. Declared as MIT, author: ${author ?? `the ${pkg.name} authors`}\n\n${MIT}`].join("\n\n");
      });
      const line = `\n\n${"=".repeat(78)}\n\n`;
      this.emitFile({
        type: "asset",
        fileName: "third-party-licenses.txt",
        source: ["Third-party software in this web application. Each part stays under its own licence.", ...parts].join(line) + "\n",
      });
    },
  };
}

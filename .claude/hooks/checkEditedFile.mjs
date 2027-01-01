// Formats and lints the file that Claude has just edited, with the tools and rules of `make check`.
// Exit code 2 shows the output to Claude, so that it fixes the file. Any other failure is shown to the person.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SHOW_TO_CLAUDE = 2;
const SHOW_TO_PERSON = 1;

const ROOT = realpathSync(fileURLToPath(new URL("../..", import.meta.url)));

// The linters only report. They would fix an import that is not used yet by deleting it, before the
// next edit uses it.
const CHECKS = [
  {
    folder: "backend",
    files: /\.py$/,
    command: [".venv/bin/ruff", "format", "--force-exclude"],
  },
  {
    folder: "backend",
    files: /\.py$/,
    command: [".venv/bin/ruff", "check", "--quiet", "--force-exclude"],
  },
  {
    folder: "frontend",
    files: /\.(tsx?|js|css|html|json|md)$/,
    command: ["node_modules/.bin/prettier", "--write", "--log-level", "warn"],
  },
  {
    folder: "frontend",
    files: /\.(tsx?|js)$/,
    command: ["node_modules/.bin/oxlint", "--deny-warnings", "--no-error-on-unmatched-pattern"],
  },
];

const stop = (message, exitCode) => {
  console.error(message);
  process.exit(exitCode);
};

const { file_path: editedFile } = JSON.parse(readFileSync(0, "utf8")).tool_input;
if (!existsSync(editedFile)) process.exit();

const [folder, ...path] = relative(ROOT, realpathSync(editedFile)).split(sep);
const file = path.join(sep);

CHECKS.filter((check) => check.folder === folder && check.files.test(file)).forEach(
  ({ command: [tool, ...options] }) => {
    const cwd = join(ROOT, folder);
    if (!existsSync(join(cwd, tool))) {
      stop(`${folder}/${tool} is missing. Run \`make install\`.`, SHOW_TO_PERSON);
    }

    const { status, stdout, stderr } = spawnSync(join(cwd, tool), [...options, file], {
      cwd,
      encoding: "utf8",
    });
    if (status !== 0) stop(`${stdout}${stderr}`.trim(), SHOW_TO_CLAUDE);
  },
);

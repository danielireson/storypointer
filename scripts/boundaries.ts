import ts from "typescript";
import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function violations(files: Map<string, string>) {
  const errors: string[] = [];
  for (const [file, source] of files) {
    const owner = file.split("/")[1]!;
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
    function visit(node: ts.Node) {
      const target =
        ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
          ? node.moduleSpecifier
          : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
            ? node.arguments[0]
            : undefined;
      if (target && ts.isStringLiteral(target)) {
        const name = target.text;
        const local = name.startsWith(".") ? join(dirname(file), name) : undefined;
        const workspace = name.startsWith("@storypointer/") ? name.split("/")[1] : undefined;
        const allowed =
          owner === "server"
            ? ["contracts", "game"]
            : owner === "game" || owner === "web"
              ? ["contracts"]
              : [];
        if (
          (workspace && !allowed.includes(workspace)) ||
          (local && !local.startsWith(file.split("/").slice(0, 2).join("/") + "/"))
        )
          errors.push(file + " crosses boundary: " + name);
        if (owner === "web") {
          const inScene = file.startsWith("apps/web/src/host/table3d/");
          const renderer = /^(three($|\/)|@react-three\/)/.test(name);
          const scene = local?.startsWith("apps/web/src/host/table3d");
          const lazyHost = file.startsWith("apps/web/src/host/") && ts.isCallExpression(node);
          if (!inScene && (renderer || (scene && !lazyHost)))
            errors.push(file + " imports renderer: " + name);
          if (
            !file.startsWith("apps/web/src/host/") &&
            local?.startsWith("apps/web/src/host/") &&
            file !== "apps/web/src/main.tsx"
          )
            errors.push(file + " imports host: " + name);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  return errors;
}
if (import.meta.main) {
  const files = globSync(["apps/*/src/**/*.ts", "apps/*/src/**/*.tsx", "packages/*/src/**/*.ts"]);
  const errors = violations(new Map(files.map((file) => [file, readFileSync(file, "utf8")])));
  if (errors.length) throw Error(errors.join("\n"));
}

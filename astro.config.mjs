// @ts-check
import { globSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import { remarkHeadingId } from "remark-custom-heading-id";
import { pagefindCodeWeight } from "./src/lib/pagefind-code-weight";

const pollen = "https://pollendesktop.com/docs/";
const topics = {
  "umbriel/configuration": "reference/configuration",
  "umbriel/keybinds": "reference/shortcuts",
  "umbriel/ipc": "reference/umbriel-ipc",
  "umbriel/actions": "reference/actions",
  "luciole/configuration": "reference/luciole",
  "luciole/keybinds": "reference/luciole-shortcuts",
  "luciole/settings": "file-settings",
  "luciole/file-picker": "file-picker",
};

// Astro emits HTML redirects for static hosts. Also emit permanent HTTP rules
// for hosts that support _redirects, with specific topics before wildcards.
const redirects = new Map();
const rules = [];
for (const [path, target] of Object.entries(topics)) {
  redirects.set(`/${path}`, `${pollen}${target}/`);
}
for (const project of ["umbriel", "luciole"]) {
  redirects.set(`/${project}`, `${pollen}${project}/`);
}
for (const [path, target] of redirects) {
  rules.push(`${path} ${target} 301`, `${path}/ ${target} 301`);
}
for (const project of ["umbriel", "luciole"]) {
  const target = `${pollen}${project}/`;
  rules.push(`/${project}/* ${target} 301`);
  // The old sources are not published; their paths tell us which pages need a redirect.
  for (const file of globSync(`${project}/**/*.mdx`, { cwd: new URL("./src/content/docs/", import.meta.url) })) {
    const path = "/" + file.replace(/(?:\/index)?\.mdx$/, "");
    if (!redirects.has(path)) redirects.set(path, target);
  }
}

// Shell manuals still link to the Greeter guides, which are kept only in its repository.
const greeter = "https://github.com/noctalia-dev/noctalia-greeter/blob/HEAD/docs/user/";
for (const page of ["installation", "building-from-source", "configuration", "sync", "displays", "input", "troubleshooting"]) {
  redirects.set(`/greeter/${page}`, { status: 302, destination: `${greeter}${page}.md` });
  rules.push(`/greeter/${page} ${greeter}${page}.md 302`, `/greeter/${page}/ ${greeter}${page}.md 302`);
}
redirects.set("/greeter", { status: 302, destination: `${greeter}index.md` });
rules.push(`/greeter/* ${greeter}index.md 302`);

// The root opens the latest release. Temporary, because the target moves with each one.
const versions = JSON.parse(readFileSync(new URL("./src/data/versions.json", import.meta.url), "utf8"));
const home = versions.find((entry) => entry.isLatest)?.path ?? "/noctalia/";
redirects.set("/", { status: 302, destination: home });
rules.push(`/ ${home} 302`);

export default defineConfig({
  site: "https://docs.noctalia.dev",
  redirects: Object.fromEntries(redirects),
  vite: {
    logLevel: "error",
  },
  integrations: [
    {
      name: "host-redirects",
      hooks: {
        "astro:build:done": ({ dir }) => writeFile(new URL("_redirects", dir), rules.join("\n") + "\n"),
      },
    },
    pagefindCodeWeight(),
    starlight({
      components: {
        Head: "./src/components/Head.astro",
        Header: "./src/components/Header.astro",
        Banner: "./src/components/Banner.astro",
        Search: "./src/components/Search.astro",
        TableOfContents: "./src/components/TableOfContents.astro",
        Sidebar: "./src/components/Sidebar.astro",
        Pagination: "./src/components/Pagination.astro",
      },
      head: [
        {
          tag: "script",
          attrs: {
            src: "/section-deeplink.js",
            defer: true,
          },
        },
      ],
      title: "Noctalia",
      logo: {
        src: "./src/assets/noctalia-logo.svg",
        alt: "Noctalia",
      },
      social: [
        {
          icon: "discord",
          label: "Discord",
          href: "https://discord.noctalia.dev",
        },
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/noctalia-dev",
        },
      ],
      customCss: ["./src/styles/theme.css"],
      tableOfContents: true,
      pagefind: {
        ranking: {
          // "logs" should not rank "logout"/"logo"/"logging" pages as highly as
          // pages containing the term itself.
          termSimilarity: 3.0,
          // A page repeating a term dozens of times (reference tables, IPC
          // command lists) saturates quickly instead of dominating the results.
          termSaturation: 0.8,
          // Long reference pages stay competitive with short widget stubs.
          pageLength: 0.6,
          metaWeights: {
            // A title match is the strongest signal we have about intent.
            title: 8.0,
            // Breadcrumb and project name are display-only; they must not drag
            // every page of a section or project into its own name's results.
            breadcrumb: 0.0,
            project: 0.0,
          },
        },
      },
      sidebar: [
        {
          label: "Noctalia",
          items: [
            { label: "Overview", link: "noctalia/" },
            {
              label: "Getting started",
              items: [
                {
                  label: "Installation",
                  link: "noctalia/getting-started/installation/",
                },
                { label: "NixOS", link: "noctalia/getting-started/nixos/" },
                {
                  label: "Running Noctalia",
                  link: "noctalia/getting-started/running-the-shell/",
                },
                { label: "FAQ", link: "noctalia/getting-started/faq/" },
                {
                  label: "Uninstall",
                  link: "noctalia/getting-started/uninstall/",
                },
                {
                  label: "Compositor Settings",
                  items: [
                    {
                      autogenerate: {
                        directory: "noctalia/compositor-settings",
                      },
                    },
                  ],
                },
                {
                  label: "Keybinds & IPC",
                  items: [{ autogenerate: { directory: "noctalia/ipc" } }],
                },
              ],
            },
            {
              label: "Configuration",
              items: [
                {
                  label: "How configuration works",
                  link: "noctalia/configuration/",
                },
                { label: "Shell", link: "noctalia/configuration/shell/" },
                {
                  label: "General settings",
                  link: "noctalia/configuration/general/",
                },
                {
                  label: "Look and feel",
                  link: "noctalia/configuration/appearance/",
                },
                { label: "Panels", link: "noctalia/configuration/panels/" },
                {
                  label: "Shell keybinds",
                  link: "noctalia/configuration/keybinds/",
                },
                {
                  label: "Date format tokens",
                  link: "noctalia/configuration/date-format-tokens/",
                },
                {
                  label: "Secret Service & keyrings",
                  link: "noctalia/configuration/secret-service/",
                },
              ],
            },
            {
              label: "Bar",
              items: [
                { label: "Overview", link: "noctalia/bar/" },
                { label: "Widget Actions", link: "noctalia/bar/actions/" },
                {
                  label: "Widgets",
                  collapsed: true,
                  items: [
                    { autogenerate: { directory: "noctalia/bar/widgets" } },
                  ],
                },
              ],
            },
            {
              label: "Dock",
              items: [{ autogenerate: { directory: "noctalia/dock" } }],
            },
            {
              label: "Launcher",
              items: [{ autogenerate: { directory: "noctalia/launcher" } }],
            },
            {
              label: "Control Center",
              items: [
                { autogenerate: { directory: "noctalia/control-center" } },
              ],
            },
            {
              label: "Desktop",
              items: [{ autogenerate: { directory: "noctalia/desktop" } }],
            },
            {
              label: "Lock screen",
              items: [{ autogenerate: { directory: "noctalia/lockscreen" } }],
            },
            {
              label: "Theming",
              items: [{ autogenerate: { directory: "noctalia/theming" } }],
            },
            {
              label: "Services",
              items: [{ autogenerate: { directory: "noctalia/services" } }],
            },
            {
              label: "Automation",
              items: [{ autogenerate: { directory: "noctalia/automation" } }],
            },
            {
              label: "Plugins",
              items: [
                { label: "Using Plugins", link: "noctalia/plugins/" },
                {
                  label: "Official Plugins",
                  link: "noctalia/plugins/official-plugins/",
                },
                {
                  label: "Plugin Development",
                  items: [
                    {
                      autogenerate: {
                        directory: "noctalia/plugins/development",
                      },
                    },
                  ],
                },
              ],
            },
            {
              label: "Templates",
              items: [
                {
                  label: "Official Templates",
                  items: [
                    {
                      autogenerate: {
                        directory: "noctalia/templates/official",
                      },
                    },
                  ],
                },
                {
                  label: "Community Templates",
                  link: "https://github.com/noctalia-dev/community-templates",
                },
              ],
            },
          ],
        },
      ],
    }),
  ],
  markdown: {
    processor: unified({
      gfm: true,
      remarkPlugins: [remarkHeadingId],
    }),
  },
});

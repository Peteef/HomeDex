import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import i18next from 'eslint-plugin-i18next';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import ts from 'typescript';
import { readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';

// Platform never imports modules. A module imports only its own files and the platform public
// APIs (#platform/*), never another module. Inside a module, the layers mirror the platform:
// frontend/ has pages, components and features, backend/ has domain and routes. The manifest uses
// only #platform/shared, the frontend #platform/frontend and the backend #platform/backend.
// shared/ holds what both sides of one module import; it uses only #platform/shared.
const SAME_MODULE = '{{ from.captured.id }}';
const SAME_NAME = '{{ from.captured.name }}';

const MODULE_ELEMENTS = [
  { type: 'module-page', pattern: 'src/modules/*/frontend/pages/*', capture: ['id', 'name'] },
  {
    type: 'module-component',
    pattern: 'src/modules/*/frontend/components/*',
    capture: ['id', 'name'],
  },
  { type: 'module-feature', pattern: 'src/modules/*/frontend/features/*', capture: ['id', 'name'] },
  { type: 'module-locales', pattern: 'src/modules/*/frontend/locales', capture: ['id'] },
  { type: 'module-frontend', pattern: 'src/modules/*/frontend', capture: ['id'] },
  { type: 'module-domain', pattern: 'src/modules/*/backend/domain/*', capture: ['id', 'name'] },
  { type: 'module-routes', pattern: 'src/modules/*/backend/routes', capture: ['id'] },
  { type: 'module-backend', pattern: 'src/modules/*/backend', capture: ['id'] },
  { type: 'module-shared', pattern: 'src/modules/*/shared', capture: ['id'] },
  { type: 'module', pattern: 'src/modules/*', capture: ['id'] },
];

const platformApi = (side) => ({
  element: { type: 'platform' },
  file: { path: `src/platform/${side}/public-api/index.ts` },
});

// A module's tests may also use the platform's test kit of their side (lint below keeps it out of
// the module's other files).
const platformTestKit = (side) => ({
  element: { type: 'platform' },
  file: { path: `src/platform/${side}/public-api/__tests__/testing.ts` },
});

const inModule = (type) => ({ element: { type, captured: { id: SAME_MODULE } } });

const sameElement = (type) => ({
  element: { type, captured: { id: SAME_MODULE, name: SAME_NAME } },
});

const entrypointOf = (type, folder) => ({
  ...inModule(type),
  file: { path: `src/modules/*/${folder}/*/index.ts` },
});

const component = inModule('module-component');
const shared = inModule('module-shared');
const featureEntrypoint = entrypointOf('module-feature', 'frontend/features');

// The module's useText hook, which every part of its frontend may use, like lib/i18n in the platform.
const text = {
  ...inModule('module-locales'),
  file: { path: 'src/modules/*/frontend/locales/index.ts' },
};

const domainEntrypoint = entrypointOf('module-domain', 'backend/domain');
const manifest = { ...inModule('module'), file: { path: 'src/modules/*/manifest.ts' } };
const frontendApis = [platformApi('frontend'), platformApi('shared'), platformTestKit('frontend')];
const backendApis = [platformApi('backend'), platformApi('shared'), platformTestKit('backend')];

// For each element type of a module, what it may import.
const MODULE_POLICIES = {
  'module-component': [component, text, shared, ...frontendApis],
  'module-locales': [inModule('module-locales'), shared, ...frontendApis],
  'module-feature': [
    sameElement('module-feature'),
    featureEntrypoint,
    component,
    text,
    shared,
    ...frontendApis,
  ],
  'module-page': [
    sameElement('module-page'),
    component,
    featureEntrypoint,
    text,
    manifest,
    shared,
    ...frontendApis,
  ],
  'module-frontend': [
    inModule('module-frontend'),
    inModule('module-page'),
    component,
    featureEntrypoint,
    text,
    manifest,
    shared,
    ...frontendApis,
  ],
  'module-domain': [sameElement('module-domain'), domainEntrypoint, shared, ...backendApis],
  'module-routes': [inModule('module-routes'), domainEntrypoint, shared, ...backendApis],
  'module-backend': [
    inModule('module-backend'),
    inModule('module-routes'),
    domainEntrypoint,
    manifest,
    shared,
    ...backendApis,
  ],
  'module-shared': [platformApi('shared')],
  // The manifest, and anything else at a module's root.
  module: [platformApi('shared')],
};

/** @type {import('eslint').Linter.Config} */
export const boundaryRules = {
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { project: './tsconfig.json' } },
    'boundaries/elements': [
      { type: 'platform', pattern: 'src/platform/*', capture: ['side'] },
      ...MODULE_ELEMENTS,
    ],
  },
  rules: {
    ...boundaries.configs.recommended.rules,
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        policies: [
          {
            from: { element: { type: 'platform' } },
            allow: { to: { element: { type: 'platform' } } },
          },
          ...Object.entries(MODULE_POLICIES).flatMap(([type, targets]) =>
            targets.map((to) => ({
              from: { element: { type } },
              allow: { to },
            })),
          ),
        ],
      },
    ],
  },
};

// Backend layout: domain/<name>/ holds the logic of one area behind an index.ts, the only file
// other code may import. infrastructure/ holds the technical side (HTTP, storage, config, CLI).
// Domains use infrastructure only through the storage entrypoint.
const BACKEND_DIR = 'src/platform/backend';
const DOMAIN_DIR = `${BACKEND_DIR}/domain`;
const DOMAINS = ['accounts', 'auth', 'tiles'];

const entrypointOnly = (folder) => ({
  group: [`**/${folder}/**`, `!**/${folder}/index.ts`],
  message: `Import ${folder} only through its index.ts.`,
});

const siblingDomains = (domain) =>
  DOMAINS.filter((other) => other !== domain).map((other) => entrypointOnly(other));

const storageEntrypointOnly = {
  // The directory is re-included first, because gitignore-style patterns cannot re-include a file
  // inside an excluded directory.
  group: [
    '**/infrastructure/**',
    '!**/infrastructure/storage',
    '!**/infrastructure/storage/index.ts',
  ],
  message: 'Domains may use infrastructure only through storage/index.ts.',
};

const notRoutes = {
  group: ['**/routes/**'],
  message: 'Domains must not depend on routes.',
};

const restrictImports = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

/** @type {import('eslint').Linter.Config[]} */
export const domainRules = [
  ...DOMAINS.flatMap((domain) => [
    {
      files: [`${DOMAIN_DIR}/${domain}/**/*.ts`],
      rules: restrictImports([...siblingDomains(domain), storageEntrypointOnly, notRoutes]),
    },
    // Tests may use the shared test helpers from infrastructure.
    {
      files: [`${DOMAIN_DIR}/${domain}/**/__tests__/**/*.ts`],
      rules: restrictImports(siblingDomains(domain)),
    },
  ]),
  // domain/services.ts and any other file directly in domain/ may use every domain, through its index.ts.
  {
    files: [`${DOMAIN_DIR}/*.ts`],
    rules: restrictImports([
      ...DOMAINS.map((domain) => entrypointOnly(domain)),
      storageEntrypointOnly,
      notRoutes,
    ]),
  },
  {
    files: [`${BACKEND_DIR}/**/*.ts`],
    ignores: [`${DOMAIN_DIR}/**`],
    rules: restrictImports(DOMAINS.map((domain) => entrypointOnly(`domain/${domain}`))),
  },
];

// Frontend layout: components/ are generic and pure, pages/ are the route screens, features/<name>/
// holds the logic of one area (hooks, data access, state) and lib/<name>/ generic utilities such
// as the HTTP client. The skeleton (App, AppLayout, RequireAuth, queryClient, routes, scene layers)
// wires them. Features and libs are used only through their index.ts. Dependencies point one way:
// components import none of the rest, libs import no features or pages, features import no pages.
const FRONTEND_DIR = 'src/platform/frontend';
const FRONTEND_FEATURES = ['auth', 'modules', 'partners', 'tiles', 'time-of-day'];
const FRONTEND_LIBS = ['dev', 'http', 'i18n', 'live-query', 'media', 'notice', 'theme', 'version'];

const SKELETON = [
  '**/App.tsx',
  '**/AppLayout.tsx',
  '**/RequireAuth.tsx',
  '**/queryClient.ts',
  '**/routes.ts',
  '**/sceneLayers.ts',
  '**/i18n.ts',
  '**/ErrorBoundaries.tsx',
  '**/ModulePage.tsx',
];

// Each group of files gets one complete list: a later no-restricted-imports setting for the same
// file replaces an earlier one instead of adding to it.
const publicEntrypointOnly = (kind, name) => ({
  group: [`**/${kind}/${name}/**`, `!**/${kind}/${name}/index.ts`],
  message: `Import ${kind}/${name} only through its index.ts.`,
});

const siblingEntrypointOnly = (names, name) =>
  names
    .filter((other) => other !== name)
    .map((other) => ({
      group: [`**/${other}/**`, `!**/${other}/index.ts`],
      message: `Import ${other} only through its index.ts.`,
    }));

const featureEntrypoints = FRONTEND_FEATURES.map((name) => publicEntrypointOnly('features', name));
const libEntrypoints = FRONTEND_LIBS.map((name) => publicEntrypointOnly('lib', name));
const inFrontend = (folder) => [`${FRONTEND_DIR}/${folder}/**/*.{ts,tsx}`];

/** @type {import('eslint').Linter.Config[]} */
export const frontendRules = [
  {
    files: inFrontend('**'),
    ignores: [...inFrontend('features'), ...inFrontend('lib'), ...inFrontend('components')],
    rules: restrictImports([...featureEntrypoints, ...libEntrypoints]),
  },
  ...FRONTEND_FEATURES.map((name) => ({
    files: inFrontend(`features/${name}`),
    rules: restrictImports([
      ...siblingEntrypointOnly(FRONTEND_FEATURES, name),
      ...libEntrypoints,
      { group: ['**/pages/**'], message: 'Features must not import pages.' },
    ]),
  })),
  ...FRONTEND_LIBS.map((name) => ({
    files: inFrontend(`lib/${name}`),
    rules: restrictImports([
      ...siblingEntrypointOnly(FRONTEND_LIBS, name),
      {
        group: ['**/features/**', '**/pages/**', ...SKELETON],
        message: 'Libs are generic: they must not import features, pages or the app skeleton.',
      },
    ]),
  })),
  {
    files: inFrontend('components'),
    rules: restrictImports([
      {
        // lib/i18n is the exception: the language is ambient, like the theme.
        group: [
          '**/pages/**',
          '**/features/**',
          '**/lib/**',
          '!**/lib/i18n',
          '!**/lib/i18n/index.ts',
          ...SKELETON,
        ],
        message:
          'Components are generic and pure: they must not import pages, features, libs (except lib/i18n) or the app skeleton.',
      },
    ]),
  },
];

// Text the user sees comes from the locale files through i18next, never from a literal in JSX.
// Attributes are checked only where they carry text the user sees or hears.
const USER_FACING_ATTRIBUTES = ['label', 'title', 'message', 'placeholder', 'alt', 'aria-label'];

/** @type {import('eslint').Linter.Config} */
export const uiTextRules = {
  plugins: { i18next },
  rules: {
    'i18next/no-literal-string': [
      'error',
      { mode: 'jsx-only', 'jsx-attributes': { include: USER_FACING_ATTRIBUTES } },
    ],
  },
};

// src/platform/shared/ holds what frontend and backend both need (status codes, icon names,
// languages, tile rules, the manifest schema, text folding, small object helpers).
// It stands on its own, so both sides can import it without depending on each other.
/** @type {import('eslint').Linter.Config} */
export const sharedRules = {
  files: ['src/platform/shared/**/*.ts'],
  rules: restrictImports([
    {
      group: ['**/frontend/**', '**/backend/**', '**/modules/**', '#platform/*'],
      message: 'shared/ must not import frontend, backend or module code.',
    },
  ]),
};

// tsconfig types Temporal for every file, but not every browser ships it yet. The UI gets its
// dates from the API and formats them with Intl, so only server code may use it.
const noTemporal = {
  name: 'Temporal',
  message: 'Temporal is for server code only: not every browser has it.',
};

/** @type {import('eslint').Linter.Config} */
export const temporalRules = {
  files: [
    'src/platform/frontend/**/*.{ts,tsx}',
    'src/platform/shared/**/*.ts',
    'src/modules/*/frontend/**/*.{ts,tsx}',
    'src/modules/*/shared/**/*.{ts,tsx}',
  ],
  rules: { 'no-restricted-globals': ['error', noTemporal] },
};

// The platform's test kits (#platform/<side>/testing) live in __tests__ and are left out of the
// Docker image, so a module may import them only from its own tests.
const noTestKit = {
  regex: '^#platform/[^/]+/testing$',
  message: "A platform test kit is only for a module's tests.",
};

/** @type {import('eslint').Linter.Config} */
export const moduleTestKitRules = {
  files: ['src/modules/**/*.{ts,tsx}'],
  ignores: ['**/__tests__/**'],
  rules: restrictImports([noTestKit]),
};

// Both the browser and the server load a module's shared/ code, so it may use only what both
// have: no package that one side lacks (the production image installs no devDependencies, and the
// browser cannot load the server's own dependencies), no Node built-ins, no globals of one side
// only, no Temporal. Its tests run only in Node and are left out. This block comes after
// temporalRules and moduleTestKitRules and replaces their settings for these files, so it repeats
// them.
const BROWSER_AND_SERVER_DEPENDENCIES = ['zod'];
const NODE_PREFIX = 'node:';

const SHARED_CODE_MESSAGE =
  "A module's shared code runs in the browser and on the server: it may use only what both have.";

const packageJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const oneSidedModules = [
  ...Object.keys(packageJson.devDependencies),
  ...Object.keys(packageJson.dependencies).filter(
    (name) => !BROWSER_AND_SERVER_DEPENDENCIES.includes(name),
  ),
  ...builtinModules.filter((name) => !name.startsWith(NODE_PREFIX)),
];

// The globals package lists these for Node too, but on Node localStorage is undefined without
// --localstorage-file, and sessionStorage is one in-memory store for the whole server process, not
// one per browser tab.
const BROWSER_STORAGE_GLOBALS = ['localStorage', 'sessionStorage', 'Storage'];

const oneSidedGlobals = [
  ...Object.keys(globals.browser).filter((name) => !(name in globals.node)),
  ...Object.keys(globals.node).filter((name) => !(name in globals.browser)),
  ...BROWSER_STORAGE_GLOBALS,
];

const restrictedForSharedCode = (name) => ({
  name,
  message: SHARED_CODE_MESSAGE,
});

/** @type {import('eslint').Linter.Config} */
export const moduleSharedRules = {
  files: ['src/modules/*/shared/**/*.{ts,tsx}'],
  ignores: ['**/__tests__/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: `^(${NODE_PREFIX}|(${oneSidedModules.map(RegExp.escape).join('|')})(/|$))`,
            message: SHARED_CODE_MESSAGE,
          },
          noTestKit,
        ],
      },
    ],
    'no-restricted-globals': ['error', noTemporal, ...oneSidedGlobals.map(restrictedForSharedCode)],
  },
};

// A returned object with several properties is written one property per line, as in
// `return { create, list }` spread over lines. This also covers an arrow function that returns an
// object directly (`=> ({ a, b })`). Prettier keeps an object expanded when its first property is
// on a new line, so the two tools agree.
const returnedObjectOnePerLine = {
  meta: {
    type: 'layout',
    schema: [],
    messages: {
      split:
        'Write a returned object with its first property on a new line and one property per line.',
    },
  },
  create(context) {
    const check = (object) => {
      if (object?.type !== 'ObjectExpression' || object.properties.length < 2) {
        return;
      }

      const lines = object.properties.map((property) => property.loc.start.line);

      if (new Set(lines).size !== lines.length) {
        context.report({ node: object, messageId: 'split' });
      }
    };

    return {
      ReturnStatement(node) {
        check(node.argument);
      },
      ArrowFunctionExpression(node) {
        check(node.body);
      },
    };
  },
};

// A conditional JSX child is written `{condition && <X />}`, never with a `null` branch.
const isJsxChild = (container) =>
  container.type === 'JSXExpressionContainer' &&
  (container.parent.type === 'JSXElement' || container.parent.type === 'JSXFragment');

const isNull = (node) => node.type === 'Literal' && node.raw === 'null';

// Operators that bind more loosely than `&&` (or, for `??`, may not be mixed with it).
const LOOSER_THAN_AND = new Set([
  'ConditionalExpression',
  'AssignmentExpression',
  'SequenceExpression',
  'ArrowFunctionExpression',
  'YieldExpression',
]);

const bindsLooserThanAnd = (node) =>
  LOOSER_THAN_AND.has(node.type) ||
  (node.type === 'LogicalExpression' && (node.operator === '||' || node.operator === '??'));

const NEGATED_OPERATORS = { '===': '!==', '!==': '===', '==': '!=', '!=': '==' };

const NEGATABLE_WITHOUT_PARENTHESES = new Set([
  'Identifier',
  'MemberExpression',
  'CallExpression',
  'ChainExpression',
]);

const noNullJsxBranch = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    schema: [],
    messages: {
      useAnd: 'Write a conditional JSX child as `{condition && <X />}` instead of a `null` branch.',
    },
  },
  create(context) {
    const { sourceCode } = context;
    const textBetween = (start, end) => sourceCode.text.slice(start, end).trim();

    const isPunctuator = (value) => (token) => token.type === 'Punctuator' && token.value === value;

    const condition = (test) =>
      bindsLooserThanAnd(test) ? `(${sourceCode.getText(test)})` : sourceCode.getText(test);

    const negatedComparison = (test) => {
      const operator = sourceCode.getTokenAfter(test.left, {
        filter: isPunctuator(test.operator),
      });

      return `${textBetween(test.range[0], operator.range[0])} ${NEGATED_OPERATORS[test.operator]} ${textBetween(operator.range[1], test.range[1])}`;
    };

    const negatedCondition = (test) => {
      if (test.type === 'BinaryExpression' && test.operator in NEGATED_OPERATORS) {
        return negatedComparison(test);
      }

      if (test.type === 'UnaryExpression' && test.operator === '!') {
        return textBetween(sourceCode.getFirstToken(test).range[1], test.range[1]);
      }

      if (NEGATABLE_WITHOUT_PARENTHESES.has(test.type)) {
        return `!${sourceCode.getText(test)}`;
      }

      return `!(${sourceCode.getText(test)})`;
    };

    const keptWhenTrue = (node) => {
      const question = sourceCode.getTokenAfter(node.test, { filter: isPunctuator('?') });
      const colon = sourceCode.getTokenAfter(node.consequent, { filter: isPunctuator(':') });
      return textBetween(question.range[1], colon.range[0]);
    };

    const keptWhenFalse = (node) => {
      const colon = sourceCode.getTokenAfter(node.consequent, { filter: isPunctuator(':') });
      return textBetween(colon.range[1], node.range[1]);
    };

    const andForm = (node) =>
      isNull(node.alternate)
        ? `${condition(node.test)} && ${keptWhenTrue(node)}`
        : `${negatedCondition(node.test)} && ${keptWhenFalse(node)}`;

    return {
      ConditionalExpression(node) {
        const hasNullBranch = isNull(node.consequent) || isNull(node.alternate);

        if (!isJsxChild(node.parent) || !hasNullBranch) {
          return;
        }

        context.report({
          node,
          messageId: 'useAnd',
          fix: (fixer) => fixer.replaceText(node, andForm(node)),
        });
      },
    };
  },
};

// The left side of `&&` in a JSX child must be a boolean, because React renders a falsy number
// (`{count && <X />}` shows `0`). Files linted without type information are skipped.
const isBooleanType = (type) =>
  (type.isUnion() ? type.types : [type]).every(
    (member) => (member.flags & ts.TypeFlags.BooleanLike) !== 0,
  );

const booleanJsxCondition = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      notBoolean:
        'The condition before `&&` in JSX must be a boolean, for example `items.length > 0` or `value !== undefined`.',
    },
  },
  create(context) {
    return {
      LogicalExpression(node) {
        if (node.operator !== '&&' || !isJsxChild(node.parent)) {
          return;
        }

        const services = context.sourceCode.parserServices;

        if (!services?.program) {
          return;
        }

        if (!isBooleanType(services.getTypeAtLocation(node.left))) {
          context.report({ node: node.left, messageId: 'notBoolean' });
        }
      },
    };
  },
};

// Functions are arrow functions. Methods of classes and objects stay methods, because they are
// part of a type's shape (and ESLint rules themselves are objects with a `create` method).
const notMethod =
  ":not(MethodDefinition, Property[method=true], Property[kind='get'], Property[kind='set'])";

// A statement spanning several lines (a block, a multi-line declaration or call) gets a blank line
// before and after it, so each step stands apart. One-line statements may stay grouped.
const MULTILINE_STATEMENTS = [
  'multiline-block-like',
  'multiline-const',
  'multiline-let',
  'multiline-expression',
];

/** @type {import('eslint').Linter.Config} */
export const styleRules = {
  plugins: {
    homedex: {
      rules: {
        'returned-object-one-per-line': returnedObjectOnePerLine,
        'no-null-jsx-branch': noNullJsxBranch,
        'boolean-jsx-condition': booleanJsxCondition,
      },
    },
    '@stylistic': stylistic,
  },
  rules: {
    'homedex/returned-object-one-per-line': 'error',
    'homedex/no-null-jsx-branch': 'error',
    'homedex/boolean-jsx-condition': 'error',
    '@stylistic/padding-line-between-statements': [
      'error',
      { blankLine: 'always', prev: MULTILINE_STATEMENTS, next: '*' },
      { blankLine: 'always', prev: '*', next: MULTILINE_STATEMENTS },
    ],
    curly: ['error', 'all'],
    'arrow-body-style': ['error', 'as-needed'],
    'func-style': ['error', 'expression'],
    'prefer-arrow-callback': 'error',
    'no-restricted-syntax': [
      'error',
      {
        selector: `${notMethod} > FunctionExpression`,
        message: 'Use an arrow function instead of a function expression.',
      },
    ],
  },
};

export default defineConfig(
  {
    ignores: [
      'dist/',
      'node_modules/',
      'playwright-report/',
      'test-results/',
      'coverage/',
      'data/',
      'tests/boundaries/fixtures/',
      '.claude/worktrees/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/platform/frontend/**/*.{ts,tsx}', 'src/modules/*/frontend/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  { ...jsxA11y.flatConfigs.recommended, files: ['**/*.tsx'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    ...boundaryRules,
  },
  ...domainRules,
  ...frontendRules,
  {
    files: ['src/platform/frontend/**/*.tsx', 'src/modules/*/frontend/**/*.tsx'],
    ignores: ['**/__tests__/**'],
    ...uiTextRules,
  },
  sharedRules,
  temporalRules,
  moduleTestKitRules,
  moduleSharedRules,
  { files: ['*.js', '*.ts'], languageOptions: { globals: globals.node } },
  { files: ['*.js'], extends: [tseslint.configs.disableTypeChecked] },
  prettier,
  // After prettier, which turns `curly` off; with 'all' the two tools do not conflict.
  { files: ['**/*.{js,ts,tsx}'], ...styleRules },
);

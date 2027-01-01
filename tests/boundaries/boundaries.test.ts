import path from 'node:path';
import tseslint from 'typescript-eslint';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import {
  boundaryRules,
  domainRules,
  frontendRules,
  moduleSharedRules,
  moduleTestKitRules,
  sharedRules,
  styleRules,
  temporalRules,
} from '../../eslint.config.js';

const fixtures = path.join(import.meta.dirname, 'fixtures');

const options: ESLint.Options = {
  cwd: fixtures,
  overrideConfigFile: true,
  overrideConfig: [
    {
      ...boundaryRules,
      files: ['**/*.ts'],
      languageOptions: { parser: tseslint.parser },
      settings: { ...boundaryRules.settings, 'boundaries/root-path': fixtures },
    },
    {
      files: ['**/*.tsx'],
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: { project: './tsconfig.json', tsconfigRootDir: fixtures },
      },
    },
    ...domainRules,
    ...frontendRules,
    sharedRules,
    temporalRules,
    moduleTestKitRules,
    moduleSharedRules,
    styleRules,
  ],
};

const violationsOf = async (file: string): Promise<string[]> => {
  const [result] = await new ESLint(options).lintFiles([file]);
  return (result?.messages ?? []).map((message) => message.ruleId ?? message.message);
};

const fixedOutputOf = async (file: string): Promise<string | undefined> => {
  const [result] = await new ESLint({ ...options, fix: true }).lintFiles([file]);
  return result?.output;
};

describe('lint rules', () => {
  describe('module boundaries', () => {
    it.each([
      'src/platform/backend/ok-platform-internal.ts',
      'src/modules/alpha/ok-platform-api.ts',
      'src/modules/alpha/manifest.ts',
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      'src/platform/backend/bad-imports-module.ts',
      'src/modules/alpha/bad-other-module.ts',
      'src/modules/alpha/bad-platform-internal.ts',
      'src/modules/alpha/bad-backend-api.ts',
      'src/modules/gamma/manifest.ts',
    ])('should reject %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('boundaries/dependencies');
    });
  });

  describe('module layers', () => {
    const frontend = 'src/modules/alpha/frontend';
    const backend = 'src/modules/alpha/backend';

    it.each([
      `${frontend}/ok-entry.ts`,
      `${frontend}/pages/list/ok-page.ts`,
      `${frontend}/components/row/ok-sibling-component.ts`,
      `${frontend}/features/items/ok-feature.ts`,
      `${frontend}/pages/list/ok-text.ts`,
      `${frontend}/components/row/ok-text.ts`,
      `${frontend}/features/items/ok-text.ts`,
      `${backend}/ok-register.ts`,
      `${backend}/domain/notes/ok-domain.ts`,
      `${backend}/routes/ok-routes.ts`,
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      `${frontend}/bad-backend-api.ts`,
      `${frontend}/bad-backend-file.ts`,
      `${frontend}/pages/list/bad-feature-internal.ts`,
      `${frontend}/pages/list/bad-other-page.ts`,
      `${frontend}/components/row/bad-page.ts`,
      `${frontend}/components/row/bad-feature.ts`,
      `${frontend}/features/items/bad-page.ts`,
      `${frontend}/components/row/bad-locale-file.ts`,
      `${frontend}/locales/bad-component.ts`,
      `${backend}/bad-frontend-api.ts`,
      `${backend}/bad-domain-internal.ts`,
      `${backend}/domain/notes/bad-other-domain-internal.ts`,
      `${backend}/domain/notes/bad-routes.ts`,
      `${backend}/routes/bad-domain-internal.ts`,
    ])('should reject %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('boundaries/dependencies');
    });
  });

  describe('module test kits', () => {
    const alpha = 'src/modules/alpha';

    it.each([
      `${alpha}/backend/__tests__/ok-test-kit.ts`,
      `${alpha}/frontend/__tests__/ok-test-kit.ts`,
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it('should reject a test kit outside the module tests', async () => {
      // When / Then
      expect(await violationsOf(`${alpha}/backend/routes/bad-test-kit.ts`)).toContain(
        'no-restricted-imports',
      );
    });

    it("should reject the other side's test kit", async () => {
      // When / Then
      expect(await violationsOf(`${alpha}/backend/__tests__/bad-frontend-test-kit.ts`)).toContain(
        'boundaries/dependencies',
      );
    });
  });

  describe('module shared folder', () => {
    const alpha = 'src/modules/alpha';
    const shared = `${alpha}/shared`;

    it("should allow shared code to import the module's other shared files and #platform/shared", async () => {
      // When / Then
      expect(await violationsOf(`${shared}/ok-own-files.ts`)).toEqual([]);
    });

    it.each([
      `${alpha}/frontend/ok-shared.ts`,
      `${alpha}/frontend/pages/list/ok-shared.ts`,
      `${alpha}/frontend/components/row/ok-shared.ts`,
      `${alpha}/frontend/features/items/ok-shared.ts`,
      `${alpha}/frontend/locales/ok-shared.ts`,
    ])("should allow a module's frontend to import its own shared folder: %s", async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      `${alpha}/backend/ok-shared.ts`,
      `${alpha}/backend/domain/notes/ok-shared.ts`,
      `${alpha}/backend/routes/ok-shared.ts`,
    ])("should allow a module's backend domain and routes to import it: %s", async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([`${shared}/bad-frontend.ts`, `${shared}/bad-backend.ts`])(
      "should reject shared code that imports the module's frontend or backend: %s",
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toContain('boundaries/dependencies');
      },
    );

    it.each([`${shared}/bad-frontend-api.ts`, `${shared}/bad-backend-api.ts`])(
      'should reject shared code that imports #platform/frontend or #platform/backend: %s',
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toContain('boundaries/dependencies');
      },
    );

    it.each([
      `${shared}/bad-other-shared.ts`,
      `${alpha}/frontend/bad-other-shared.ts`,
      `${alpha}/backend/domain/notes/bad-other-shared.ts`,
    ])("should reject another module's shared folder: %s", async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('boundaries/dependencies');
    });

    it("should reject the shared folder in the module's root files, such as the manifest", async () => {
      // When / Then
      expect(await violationsOf(`${alpha}/bad-shared.ts`)).toContain('boundaries/dependencies');
    });

    it('should allow shared code to import a package such as zod', async () => {
      // When / Then
      expect(await violationsOf(`${shared}/ok-package.ts`)).toEqual([]);
    });

    it.each([
      `${shared}/bad-react.ts`,
      `${shared}/bad-react-dom.ts`,
      `${shared}/bad-dev-dependency.ts`,
      `${shared}/bad-server-dependency.ts`,
      `${shared}/bad-component.tsx`,
    ])('should reject a package that one side lacks in shared code: %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('no-restricted-imports');
    });

    it.each([`${shared}/bad-node-prefixed.ts`, `${shared}/bad-node-bare.ts`])(
      'should reject Node built-ins in shared code: %s',
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toContain('no-restricted-imports');
      },
    );

    it.each([
      `${shared}/bad-document.ts`,
      `${shared}/bad-process.ts`,
      `${shared}/bad-local-storage.ts`,
    ])('should reject globals of one side only in shared code: %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('no-restricted-globals');
    });

    it('should allow test tooling in the tests of shared code', async () => {
      // When / Then
      expect(await violationsOf(`${shared}/__tests__/ok-test-tooling.ts`)).toEqual([]);
    });

    it('should allow globals both the browser and Node have in shared code', async () => {
      // When / Then
      expect(await violationsOf(`${shared}/ok-common-globals.ts`)).toEqual([]);
    });
  });

  describe('domains', () => {
    const backend = 'src/platform/backend';

    it.each([
      `${backend}/infrastructure/ok-domain-entrypoint.ts`,
      `${backend}/domain/accounts/ok-own-internal.ts`,
      `${backend}/domain/auth/ok-other-domain-entrypoint.ts`,
      `${backend}/domain/auth/ok-storage-entrypoint.ts`,
      `${backend}/domain/auth/__tests__/ok-test-helper.ts`,
      `${backend}/domain/ok-aggregate.ts`,
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      `${backend}/infrastructure/bad-domain-internal.ts`,
      `${backend}/infrastructure/bad-domain-file.ts`,
      `${backend}/domain/auth/bad-other-domain-internal.ts`,
      `${backend}/domain/auth/bad-infrastructure.ts`,
      `${backend}/domain/auth/bad-storage-internal.ts`,
      `${backend}/domain/auth/bad-routes.ts`,
      `${backend}/domain/bad-aggregate-internal.ts`,
    ])('should reject %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('no-restricted-imports');
    });
  });

  describe('frontend layers', () => {
    const frontend = 'src/platform/frontend';

    it.each([
      `${frontend}/components/panel/ok-sibling-component.ts`,
      `${frontend}/components/panel/ok-text.ts`,
      `${frontend}/pages/home/ok-feature.ts`,
      `${frontend}/pages/home/ok-lib.ts`,
      `${frontend}/pages/home/ok-shared.ts`,
      `${frontend}/features/auth/ok-lib.ts`,
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      `${frontend}/components/panel/bad-page.ts`,
      `${frontend}/components/panel/bad-routes.ts`,
      `${frontend}/components/panel/bad-feature.ts`,
      `${frontend}/components/panel/bad-lib.ts`,
      `${frontend}/pages/home/bad-feature-internal.ts`,
      `${frontend}/pages/home/bad-lib-internal.ts`,
      `${frontend}/features/auth/bad-lib-internal.ts`,
      `${frontend}/features/auth/bad-page.ts`,
      `${frontend}/lib/http/bad-feature.ts`,
    ])('should reject %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('no-restricted-imports');
    });
  });

  describe('shared', () => {
    it.each(['src/platform/shared/bad-frontend.ts', 'src/platform/shared/bad-backend.ts'])(
      'should reject %s',
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toContain('no-restricted-imports');
      },
    );
  });

  describe('Temporal', () => {
    it.each(['src/platform/backend/ok-temporal.ts', 'src/modules/alpha/backend/ok-temporal.ts'])(
      'should allow %s',
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toEqual([]);
      },
    );

    it.each([
      'src/platform/frontend/pages/home/bad-temporal.ts',
      'src/platform/shared/bad-temporal.ts',
      'src/modules/alpha/frontend/bad-temporal.ts',
      'src/modules/alpha/shared/bad-temporal.ts',
      'src/modules/alpha/shared/__tests__/bad-temporal.ts',
    ])('should reject %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toContain('no-restricted-globals');
    });
  });

  describe('style', () => {
    it.each([
      'src/style/ok-returned-object.ts',
      'src/style/ok-arrows-and-methods.ts',
      'src/style/ok-blank-lines.ts',
    ])('should allow %s', async (file) => {
      // When / Then
      expect(await violationsOf(file)).toEqual([]);
    });

    it.each([
      ['src/style/bad-returned-object.ts', 'homedex/returned-object-one-per-line'],
      ['src/style/bad-function-declaration.ts', 'func-style'],
      ['src/style/bad-function-expression.ts', 'no-restricted-syntax'],
      ['src/style/bad-callback-function.ts', 'prefer-arrow-callback'],
      ['src/style/bad-braceless-if.ts', 'curly'],
      ['src/style/bad-braced-arrow.ts', 'arrow-body-style'],
      ['src/style/bad-concise-object.ts', 'homedex/returned-object-one-per-line'],
      ['src/style/bad-missing-blank-line.ts', '@stylistic/padding-line-between-statements'],
    ])('should reject %s with %s', async (file, rule) => {
      // When / Then
      expect(await violationsOf(file)).toContain(rule);
    });
  });

  describe('conditional JSX', () => {
    it('should allow boolean conditions, two-branch ternaries and null outside JSX children', async () => {
      // When / Then
      expect(await violationsOf('src/jsx/ok-conditional.tsx')).toEqual([]);
    });

    it('should rewrite a null alternate as && when a JSX child has one', async () => {
      // Given
      const file = 'src/jsx/bad-null-alternate.tsx';

      // When
      const violations = await violationsOf(file);
      const output = await fixedOutputOf(file);

      // Then
      expect(violations).toEqual(['homedex/no-null-jsx-branch', 'homedex/no-null-jsx-branch']);

      expect(output).toBe(
        `export const NullAlternate = ({ open, hint }: { open: boolean; hint: boolean }) => (
  <div>
    {open && <p>open</p>}
    {(open || hint) && (
      <p>
        hint
      </p>
    )}
  </div>
);
`,
      );
    });

    it('should rewrite a null consequent as && with the negated condition when a JSX child has one', async () => {
      // Given
      const file = 'src/jsx/bad-null-consequent.tsx';

      // When
      const violations = await violationsOf(file);
      const output = await fixedOutputOf(file);

      // Then
      expect(violations).toEqual(['homedex/no-null-jsx-branch', 'homedex/no-null-jsx-branch']);

      expect(output).toBe(
        `export const NullConsequent = ({ amount, searching }: { amount: number | null; searching: boolean }) => (
  <div>
    {amount !== null && (
      <span>
        {amount}
      </span>
    )}
    {!searching && <p>add</p>}
  </div>
);
`,
      );
    });

    it.each(['src/jsx/bad-number-condition.tsx', 'src/jsx/bad-string-condition.tsx'])(
      'should reject %s',
      async (file) => {
        // When / Then
        expect(await violationsOf(file)).toEqual(['homedex/boolean-jsx-condition']);
      },
    );
  });
});

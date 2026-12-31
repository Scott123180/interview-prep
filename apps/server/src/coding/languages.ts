import { type Language, type Signature, SOLUTION_FILES } from '@interview-prep/shared';
import type { RunLimits } from './config.ts';
import { cppMain, goCall, goNodes, goSource, javaCall } from './glue.ts';

/**
 * How each language runs in its container (033 research R5): the files of the run folder, the
 * harness files copied next to them, an optional compile step and the run command. The shell
 * script prints the start marker after compiling, so the time limit counts only the program.
 */

export interface LanguageRun {
  /** Files written to the run folder: the solution and any generated call code. */
  files: Record<string, string>;
  /** Harness files copied from `harness/`. */
  harness: string[];
  compile?: string;
  run: string;
  env: Record<string, string>;
  /** The generated files compiler messages may name, which the person never sees. */
  glue: string[];
}

const JVM = '-XX:+UseSerialGC -XX:TieredStopAtLevel=1';

function typed(language: 'java' | 'cpp' | 'go', code: string, signature: Signature, limits: RunLimits): LanguageRun {
  switch (language) {
    case 'java':
      return {
        files: { 'Solution.java': code, 'Call.java': javaCall(signature) },
        harness: ['Harness.java'],
        compile: `javac -J${JVM.replace(' ', ' -J')} -encoding UTF-8 -nowarn -d /tmp/classes Harness.java Call.java Solution.java`,
        run: `java ${JVM} -Xmx${limits.memoryMb}m -Xss64m -cp /tmp/classes Harness`,
        env: {},
        glue: ['Call.java', 'Harness.java'],
      };
    case 'cpp':
      return {
        files: { 'solution.cpp': code, 'main.cpp': cppMain(signature) },
        harness: ['harness.hpp'],
        // Exactly the flags the image's precompiled <bits/stdc++.h> was built with (D-522).
        compile: 'g++ -std=c++20 -O1 -I/opt/pch -o /tmp/program main.cpp',
        run: '/tmp/program',
        env: {},
        glue: ['main.cpp', 'harness.hpp'],
      };
    case 'go':
      return {
        files: { 'solution.go': goSource(code), 'call.go': goCall(signature), 'nodes.go': goNodes(code) },
        harness: ['harness.go'],
        compile: 'go build -o /tmp/program solution.go call.go nodes.go harness.go',
        run: '/tmp/program',
        env: { GOMEMLIMIT: `${limits.memoryMb}MiB` },
        glue: ['call.go', 'nodes.go', 'harness.go'],
      };
  }
}

/** The run of one language; the typed languages need the neutral signature for their call code. */
export function languageRun(language: Language, code: string, signature: Signature | null, limits: RunLimits): LanguageRun | string {
  const file = SOLUTION_FILES[language];
  const node = `node --max-old-space-size=${limits.memoryMb} --disable-warning=ExperimentalWarning harness.mjs`;
  switch (language) {
    case 'python':
      return { files: { [file]: code }, harness: ['harness.py'], run: 'python -I -S -B -X utf8 harness.py', env: {}, glue: [] };
    case 'typescript':
      return { files: { [file]: code }, harness: ['harness.mjs'], run: `${node} ts`, env: {}, glue: [] };
    case 'javascript':
      return { files: { [file]: code }, harness: ['harness.mjs'], run: `${node} js`, env: {}, glue: [] };
    case 'ruby':
      return { files: { [file]: code }, harness: ['harness.rb'], run: 'ruby harness.rb', env: {}, glue: [] };
    default:
      return signature ? typed(language, code, signature, limits) : 'This problem has no signature for this language.';
  }
}

/** The container's shell script: compile (errors to stderr, then the compile marker), the start marker, the program. */
export function runScript(run: LanguageRun): string {
  const started = 'echo "@@$NONCE {\\"started\\":true}"';
  const compile = run.compile ? `${run.compile} 1>&2 || { echo "@@$NONCE {\\"compile\\":false}"; exit 3; }; ` : '';
  return `${compile}${started}; exec ${run.run}`;
}

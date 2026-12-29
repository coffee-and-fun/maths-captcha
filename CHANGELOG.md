# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.0.0](https://github.com/coffee-and-fun/maths-captcha/compare/v3.1.6...v4.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* Use setConfig or per-call options instead of mutating DEFAULT_CONFIG. Invalid settings, counts and custom questions now throw. Custom question types must match their registered names. Validators reject contradictory answers. TypeScript callers must handle missing operands in question statistics.

### Bug Fixes

* **deps:** update cross-spawn to 7.1.2 in the Jest dependency tree ([a3ba77f](https://github.com/coffee-and-fun/maths-captcha/commit/a3ba77f82713eab9d18ccf2255ffa17b0b62fb4e))
* find arithmetic questions that satisfy narrow result bounds more reliably ([2bb98f9](https://github.com/coffee-and-fun/maths-captcha/commit/2bb98f9b67790c21a23c36f6970594aca4cda1b1))
* round division directly from integer operands and validate answers at the displayed precision ([2bb98f9](https://github.com/coffee-and-fun/maths-captcha/commit/2bb98f9b67790c21a23c36f6970594aca4cda1b1))


### Documentation

* explain how to migrate from 3.x to 4.0 ([2bb98f9](https://github.com/coffee-and-fun/maths-captcha/commit/2bb98f9b67790c21a23c36f6970594aca4cda1b1))

## [3.1.6](https://github.com/coffee-and-fun/maths-captcha/compare/v3.1.5...v3.1.6) (2026-04-20)


### Bug Fixes

* 3.1.5 ([0a89799](https://github.com/coffee-and-fun/maths-captcha/commit/0a897996e2e7d2c7639f82471c582fef4f1c3f20))
* etc etc ([aaf411c](https://github.com/coffee-and-fun/maths-captcha/commit/aaf411c2f02b8969deecbf47b76b0c5f522a3c4e))
* short description of what you fixed ([15352c7](https://github.com/coffee-and-fun/maths-captcha/commit/15352c7c103f799538074955cd7b5da4e56a6a4b))
* trigger release-please ([5d4ba32](https://github.com/coffee-and-fun/maths-captcha/commit/5d4ba32d971ada6a31515a377d664e5365212bfd))

## [3.1.5](https://github.com/coffee-and-fun/maths-captcha/compare/maths-captcha-v3.1.4...maths-captcha-v3.1.5) (2026-04-20)


### Bug Fixes

* etc etc ([aaf411c](https://github.com/coffee-and-fun/maths-captcha/commit/aaf411c2f02b8969deecbf47b76b0c5f522a3c4e))

## [3.1.4](https://github.com/coffee-and-fun/maths-captcha/compare/maths-captcha-v3.1.3...maths-captcha-v3.1.4) (2026-04-20)


### Bug Fixes

* short description of what you fixed ([15352c7](https://github.com/coffee-and-fun/maths-captcha/commit/15352c7c103f799538074955cd7b5da4e56a6a4b))
* trigger release-please ([5d4ba32](https://github.com/coffee-and-fun/maths-captcha/commit/5d4ba32d971ada6a31515a377d664e5365212bfd))

## [3.0.0] - 2026-04-19

Version 3 is a clean rewrite of the library. The public API is unchanged, so existing code keeps working without changes.

### Added

- New question types beyond basic arithmetic:
  - `power` — squares, cubes, and integer square roots (`5^2`, `√64`)
  - `percentage` — `25% of 80` style questions with whole-number answers
  - `pemdas` — three-operand expressions with order of operations and optional parentheses
  - `solve-x` — simple linear equations such as `2x + 3 = 11`
  - `sequence` — arithmetic and geometric progressions (`2, 4, 6, 8, ?`)
- Modulo (`%`) added to the arithmetic operation set
- `QUESTION_TYPES` config option to choose which types are produced
- `registerQuestionType(name, generator)` for plugging in your own question type
- `unregisterQuestionType(name)` and `listQuestionTypes()` companions
- `resetConfig()` to restore default settings
- TypeScript declarations (`index.d.ts`)
- `engines` field in `package.json` declares Node 16 as the minimum
- `exports` and `files` fields so npm publishes only the runtime code

### Changed

- The codebase is split into small focused modules under `src/`. The single 500-line `index.js` is now a 28-line barrel that re-exports everything.
- `generateQuestionWithConstraints` now uses up to 100 attempts when filtering by result bounds (was 10), removing a flaky failure when constraints rejected most candidates.
- Question objects now include a `type` field. Some types also include a `style` field.
- README rewritten in plain English with examples for every question type.

### Fixed

- `package.json` `v2` script ran `v1.test.js` by mistake; it now runs `v2.test.js`. A `v3` script has been added.
- `generateQuestionWithConstraints` no longer mutates global config during execution, so it is safe to call concurrently.
- `validateAnswerWithFeedback` no longer crashes when given `null` or `undefined`.
- `.gitignore` cleaned up and now includes `.DS_Store`.

## [2.0.0] - 2025-07-16

### Added

- `generateMultipleQuestions(count)` for batch generation
- `generateQuestionWithConstraints(options)` to constrain operations, number range and result bounds
- `validateAnswerFlexible(question, answer)` accepts equivalent decimal forms (`4`, `4.0`, `4.00`)
- `validateAnswerWithFeedback(question, answer)` returns a detailed result object
- `validateAnswers(pairs)` for batch validation
- `validateAnswerStrict(question, answer)` exposes the original strict behaviour by name
- `getQuestionStats(question)` and a difficulty score from 1 to 10
- `setConfig` / `getConfig` for runtime configuration
- `normalizeNumericString` helper

### Changed

- Question objects now include `numericAnswer`, `operation`, and `operands` fields alongside `question` and `answer`.

## [1.x] - Initial releases

- `generateRandomMathQuestion()` produces a single arithmetic question
- `validateAnswer(question, answer)` checks the user input
- `checkIfSolvedCorrectly(question, answer)` alias for `validateAnswer`

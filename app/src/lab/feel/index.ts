/* The feel meter: scores the designer's written feel targets from a run's
 * event log. `createFeelRecorder().onStep` goes to `simulate`; `aggregate`
 * turns many runs' `RunFeel` into one `FeelReport`. */

export { aggregate, bandScore, renderReport, scoreOf, transitions, valueOf } from "./aggregate";
export type { FeelReport, FloorShape, LineReport, Measure } from "./aggregate";
export { BANDS, FEEL_LINES, FEEL_SETTINGS, OPEN_QUESTIONS } from "./lines";
export type { Band, FeelLine, OpenQuestion } from "./lines";
export { measureRun } from "./measure";
export type { FloorFeel, RunFeel, RunMeta, TurnFeel } from "./measure";
export { createFeelRecorder, turnSlack } from "./recorder";
export type { FeelRecorder, FeelRecorderOptions } from "./recorder";
export { discordantPairs, spearman } from "./rank";
export { searchSlack, slackOf } from "./slack";
export { reviveStep, toFeelStep } from "./steps";
export type { FeelStep } from "./steps";

/* Replay a recorded run on the engine of the commit that recorded it, and
 * write the feel meter's steps for it.
 *
 * A run file replays only on the rules and card list it names, so this script
 * is run inside a checkout of that commit, with that checkout's tsconfig, and
 * imports that checkout's engine by path. The one thing it takes from today's
 * tree is `lab/feel/steps.ts`, which imports nothing and is duck-typed for
 * exactly this: old states and events go through the same reader as new ones.
 *
 *   git worktree add /scratch/wt/12 e27d5a3
 *   ln -s <this checkout>/app/node_modules /scratch/wt/12/app/node_modules
 *   cd /scratch/wt/12/app && node_modules/.bin/tsx --tsconfig tsconfig.json \
 *     <this checkout>/app/src/cli/lab/feel-dump-steps.ts \
 *     /scratch/wt/12/app design/playtests/12-seed-12.json out.json 12 e27d5a3 20000
 *
 * The last argument is the slack search's limit in engine calls a turn
 * (`lab/feel/slack.ts`); leave it out to skip the search.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { searchSlack, stateKey, type SlackEngine } from "../../../app/src/lab/feel/slack";
import { distinctChoices, toFeelStep, type FeelRequirement, type FeelStep } from "../../../app/src/lab/feel/steps";

type Bag = Record<string, unknown>;
type Fn = (...args: unknown[]) => unknown;

const bag = (v: unknown): Bag => (typeof v === "object" && v !== null ? (v as Bag) : {});
const fn = (v: unknown): Fn | null => (typeof v === "function" ? (v as Fn) : null);
const num = (v: unknown): number => (typeof v === "number" ? v : 0);

async function main(): Promise<void> {
  const [appRoot, runPath, outPath, id, commit, slackArg] = process.argv.slice(2);
  const slackLimit = slackArg === undefined ? null : Number(slackArg);
  if (!appRoot || !runPath || !outPath) throw new Error("usage: feel-dump-steps <appRoot> <run.json> <out.json> [id] [commit]");

  const engine = bag(await import(join(appRoot, "src/domain/engine.ts")));
  const setup = bag(await import(join(appRoot, "src/domain/setup.ts")));
  const queries = bag(await import(join(appRoot, "src/domain/queries.ts")));
  const content = bag(await import(join(appRoot, "src/content/index.ts")));
  const moves = bag(await import(join(appRoot, "src/sim/moves.ts")).catch(() => ({})));

  const execute = fn(engine.execute);
  const createInitialState = fn(setup.createInitialState);
  if (!execute || !createInitialState) throw new Error("this checkout has no execute or createInitialState");
  const statPool = fn(queries.statPool);
  const legalCommands = fn(moves.legalCommands);
  const requirementAt = fn(queries.thresholdRequirement);
  const targetAt = fn(queries.thresholdTarget);

  /** A threshold's requirement in whichever shape this commit prints it. */
  const requirementOf = (state: unknown, threshold: unknown): FeelRequirement => {
    const t = bag(threshold);
    if (requirementAt) {
      const r = bag(requirementAt(state, threshold));
      return { oomph: num(r.oomph), scramble: num(r.scramble) };
    }
    if (t.requires !== undefined) return { oomph: num(bag(t.requires).oomph), scramble: num(bag(t.requires).scramble) };
    // Rules 0.1: one stat and one value, and a query for the value a held card moves.
    const value = targetAt ? num(targetAt(state, threshold)) : num(t.value);
    return /oomph|power/i.test(String(t.stat)) ? { oomph: value, scramble: 0 } : { oomph: 0, scramble: value };
  };

  const thresholdsOf = (state: unknown): FeelRequirement[] => {
    const room = bag(bag(state).activeRoom);
    const all: unknown[] = Array.isArray(room.challenges)
      ? room.challenges.flatMap((c) => (Array.isArray(bag(c).thresholds) ? (bag(c).thresholds as unknown[]) : []))
      : Array.isArray(room.thresholds)
        ? room.thresholds
        : [];
    return all.filter((t) => bag(t).clears === true && bag(t).fleeFree !== true).map((t) => requirementOf(state, t));
  };

  const searchEngine: SlackEngine<unknown, unknown> = {
    legal: (s) => (legalCommands ? (legalCommands(s) as unknown[]) : []),
    apply: (s, c) => {
      const r = bag(execute(s, c));
      return r.ok === true ? r.state : null;
    },
    inPlay: (s) => bag(s).phase === "Play",
    resting: (s) => bag(s).pending === null || bag(s).pending === undefined,
    pool: (s) => {
      const p = bag(statPool ? statPool(s) : {});
      return { oomph: num(p.oomph), scramble: num(p.scramble) };
    },
    thresholds: thresholdsOf,
    endsPlay: (c) => bag(c).type === "END_PLAY",
    key: stateKey,
  };

  /** The legal list, or null on a commit whose generator throws or does not exist. */
  const legalOrNull = (s: unknown): unknown[] | null => {
    try {
      return legalCommands ? (legalCommands(s) as unknown[]) : null;
    } catch {
      return null;
    }
  };

  const file = bag(JSON.parse(readFileSync(runPath, "utf8")));
  const run = bag(file.run);
  const commands = Array.isArray(run.commands) ? run.commands : [];
  // The checker's one change: a run recorded in simplified mode is set up in simplified mode.
  const setupOptions = run.simplified === undefined ? [] : [{ simplified: run.simplified }];
  const [initial] = createInitialState(num(run.seed), content.CARD_CONTENT, ...setupOptions) as [unknown];

  const steps: FeelStep[] = [];
  let state = initial;
  let rejectedAt: number | null = null;
  let rejection: string | null = null;
  for (const [index, command] of commands.entries()) {
    const legal = legalOrNull(state);
    const result = bag(execute(state, command));
    if (result.ok !== true) {
      rejectedAt = index;
      rejection = String(bag(result.reason).message);
      break;
    }
    const events = Array.isArray(result.events) ? result.events : [];
    const endsRoom = events.some((e) => bag(e).type === "ROOM_CLEARED" || bag(e).type === "ROOM_FLED");
    const pool = endsRoom && statPool ? bag(statPool(state)) : null;
    const opensPlay = bag(state).phase !== "Play" && bag(result.state).phase === "Play";
    steps.push(
      toFeelStep(state, command, result.state, events, {
        legal: legal ? legal.length : null,
        distinct: legal ? distinctChoices(legal) : null,
        pool: pool ? { oomph: num(pool.oomph), scramble: num(pool.scramble) } : null,
        thresholds: endsRoom ? thresholdsOf(state) : null,
        ...(opensPlay && slackLimit !== null ? { slack: searchSlack(result.state, searchEngine, slackLimit) } : {}),
      }),
    );
    state = result.state;
  }

  const final = bag(state);
  const out = {
    id: id ?? null,
    commit: commit ?? null,
    rules: file.rules ?? null,
    cards: file.cards ?? null,
    kit: file.kit ?? null,
    seed: num(run.seed),
    commands: commands.length,
    replayed: steps.length,
    rejectedAt,
    rejection,
    /** The run file's own record of where the run stood, against where the replay ended. */
    file: { floor: file.floor ?? null, turn: file.turn ?? null, phase: file.phase ?? null, outcome: file.outcome ?? null },
    final: { floor: final.floor ?? null, turn: final.turn ?? null, phase: final.phase ?? null, outcome: final.outcome ?? null },
    steps,
  };
  writeFileSync(outPath, `${JSON.stringify(out)}\n`);
  process.stdout.write(
    `${String(id)} @ ${String(commit)}: ${String(steps.length)}/${String(commands.length)} commands` +
      `${rejectedAt === null ? "" : `, REFUSED at ${String(rejectedAt)}: ${String(rejection)}`}; file ${JSON.stringify(out.file)} replay ${JSON.stringify(out.final)}\n`,
  );
}

void main();

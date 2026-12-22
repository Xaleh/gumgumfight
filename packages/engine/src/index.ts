export * from './types';
export * from './engine';
export * from './actions';
export { chooseBotAction as chooseSimpleBotAction } from './bot/simple';
export { BOT_PERSONALITIES, type BotPersonality, isBotPersonality, PERSONALITY_WEIGHTS, personalityWeights, SIMPLE_STYLES, type SimpleStyle } from './bot/personality';
export { BOT_LEVELS, type BotExplanation, type BotLevel, botPlannerOptions, chooseBotAction, isBotLevel, LEVELS as BOT_LEVEL_OPTIONS, planAction, type PlannerOptions, plannerOptions, resetPlanner, sameAction, scoreDecision, type DecisionScore, type ScoredLine, type TurnLine, turnLines } from './bot/planner';
export {
  accuracyOf,
  ANALYSIS_LIMITS,
  ANALYSIS_VERSION,
  AnalysisError,
  type AnalysisOptions,
  type AnalysisSeverity,
  type AnalysisTag,
  analyzeReplay,
  decisionIndexes,
  type DecisionReview,
  isDecision,
  LOSS_CAP,
  type MatchAnalysis,
  type PlayerAnalysis,
  reviewDecision,
  severityOf,
  summarizeAnalysis,
} from './bot/analysis';
export { DEFAULT_WEIGHTS as BOT_WEIGHTS, type EvalTerms, evaluate, evaluateTerms, levelWeights, nextTurnPlay, TEAM_WEIGHTS, type Weights as BotWeights } from './bot/evaluate';
export { type Clock, clock, clockDanger, DEFAULT_CLOCK, turnsToKill } from './bot/clock';
export {
  ARCHETYPE_WEIGHTS,
  ARCHETYPES,
  type Archetype,
  ATTACK_TARGETS,
  type AttackTarget,
  CARD_ROLES,
  type CardRole,
  type DeckProfile,
  donInPlay,
  GAME_PLANS,
  type GamePlan,
  type HoldRule,
  keepHand,
  type MatchupPlan,
  type MatchupRule,
  opponentLeader,
  type PlanStep,
  profileWeights,
  validateProfile,
} from './bot/profile';
export { counterChance, type DeckGuess, deckGuessFrom, type GuessCard, handModel, type HandModel, validateDeckGuess } from './bot/handguess';
export { applyWorld, type LookaheadOptions, lookaheadSamples, lookaheadValues, pickLine, playOpponentTurn, sampleWorld, SWITCH_Z, type World } from './bot/lookahead';
export {
  automationStatus,
  buildCardDef,
  type CardDiagnosis,
  detectKeywords,
  diagnoseCard,
  forEngine,
  gapPattern,
  type GapStage,
  type LineDiagnosis,
  hasScript,
  manualAbilities,
  needsManual,
  parseCard,
  splitEffects,
  CARD_SCRIPTS,
  type AutomationStatus,
} from './cards';
export { translateToPt, type Translation } from './i18n/pt';
export { translateCardPt, type CardTranslation } from './i18n/render';
export * from './deck';
export * from './handtest';
export * from './suggest';
export * from './formats';
export * from './sealed';
export * from './draft';
export * from './cube';
export type { RngHolder } from './rng';
export { normalizeTypeQuotes } from './text';
export * from './view';
export * from './art';
export * from './status';
export * from './replay';
export * from './clip';
export { createScenario, passiveAction, type ScenarioCard, type ScenarioSide, type ScenarioSpec } from './scenario';
export {
  buildChallenge,
  type ChallengeDefense,
  type ChallengeGoal,
  type ChallengeMove,
  challengeRivalAction,
  type ChallengeRun,
  type ChallengeSpec,
  type ChallengeStatus,
  challengeStatus,
  playMoves,
  resolveMove,
  revealedLifeOf,
  runChallenge,
  type ScriptedAttack,
  SOLVER,
} from './challenge';
export {
  type AnalyzeAsyncOptions,
  type AnalyzeOptions,
  analyzeChallenge,
  analyzeChallengeAsync,
  type ChallengeAnalysis,
  measuredLevel,
  PLAN_CAP,
} from './challenge-solver';
export { applyErrata, errataFor, ERRATA, type Errata, fixCard } from './errata';
export { applySourceFixes, SOURCE_FIXES, SOURCE_TEXT_FIXES, type SourceFix } from './source-fixes';
export { freshTrigger, MOTION_SPOT_MS, motionHoldMs, type TriggerHit } from './motion';
export {
  createSandbox,
  donDeckOf,
  parseSandboxSpec,
  replayTurnStarts,
  type ReplayTurnStart,
  SANDBOX_LIMITS,
  sandboxCards,
  sandboxConfig,
  sandboxDeck,
  sandboxFromState,
  type SandboxIssue,
  type SandboxIssueCode,
  sandboxIssues,
  type SandboxSide,
  type SandboxSpec,
} from './sandbox';

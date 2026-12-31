// Public interface of the coding module (021, 033): the container runner and its service, config, problems.
export { CODING_CONFIG_FILE, CODING_IMAGES_FILE, type ImageSpec, LANGUAGE_IMAGE, loadCodingConfig, loadCodingImages, type RunLimits, runLimits } from './config.ts';
export { readCodingProblem } from './problems.ts';
export { type CodeRunner, createRunner, type RunInput, type RunOutcome } from './runner.ts';
export { type CodingService, createCodingService, NO_RUNTIME_MESSAGE, notSetUpMessage } from './service.ts';
export { type Exec, execTool, offlineExec } from './exec.ts';

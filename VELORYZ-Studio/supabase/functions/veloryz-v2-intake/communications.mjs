import {milestoneModel} from './milestone-model.mjs';
import {milestoneEmail} from './milestone-email.mjs';
import {projectDocumentInput} from './project-document-input.mjs';
export {e as escapeHtml} from './milestone-model.mjs';
export async function onboardingMail(project,code,expires){return milestoneEmail(await milestoneModel(projectDocumentInput(project)),{code,expires});}

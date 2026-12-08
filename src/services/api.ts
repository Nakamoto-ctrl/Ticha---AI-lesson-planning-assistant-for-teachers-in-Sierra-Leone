import type {EditAction, LessonInput} from '../types';

const SESSION_KEY = 'edubridge_anon_session_id';

// Anonymous per-browser session token used strictly for server rate limiting
function getAnonymousSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export interface GeneratePlanResponse {
  text: string;
}

async function postPlanRequest(payload: Record<string, unknown>): Promise<string> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You appear to be offline. Connect to the internet to generate a new lesson plan.');
  }

  const response = await fetch('/api/generate-plan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-Id': getAnonymousSessionId(),
    },
    body: JSON.stringify(payload),
  });

  let data: {text?: string; error?: string} = {};
  try {
    data = (await response.json()) as {text?: string; error?: string};
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    throw new Error(data.error || 'Could not generate the lesson plan. Please try again.');
  }

  if (!data.text) {
    throw new Error('Received an empty response. Please try again.');
  }

  return data.text;
}

export function requestLessonPlan(lessonInput: LessonInput): Promise<string> {
  return postPlanRequest({
    mode: 'generate',
    lessonInput,
  });
}

export function requestPlanEdit(
  editAction: EditAction,
  previousPlan: string,
  lessonInput: LessonInput,
): Promise<string> {
  return postPlanRequest({
    mode: 'edit',
    editAction,
    previousPlan,
    lessonInput,
  });
}

export function requestFollowUpChat(
  freeMessage: string,
  previousPlan?: string,
): Promise<string> {
  return postPlanRequest({
    mode: 'chat',
    freeMessage,
    previousPlan: previousPlan ?? '',
  });
}

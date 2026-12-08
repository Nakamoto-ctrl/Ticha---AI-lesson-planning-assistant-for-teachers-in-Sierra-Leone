import type {EditAction, EvaluationLogEntry, FeedbackTick} from '../types';

const STORAGE_KEY = 'edubridge_eval_logs_v1';

// Read all anonymous evaluation records from localStorage
export function getEvaluationLogs(): EvaluationLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as EvaluationLogEntry[];
  } catch {
    return [];
  }
}

function saveEvaluationLogs(logs: EvaluationLogEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors gracefully on low-end devices
  }
}

// Create an initial anonymous record when a lesson plan is generated
export function createPlanLogEntry(classLevel: string, subject: string): string {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: EvaluationLogEntry = {
    id,
    timestamp: new Date().toISOString(),
    classLevel,
    subject,
    rating: null,
    ticks: [],
    comment: '',
    usedEditButtons: false,
    editButtonsPressed: [],
  };
  const logs = getEvaluationLogs();
  logs.unshift(entry);
  saveEvaluationLogs(logs);
  return id;
}

// Record anonymous rating, ticks, and optional comment (never store names)
export function updatePlanRating(
  logId: string,
  rating: number,
  ticks: FeedbackTick[],
  comment: string,
): void {
  const logs = getEvaluationLogs();
  const idx = logs.findIndex((item) => item.id === logId);
  if (idx === -1) return;

  logs[idx] = {
    ...logs[idx],
    rating,
    ticks: [...ticks],
    comment: comment.trim().slice(0, 300),
  };
  saveEvaluationLogs(logs);
}

// Record whenever a teacher presses one of the quick-reply edit buttons
export function recordEditButtonUsage(logId: string, action: EditAction): void {
  const logs = getEvaluationLogs();
  const idx = logs.findIndex((item) => item.id === logId);
  if (idx === -1) return;

  const existing = logs[idx];
  const updatedButtons = existing.editButtonsPressed.includes(action)
    ? existing.editButtonsPressed
    : [...existing.editButtonsPressed, action];

  logs[idx] = {
    ...existing,
    usedEditButtons: true,
    editButtonsPressed: updatedButtons,
  };
  saveEvaluationLogs(logs);
}

export function clearEvaluationLogs(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

// Neutralize spreadsheet formula prefixes and quote safely for CSV export
function escapeCsvCell(value: string | number | boolean): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildEvaluationCsv(logs: EvaluationLogEntry[]): string {
  const headers = [
    'Timestamp',
    'Class',
    'Subject',
    'Rating (1-5)',
    'Matches curriculum',
    'Easy to use',
    'Saved me time',
    'Contains an error',
    'Used edit buttons',
    'Edit buttons pressed',
    'Comment',
  ];

  const rows = logs.map((log) => [
    log.timestamp,
    log.classLevel,
    log.subject,
    log.rating ?? '',
    log.ticks.includes('Matches curriculum') ? 'Yes' : 'No',
    log.ticks.includes('Easy to use') ? 'Yes' : 'No',
    log.ticks.includes('Saved me time') ? 'Yes' : 'No',
    log.ticks.includes('Contains an error') ? 'Yes' : 'No',
    log.usedEditButtons ? 'Yes' : 'No',
    log.editButtonsPressed.join('; '),
    log.comment,
  ]);

  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
}

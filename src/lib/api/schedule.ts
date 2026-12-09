import { SCHEDULE_API_URL, type ScheduleEvent, type WeeklySchedule } from '#data/schedule.ts';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FETCH_TIMEOUT_MS = 15_000;

function parseIsoDateMs(dateStr: unknown): number | null {
	if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) return null;
	const [year, month, day] = dateStr.split('-').map(Number);
	const dt = new Date(Date.UTC(year, month - 1, day));
	if (dt.getUTCFullYear() !== year || dt.getUTCMonth() + 1 !== month || dt.getUTCDate() !== day) {
		return null;
	}
	return dt.getTime();
}

function normalizeEvent(raw: unknown): ScheduleEvent | null {
	if (!raw || typeof raw !== 'object') return null;
	const item = raw as Record<string, unknown>;
	if (parseIsoDateMs(item.date) === null || typeof item.title !== 'string') return null;
	return {
		date: item.date as string,
		dayOfWeek: typeof item.dayOfWeek === 'string' ? item.dayOfWeek : '',
		title: item.title,
		location: typeof item.location === 'string' ? item.location : '',
		startTime: typeof item.startTime === 'string' ? item.startTime : null,
		endTime: typeof item.endTime === 'string' ? item.endTime : null,
		isAllDay: Boolean(item.isAllDay)
	};
}

export async function getWeeklySchedule(): Promise<WeeklySchedule> {
	const res = await fetch(SCHEDULE_API_URL, {
		headers: {
			accept: 'application/json'
		},
		signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
	});
	if (!res.ok) {
		throw new Error(`Failed to fetch schedule (${res.status})`);
	}

	const contentType = res.headers.get('content-type') ?? '';
	if (!contentType.includes('application/json')) {
		const body = await res.text();
		const snippet = body
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
			.slice(0, 200);
		throw new Error(`Schedule API returned non-JSON (${contentType}): ${snippet}`);
	}

	const data = (await res.json()) as WeeklySchedule;
	const startMs = parseIsoDateMs(data?.range?.start);
	const endMs = parseIsoDateMs(data?.range?.end);
	if (startMs === null || endMs === null || startMs > endMs || !Array.isArray(data.events)) {
		throw new Error('Invalid schedule payload');
	}

	const events = data.events
		.map(normalizeEvent)
		.filter((event): event is ScheduleEvent => event !== null);

	return {
		range: {
			start: data.range.start,
			end: data.range.end
		},
		events
	};
}

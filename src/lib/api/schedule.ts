import { SCHEDULE_API_URL, type WeeklySchedule } from '#data/schedule.ts';

export async function getWeeklySchedule(): Promise<WeeklySchedule> {
	const res = await fetch(SCHEDULE_API_URL, {
		headers: {
			accept: 'application/json'
		}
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
	if (!data?.range?.start || !data?.range?.end || !Array.isArray(data.events)) {
		throw new Error('Invalid schedule payload');
	}

	return data;
}

import { error, json } from '@sveltejs/kit';
import { getWeeklySchedule } from '#lib/api/schedule.ts';

export const GET = async ({ setHeaders }): Promise<Response> => {
	try {
		const schedule = await getWeeklySchedule();
		setHeaders({
			'cache-control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600'
		});
		return json(schedule);
	} catch (e) {
		console.error(e);
		error(500, 'Unable to fetch weekly schedule');
	}
};

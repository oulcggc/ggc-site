import { error, json } from '@sveltejs/kit';
import { getWeeklySchedule } from '#lib/api/schedule.ts';
import type { RequestHandler } from './$types';

const FRESH_CACHE_CONTROL = 'public, max-age=300, s-maxage=900, stale-while-revalidate=600';
const STALE_CACHE_CONTROL = 'public, max-age=86400';

export const GET: RequestHandler = async ({ url, platform }) => {
	const cache = platform?.caches?.default;
	const freshKey = new Request(`${url.origin}${url.pathname}`);
	const staleKey = new Request(`${url.origin}${url.pathname}?stale=1`);

	if (cache) {
		try {
			const cached = await cache.match(freshKey);
			if (cached) return cached;
		} catch (e) {
			console.error('Schedule cache read failed:', e);
		}
	}

	try {
		const schedule = await getWeeklySchedule();
		const response = json(schedule, {
			headers: { 'cache-control': FRESH_CACHE_CONTROL }
		});

		if (cache) {
			const staleResponse = json(schedule, {
				headers: { 'cache-control': STALE_CACHE_CONTROL }
			});
			const writes = Promise.all([
				cache.put(freshKey, response.clone()),
				cache.put(staleKey, staleResponse)
			]).catch((e) => {
				console.error('Schedule cache write failed:', e);
			});
			if (platform?.ctx?.waitUntil) {
				platform.ctx.waitUntil(writes);
			} else {
				await writes;
			}
		}

		return response;
	} catch (e) {
		console.error(e);
		if (cache) {
			try {
				const stale = await cache.match(staleKey);
				if (stale) {
					const fallback = new Response(stale.body, stale);
					fallback.headers.set('cache-control', 'public, max-age=60');
					return fallback;
				}
			} catch (cacheErr) {
				console.error('Schedule stale cache read failed:', cacheErr);
			}
		}
		error(500, 'Unable to fetch weekly schedule');
	}
};

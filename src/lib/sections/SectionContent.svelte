<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import type { ScheduleEvent, WeeklySchedule } from '#data/schedule.ts';
	import ScheduleSlot from '#lib/ui/ScheduleSlot.svelte';
	import RiCalendarTodoFill from '~icons/ri/calendar-todo-fill';

	const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'] as const;
	const SKELETON_DAYS = ['月', '火', '水', '木', '金'] as const;

	const ACTIVITY_TYPES = [
		{ name: '共通語学', detail: 'みんなで同じ言語を学びます。' },
		{ name: '個別発表', detail: '部員が語学や言語学について教えあいます。' },
		{ name: '参加型企画', detail: 'ことばに関するゲームなど、参加型の企画をみんなで楽しみます。' }
	];

	type DayColumn = {
		date: string;
		shortDate: string;
		dayOfWeek: string;
		events: ScheduleEvent[];
	};

	let schedulePromise = $state<Promise<WeeklySchedule> | null>(null);

	async function fetchSchedule(): Promise<WeeklySchedule> {
		const res = await fetch(resolve('/api/schedule'));
		if (!res.ok) throw new Error('Failed to load schedule');
		return (await res.json()) as WeeklySchedule;
	}

	onMount(() => {
		schedulePromise = fetchSchedule();
	});

	function parseUtcDate(dateStr: string): Date {
		const [year, month, day] = dateStr.split('-').map(Number);
		return new Date(Date.UTC(year, month - 1, day));
	}

	function formatUtcDateKey(dt: Date): string {
		const year = dt.getUTCFullYear();
		const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
		const day = String(dt.getUTCDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	}

	function formatShortDate(dt: Date): string {
		return `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
	}

	function formatRangeLabel(range: WeeklySchedule['range']): string {
		const start = parseUtcDate(range.start);
		const end = parseUtcDate(range.end);
		const startYear = start.getUTCFullYear();
		const endYear = end.getUTCFullYear();
		const endDate =
			endYear !== startYear ? `${endYear}/${formatShortDate(end)}` : formatShortDate(end);
		return `${startYear}/${formatShortDate(start)} (${DAY_NAMES[start.getUTCDay()]}) – ${endDate} (${DAY_NAMES[end.getUTCDay()]})`;
	}

	function buildWeekColumns(schedule: WeeklySchedule): DayColumn[] {
		const eventsByDate: Record<string, ScheduleEvent[]> = {};
		for (const event of schedule.events) {
			(eventsByDate[event.date] ??= []).push(event);
		}

		const columns: DayColumn[] = [];
		const current = parseUtcDate(schedule.range.start);
		const end = parseUtcDate(schedule.range.end);

		for (let i = 0; i < 7 && current.getTime() <= end.getTime(); i++) {
			const date = formatUtcDateKey(current);
			const dow = current.getUTCDay();
			const events = eventsByDate[date] ?? [];
			if ((dow !== 0 && dow !== 6) || events.length > 0) {
				columns.push({
					date,
					shortDate: formatShortDate(current),
					dayOfWeek: DAY_NAMES[dow],
					events
				});
			}
			current.setUTCDate(current.getUTCDate() + 1);
		}

		return columns;
	}
</script>

<h2>活動内容</h2>

<p class="lead">
	平日の夜、豊中・箕面の両キャンパスで活動しています。出入り自由で、途中からの参加も歓迎です。
</p>

{#snippet scheduleSkeleton()}
	<div class="schedule-wrap" aria-busy="true">
		<p class="range skeleton-text" aria-hidden="true"></p>
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						{#each SKELETON_DAYS as day (day)}
							<th>{day}</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					<tr>
						{#each SKELETON_DAYS as day (day)}
							<td><div class="skeleton-slot" aria-hidden="true"></div></td>
						{/each}
					</tr>
				</tbody>
			</table>
		</div>
	</div>
{/snippet}

{#if !schedulePromise}
	{@render scheduleSkeleton()}
{:else}
	{#await schedulePromise}
		{@render scheduleSkeleton()}
	{:then schedule}
		{@const week = buildWeekColumns(schedule)}
		<div class="schedule-wrap">
			<p class="range">{formatRangeLabel(schedule.range)}の予定</p>
			<div class="table-scroll">
				<table>
					<thead>
						<tr>
							{#each week as day (day.date)}
								<th>
									<span class="day">{day.dayOfWeek}</span>
									<span class="date">{day.shortDate}</span>
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						<tr>
							{#each week as day (day.date)}
								<td>
									{#if day.events.length === 0}
										<p class="empty">予定なし</p>
									{:else}
										<div class="slots">
											{#each day.events as event, i (`${event.date}-${event.title}-${i}`)}
												<ScheduleSlot {event} />
											{/each}
										</div>
									{/if}
								</td>
							{/each}
						</tr>
					</tbody>
				</table>
			</div>
		</div>
	{:catch}
		<p class="error">予定を取得できませんでした。最新の予定は下のリンクやSNSをご確認ください。</p>
	{/await}
{/if}

<h3>活動の種類</h3>
<dl>
	{#each ACTIVITY_TYPES as { name, detail } (name)}
		<dt>{name}</dt>
		<dd>{detail}</dd>
	{/each}
</dl>

<p class="notice">
	※各回の内容は週ごとに変わります。実際にご参加の際は、Instagram・LINEオープンチャット等のSNSで最新情報をご確認ください。
</p>

<a
	href="https://sites.google.com/view/ggccalendar/%E3%83%9B%E3%83%BC%E3%83%A0"
	target="_blank"
	class="text"
>
	<RiCalendarTodoFill height="1.5em" />
	リアルタイム予定表（Googleカレンダー）
</a>

<style>
	a.text {
		display: inline-flex;
		justify-content: center;
		align-items: center;
		gap: 0.2em;
		text-decoration: none;
		color: var(--color-theme);
		position: relative;
		transition: color 0.2s ease-in-out;
		margin: 0 auto;
		width: fit-content;
	}

	a.text::after {
		content: '';
		display: block;
		position: absolute;
		width: 0;
		height: 2px;
		bottom: 0;
		background: currentColor;
		transition: width 0.3s ease-in-out;
	}

	a.text:hover::after {
		width: 100%;
	}

	.schedule-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5em;
		width: 100%;
		max-width: 100%;
	}

	.table-scroll {
		max-width: 100%;
		overflow-x: auto;
	}

	.range {
		margin: 0;
		font-weight: bold;
		color: var(--color-theme);
		text-align: center;
	}

	table {
		border-collapse: collapse;
	}

	th,
	td {
		border: 1px solid #ddd;
		padding: 0.5em;
	}

	th .date {
		display: block;
		font-size: 0.8em;
		font-weight: normal;
		color: #666;
	}

	td {
		vertical-align: top;
		min-width: 8em;
	}

	.slots {
		display: flex;
		flex-direction: column;
		gap: 0.4em;
	}

	.empty,
	.error {
		margin: 0;
		color: #666;
		text-align: center;
	}

	.empty {
		font-size: 0.9em;
		padding: 0.5em 0;
	}

	.skeleton-text,
	.skeleton-slot {
		background: linear-gradient(90deg, #eee 25%, #f5f5f5 50%, #eee 75%);
		background-size: 200% 100%;
		animation: shimmer 1.4s ease-in-out infinite;
		border-radius: 0.3em;
	}

	.skeleton-text {
		width: 14em;
		height: 1.2em;
	}

	.skeleton-slot {
		height: 4.5em;
	}

	@keyframes shimmer {
		0% {
			background-position: 200% 0;
		}
		100% {
			background-position: -200% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton-text,
		.skeleton-slot {
			animation: none;
		}
	}

	@media (max-width: 800px) {
		table {
			writing-mode: vertical-lr;
		}
		th,
		td {
			writing-mode: horizontal-tb;
		}

		th {
			padding: 0.25em;
		}

		td {
			min-width: 20%;
			min-height: 5em;
		}
	}

	.notice {
		font-size: 1.2em;
		text-align: center;
	}

	h3 {
		margin-top: 1.5em;
	}

	.lead {
		text-align: center;
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.5em 1em;
		margin: 0 auto 1em;
		max-width: 36em;
	}

	dt {
		font-weight: bold;
		color: var(--color-theme);
	}

	dd {
		margin: 0;
	}
</style>

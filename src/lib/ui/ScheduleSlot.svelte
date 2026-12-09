<script lang="ts">
	import { CAMPUS_META, type ScheduleEvent } from '#data/schedule.ts';
	import RiBuilding2Line from '~icons/ri/building-2-line';
	import RiTimeLine from '~icons/ri/time-line';

	interface Props {
		event: ScheduleEvent;
	}

	let { event }: Props = $props();

	let location = $derived(event.location?.trim() ?? '');
	let meta = $derived(CAMPUS_META[location]);
	let color = $derived(meta?.color ?? 'n');
	let placeLabel = $derived(meta ? `${location}（${meta.place}）` : location || '場所未定');
	let timeLabel = $derived.by(() => {
		if (event.isAllDay) return '終日';
		if (event.startTime && event.endTime) return `${event.startTime}–${event.endTime}`;
		if (event.startTime) return event.startTime;
		return '時間未定';
	});

	function scrollToPlace(e: MouseEvent, anchorId: string) {
		const target = document.getElementById(anchorId);
		if (!target) return;
		e.preventDefault();
		target.scrollIntoView({ behavior: 'smooth', block: 'start' });
		const photo = target.querySelector('.photo');
		if (photo instanceof HTMLAnchorElement) photo.focus();
	}
</script>

<div class="slot" data-color={color}>
	<h3>{event.title}</h3>

	<RiBuilding2Line height="1em" />
	{#if meta}
		<a
			href={`#${meta.anchorId}`}
			title="活動場所"
			class="text"
			onclick={(e) => scrollToPlace(e, meta.anchorId)}
		>
			{placeLabel}
		</a>
	{:else}
		<span>{placeLabel}</span>
	{/if}

	<RiTimeLine height="1em" />
	<span>{timeLabel}</span>
</div>

<style>
	.slot[data-color='b'] {
		--color-bg: #75a8ce;
		--color-bg-trans: #75a8ce33;
	}

	.slot[data-color='r'] {
		--color-bg: #c74f4f;
		--color-bg-trans: #c74f4f33;
	}

	.slot[data-color='n'] {
		--color-bg: #7a869a;
		--color-bg-trans: #7a869a26;
	}

	.slot {
		border-left: 3px solid var(--color-bg);
		background: var(--color-bg-trans);
		padding: 0.35em 0.5em;
		border-top-right-radius: 0.25em;
		border-bottom-right-radius: 0.25em;

		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0.25em;

		box-sizing: border-box;
	}

	h3 {
		grid-column: 1 / -1;
		margin: 0;
		font-size: 1em;
	}

	@media (max-width: 512px) {
		.slot {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
		}

		.slot :global(svg) {
			display: none;
		}
	}
</style>

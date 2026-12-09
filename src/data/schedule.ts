export const SCHEDULE_API_URL =
	'https://script.google.com/macros/s/AKfycbxePSmCAQ1ORR3369i95L-Bz5FlshZbj-3nSdSJ5xtWSrRWnBDLaSyqEidUtTxZLZOs/exec';

export type ScheduleEvent = {
	date: string;
	dayOfWeek: string;
	title: string;
	location: string;
	startTime: string | null;
	endTime: string | null;
	isAllDay: boolean;
};

export type WeeklySchedule = {
	range: {
		start: string;
		end: string;
	};
	events: ScheduleEvent[];
};

export type CampusMeta = {
	place: string;
	anchorId: string;
	color: 'r' | 'b';
};

export const CAMPUS_META: Record<string, CampusMeta> = {
	豊中: {
		place: 'サイエンススタジオB',
		anchorId: 'tynkb',
		color: 'b'
	},
	箕面: {
		place: '外520講義室',
		anchorId: 'minoh',
		color: 'r'
	}
};

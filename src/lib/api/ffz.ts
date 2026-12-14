import BaseApi from './base';

import { ProviderEmote } from '@/types/providers';

type FfzEmote = {
	id: number;
	name: string;
	modifier?: boolean;
	owner?: { name: string; display_name: string } | null;
	urls: Record<string, string>;
	animated?: Record<string, string> | null;
};

type FfzSet = {
	id: number;
	title: string;
	emoticons: FfzEmote[];
};

type FfzRoom = {
	room: { set: number };
	sets: Record<string, FfzSet>;
};

type FfzGlobal = {
	default_sets: number[];
	sets: Record<string, FfzSet>;
};

class Ffz extends BaseApi {
	constructor() {
		super('https://api.frankerfacez.com/v1/');
	}

	async getChannel(twitchId: string): Promise<ProviderEmote[]> {
		const room = await this.fetch<FfzRoom>(`room/id/${twitchId}`);

		if (!room) return [];

		return Object.values(room.sets).flatMap((set) =>
			set.emoticons.map((emote) =>
				normalize(emote, set.id === room.room.set ? undefined : set.title)
			)
		);
	}

	async getGlobal(): Promise<ProviderEmote[]> {
		const global = await this.fetch<FfzGlobal>('set/global');

		if (!global) return [];

		return global.default_sets.flatMap(
			(id) => global.sets[id]?.emoticons.map((emote) => normalize(emote)) ?? []
		);
	}
}

function normalize(emote: FfzEmote, group?: string): ProviderEmote {
	const source = emote.animated ?? emote.urls;
	const images = Object.keys(source)
		.sort((a, b) => Number(a) - Number(b))
		.map((size) => (emote.animated ? `${source[size]}.webp` : source[size]));

	return {
		id: String(emote.id),
		name: emote.name,
		provider: 'ffz',
		image: images[images.length - 1],
		images,
		animated: Boolean(emote.animated),
		zeroWidth: Boolean(emote.modifier),
		owner: emote.owner
			? { name: emote.owner.display_name || emote.owner.name, login: emote.owner.name }
			: undefined,
		link: `https://www.frankerfacez.com/emoticon/${emote.id}`,
		group
	};
}

const ffz = new Ffz();

export default ffz;

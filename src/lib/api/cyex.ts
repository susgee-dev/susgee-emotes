import BaseApi from './base';

import { ProviderEmote, SetChannel } from '@/types/providers';

type CyexSetEmote = {
	name: string;
	zero_width: boolean;
	emote: {
		id: string;
		name: string;
		animated: boolean;
		host: string;
		owner: { id: string; display_name: string } | null;
	};
};

type CyexSet = {
	id: string;
	name: string;
	kind: string;
	capacity: number;
	slots_used: number;
	emotes: CyexSetEmote[];
};

type CyexChannel = {
	account: { id: string; display_name: string };
	active_set_id: string | null;
};

type CyexPage = {
	items: CyexSetEmote[];
	next: string | null;
};

class Cyex extends BaseApi {
	constructor() {
		super('https://api.cyex.tv/v1/');
	}

	async getChannel(twitchId: string): Promise<SetChannel | null> {
		const channel = await this.fetch<CyexChannel>(`channels/twitch/${twitchId}`);

		if (!channel) return null;

		const setId = channel.active_set_id;

		if (!setId) {
			return { userId: channel.account.id, activeSetId: null, sets: [], emotes: [] };
		}

		const [set, emotes] = await Promise.all([
			this.fetch<CyexSet>(`sets/${setId}`),
			this.getSet(setId)
		]);

		return {
			userId: channel.account.id,
			activeSetId: setId,
			sets: set
				? [
						{
							id: set.id,
							name: set.name,
							count: emotes?.length ?? set.slots_used,
							capacity: set.capacity > 10000 ? 0 : set.capacity,
							active: true,
							personal: set.kind === 'personal'
						}
					]
				: [],
			emotes: emotes ?? []
		};
	}

	async getSet(setId: string): Promise<ProviderEmote[] | null> {
		const emotes: ProviderEmote[] = [];
		let after: string | null = null;

		do {
			const query: string = after ? `&after=${encodeURIComponent(after)}` : '';
			const page: CyexPage | null = await this.fetch<CyexPage>(
				`sets/${setId}/emotes?per_page=200${query}`
			);

			if (!page) return emotes.length > 0 ? emotes : null;

			emotes.push(...page.items.map(normalize));
			after = page.next;
		} while (after);

		return emotes;
	}

	async getGlobal(): Promise<ProviderEmote[]> {
		const set = await this.fetch<CyexSet>('sets/global');

		return (set?.emotes ?? []).map(normalize);
	}
}

function normalize(entry: CyexSetEmote): ProviderEmote {
	const images = ['1x', '2x', '3x', '4x'].map((size) => `${entry.emote.host}/${size}.webp`);
	const owner = entry.emote.owner;

	return {
		id: entry.emote.id,
		name: entry.name,
		provider: 'cyex',
		image: images[2],
		images,
		animated: entry.emote.animated,
		zeroWidth: entry.zero_width,
		originalName: entry.emote.name !== entry.name ? entry.emote.name : undefined,
		owner: owner ? { name: owner.display_name } : undefined,
		link: `https://cyex.tv/emotes/${entry.emote.id}`
	};
}

const cyex = new Cyex();

export default cyex;

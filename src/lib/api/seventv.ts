import BaseApi from './base';

import { EmoteSetSummary, ProviderEmote, SevenTvChannel } from '@/types/providers';

type StvFile = { name: string; format: string; width: number; height: number };

type StvActiveEmote = {
	id: string;
	name: string;
	flags: number;
	data: {
		id: string;
		name: string;
		flags: number;
		animated: boolean;
		owner?: { username: string; display_name: string } | null;
		host: { url: string; files: StvFile[] };
	} | null;
};

type StvEmoteSet = {
	id: string;
	name: string;
	emotes?: StvActiveEmote[];
};

type StvConnection = {
	emote_set_id: string | null;
	emote_set: StvEmoteSet | null;
	user: { id: string } | null;
};

type StvGqlSets = {
	data?: {
		users?: {
			userByConnection: {
				id: string;
				style: { activeEmoteSetId: string | null };
				ownedEmoteSets: {
					id: string;
					name: string;
					capacity: number;
					kind: string;
					emotes: { totalCount: number };
				}[];
			} | null;
		};
	};
};

const ZERO_WIDTH_ACTIVE = 1;
const ZERO_WIDTH_EMOTE = 256;

class SevenTv extends BaseApi {
	constructor() {
		super('https://7tv.io/');
	}

	async getChannel(twitchId: string): Promise<SevenTvChannel | null> {
		const [connection, sets] = await Promise.all([
			this.fetch<StvConnection>(`v3/users/twitch/${twitchId}`),
			this.getOwnedSets(twitchId)
		]);

		if (!connection?.user) return null;

		const activeSetId = connection.emote_set_id ?? sets?.activeSetId ?? null;
		const summaries = (sets?.sets ?? []).map((set) => ({ ...set, active: set.id === activeSetId }));

		if (activeSetId && connection.emote_set && !summaries.some((set) => set.id === activeSetId)) {
			summaries.unshift({
				id: activeSetId,
				name: connection.emote_set.name,
				count: connection.emote_set.emotes?.length ?? 0,
				capacity: 0,
				active: true,
				personal: false
			});
		}

		summaries.sort((a, b) => Number(b.active) - Number(a.active));

		return {
			userId: connection.user.id,
			activeSetId,
			sets: summaries,
			emotes: (connection.emote_set?.emotes ?? []).map(normalize).filter(Boolean) as ProviderEmote[]
		};
	}

	async getSet(setId: string): Promise<ProviderEmote[] | null> {
		const set = await this.fetch<StvEmoteSet>(`v3/emote-sets/${setId}`);

		if (!set) return null;

		return (set.emotes ?? []).map(normalize).filter(Boolean) as ProviderEmote[];
	}

	async getGlobal(): Promise<ProviderEmote[] | null> {
		return this.getSet('global');
	}

	private async getOwnedSets(
		twitchId: string
	): Promise<{ activeSetId: string | null; sets: EmoteSetSummary[] } | null> {
		const query = `{ users { userByConnection(platform: TWITCH, platformId: "${twitchId}") { id style { activeEmoteSetId } ownedEmoteSets { id name capacity kind emotes(perPage: 1) { totalCount } } } } }`;

		const response = await this.fetch<StvGqlSets>('v4/gql', {
			method: 'POST',
			body: JSON.stringify({ query })
		});
		const user = response?.data?.users?.userByConnection;

		if (!user) return null;

		return {
			activeSetId: user.style.activeEmoteSetId,
			sets: user.ownedEmoteSets.map((set) => ({
				id: set.id,
				name: set.name,
				count: set.emotes.totalCount,
				capacity: set.capacity,
				active: false,
				personal: set.kind === 'PERSONAL'
			}))
		};
	}
}

function normalize(emote: StvActiveEmote): ProviderEmote | null {
	const data = emote.data;

	if (!data) return null;

	const base = `https:${data.host.url}`;
	const webp = data.host.files.filter((file) => file.format === 'WEBP').map((file) => file.name);
	const images = (webp.length ? webp : ['1x.webp', '2x.webp', '3x.webp', '4x.webp']).map(
		(name) => `${base}/${name}`
	);

	return {
		id: emote.id,
		name: emote.name,
		provider: '7tv',
		image: images[Math.min(2, images.length - 1)],
		images,
		animated: data.animated,
		zeroWidth: (emote.flags & ZERO_WIDTH_ACTIVE) !== 0 || (data.flags & ZERO_WIDTH_EMOTE) !== 0,
		originalName: data.name !== emote.name ? data.name : undefined,
		owner: data.owner
			? { name: data.owner.display_name || data.owner.username, login: data.owner.username }
			: undefined,
		link: `https://7tv.app/emotes/${emote.id}`
	};
}

const seventv = new SevenTv();

export default seventv;

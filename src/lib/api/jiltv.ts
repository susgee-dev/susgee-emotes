import BaseApi from './base';

import logger from '@/lib/logger';
import { EmoteSetSummary, ProviderEmote, SetChannel } from '@/types/providers';

type JilEntry = {
	id: string;
	name: string;
	originalName: string | null;
	animated: boolean;
	zeroWidth: boolean;
	host: string;
	emote: {
		owner: { username: string; displayName: string } | null;
		importedFrom: { owner: string | null } | null;
	} | null;
};

type JilSetSummary = {
	id: string;
	name: string;
	kind: 'USER' | 'CHANNEL' | 'GLOBAL' | 'PERSONAL';
	capacity: number;
	emoteCount: number;
};

type JilSet = JilSetSummary & { emotes: JilEntry[] };

type JilResponse<T> = { data?: T | null; errors?: { message: string }[] };

const ENTRY_FIELDS = `id name originalName animated zeroWidth host emote { owner { username displayName } importedFrom { owner } }`;
const SET_FIELDS = `id name kind capacity emoteCount`;

class JilTv extends BaseApi {
	constructor() {
		super('https://api.jiltv.app/v1/graphql');
	}

	async getChannel(twitchId: string): Promise<SetChannel | null> {
		const data = await this.query<{
			channelByPlatform: {
				id: string;
				activeSet: JilSet | null;
				owner: { emoteSets: JilSetSummary[] };
			} | null;
		}>(
			`query ($id: String!) { channelByPlatform(platform: TWITCH, platformId: $id) { id activeSet { ${SET_FIELDS} emotes { ${ENTRY_FIELDS} } } owner { emoteSets { ${SET_FIELDS} } } } }`,
			{ id: twitchId }
		);
		const channel = data?.channelByPlatform;

		if (!channel) return null;

		const active = channel.activeSet;
		const sets = channel.owner.emoteSets.map((set) => summarize(set, set.id === active?.id));

		// The active set can belong to someone else (an editor), so it is not always among the owner's sets
		if (active && !sets.some((set) => set.id === active.id)) {
			sets.unshift(summarize(active, true));
		}

		sets.sort((a, b) => Number(b.active) - Number(a.active));

		return {
			userId: channel.id,
			activeSetId: active?.id ?? null,
			sets,
			emotes: (active?.emotes ?? []).map(normalize)
		};
	}

	async getSet(setId: string): Promise<ProviderEmote[] | null> {
		const data = await this.query<{ emoteSet: JilSet | null }>(
			`query ($id: ID!) { emoteSet(id: $id) { ${SET_FIELDS} emotes { ${ENTRY_FIELDS} } } }`,
			{ id: setId }
		);

		if (!data?.emoteSet) return null;

		return data.emoteSet.emotes.map(normalize);
	}

	async getGlobal(): Promise<ProviderEmote[]> {
		const data = await this.query<{ globalEmoteSets: JilSet[] }>(
			`{ globalEmoteSets { ${SET_FIELDS} emotes { ${ENTRY_FIELDS} } } }`
		);

		return (data?.globalEmoteSets ?? []).flatMap((set) => set.emotes.map(normalize));
	}

	private async query<T>(query: string, variables?: Record<string, string>): Promise<T | null> {
		const response = await this.fetch<JilResponse<T>>('', {
			method: 'POST',
			body: JSON.stringify({ query, variables })
		});

		if (response?.errors?.length) {
			logger.error(
				`JilTV GraphQL error: ${response.errors.map((error) => error.message).join('; ')}`
			);
		}

		return response?.data ?? null;
	}
}

function summarize(set: JilSetSummary, active: boolean): EmoteSetSummary {
	return {
		id: set.id,
		name: set.name,
		count: set.emoteCount,
		capacity: set.capacity,
		active,
		personal: set.kind === 'PERSONAL'
	};
}

function normalize(entry: JilEntry): ProviderEmote {
	const images = ['1x', '2x', '3x', '4x'].map((size) => `${entry.host}/${size}.webp`);
	const owner = entry.emote?.owner;
	// Most emotes are mass-imported from 7TV, so the JilTV owner is just the importer
	const author = entry.emote?.importedFrom?.owner;

	return {
		id: entry.id,
		name: entry.name,
		provider: 'jiltv',
		image: images[2],
		images,
		animated: entry.animated,
		zeroWidth: entry.zeroWidth,
		originalName:
			entry.originalName && entry.originalName !== entry.name ? entry.originalName : undefined,
		owner: author
			? { name: author }
			: owner
				? { name: owner.displayName || owner.username, login: owner.username }
				: undefined,
		link: `https://jiltv.app/emotes/${entry.id}`
	};
}

const jiltv = new JilTv();

export default jiltv;

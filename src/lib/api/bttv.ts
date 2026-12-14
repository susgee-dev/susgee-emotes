import BaseApi from './base';

import { ProviderEmote } from '@/types/providers';

type BttvEmote = {
	id: string;
	code: string;
	animated: boolean;
	user?: { name: string; displayName: string };
};

type BttvUser = {
	channelEmotes: BttvEmote[];
	sharedEmotes: BttvEmote[];
};

const ZERO_WIDTH = new Set([
	'SoSnowy',
	'IceCold',
	'SantaHat',
	'TopHat',
	'ReinDeer',
	'CandyCane',
	'cvMask',
	'cvHazmat'
]);

class Bttv extends BaseApi {
	constructor() {
		super('https://api.betterttv.net/3/cached/');
	}

	async getChannel(twitchId: string): Promise<ProviderEmote[]> {
		const user = await this.fetch<BttvUser>(`users/twitch/${twitchId}`);

		if (!user) return [];

		return [
			...user.channelEmotes.map((emote) => normalize(emote, 'Channel')),
			...user.sharedEmotes.map((emote) => normalize(emote, 'Shared'))
		];
	}

	async getGlobal(): Promise<ProviderEmote[]> {
		const emotes = await this.fetch<BttvEmote[]>('emotes/global');

		return (emotes ?? []).map((emote) => normalize(emote));
	}
}

function normalize(emote: BttvEmote, group?: string): ProviderEmote {
	const images = ['1x', '2x', '3x'].map(
		(size) => `https://cdn.betterttv.net/emote/${emote.id}/${size}.webp`
	);

	return {
		id: emote.id,
		name: emote.code,
		provider: 'bttv',
		image: images[2],
		images,
		animated: emote.animated,
		zeroWidth: ZERO_WIDTH.has(emote.code),
		owner: emote.user
			? { name: emote.user.displayName || emote.user.name, login: emote.user.name }
			: undefined,
		link: `https://betterttv.com/emotes/${emote.id}`,
		group
	};
}

const bttv = new Bttv();

export default bttv;

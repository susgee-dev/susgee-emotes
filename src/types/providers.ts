export type Provider = 'twitch' | '7tv' | 'bttv' | 'ffz' | 'jiltv' | 'cyex';

export type EmoteOwnerRef = {
	name: string;
	login?: string;
};

export type ProviderEmote = {
	id: string;
	name: string;
	provider: Provider;
	image: string;
	images: string[];
	animated: boolean;
	zeroWidth: boolean;
	originalName?: string;
	owner?: EmoteOwnerRef;
	link?: string;
	group?: string;
};

export type EmoteSetSummary = {
	id: string;
	name: string;
	count: number;
	capacity: number;
	active: boolean;
	personal: boolean;
};

// A provider channel with selectable emote sets (7TV, JilTV, cyex)
export type SetChannel = {
	userId: string;
	activeSetId: string | null;
	sets: EmoteSetSummary[];
	emotes: ProviderEmote[];
};

export type UsageStat = [count: number, lastUsed: string];

export type UsageMap = Record<string, UsageStat>;

export type TopEmote = {
	key: string;
	provider: Provider;
	id: string;
	name: string;
	image: string;
	count: number;
};

export type ChannelUsage = {
	available: boolean;
	total: number;
	top: TopEmote[];
	counts: UsageMap;
};

export type ThirdPartyChannel = {
	seventv: SetChannel | null;
	bttv: ProviderEmote[];
	ffz: ProviderEmote[];
	jiltv: SetChannel | null;
	cyex: SetChannel | null;
};

export type ThirdPartyGlobals = {
	seventv: ProviderEmote[];
	bttv: ProviderEmote[];
	ffz: ProviderEmote[];
	jiltv: ProviderEmote[];
	cyex: ProviderEmote[];
};

export function usageKey(provider: Provider, id: string): string {
	return `${provider}:${id}`;
}

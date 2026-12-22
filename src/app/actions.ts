'use server';

import bttv from '@/lib/api/bttv';
import cyex from '@/lib/api/cyex';
import ffz from '@/lib/api/ffz';
import helix from '@/lib/api/helix';
import jiltv from '@/lib/api/jiltv';
import seventv from '@/lib/api/seventv';
import susgee, { UsageItem } from '@/lib/api/susgee';
import tla from '@/lib/api/tla';
import { getCache } from '@/lib/cache';
import { EmoteDetails, EmoteSet, User } from '@/types/api/tla';
import { ChannelData, GlobalData } from '@/types/emotes';
import {
	ChannelUsage,
	ProviderEmote,
	ThirdPartyChannel,
	ThirdPartyGlobals,
	TopEmote,
	UsageMap,
	UsageStat,
	usageKey
} from '@/types/providers';

const globalEmotesCache = getCache<GlobalData>('globalEmotes');

export async function fetchGlobalEmotes(): Promise<GlobalData> {
	const cachedData = globalEmotesCache.get();

	if (cachedData !== null) {
		return cachedData;
	}

	const [globalEmotes, hypeTrainEmotes] = await Promise.all([
		tla.getGlobalEmotes(),
		helix.getHypeTrainEmotes()
	]);

	if (globalEmotes) {
		globalEmotes.hypeTrain = hypeTrainEmotes || [];
	}

	const result = {
		emotes: {
			twitch: globalEmotes
		}
	};

	globalEmotesCache.set(result);

	return result;
}

export async function fetchChannelData(channelId: string): Promise<ChannelData> {
	const channelCache = getCache<ChannelData>(`channel:${channelId}`);

	const cachedData = channelCache.get();

	if (cachedData !== null) {
		return cachedData;
	}

	const [twitchEmotes, twitchBadges] = await Promise.all([
		tla.getChannelEmotes(channelId),
		tla.getChannelBadges(channelId)
	]);

	const result = {
		emotes: {
			twitch: twitchEmotes
		},
		badges: {
			twitch: twitchBadges
		}
	};

	channelCache.set(result);

	return result;
}

export async function getEmoteDetails(emoteId: string): Promise<EmoteDetails | null> {
	const emoteCache = getCache<EmoteDetails>(`emote:${emoteId}`);

	const cachedData = emoteCache.get();

	if (cachedData !== null) {
		return cachedData;
	}

	const emoteDetails = await tla.getEmoteDetails(emoteId);

	if (!emoteDetails) {
		return null;
	}

	const globalEmotes = await fetchGlobalEmotes();
	const globalEmoteIds = globalEmotes.emotes.twitch
		? Object.values(globalEmotes.emotes.twitch)
				.flat()
				.map((emote) => emote.id)
		: [];

	emoteDetails.isGlobal = globalEmoteIds.includes(emoteId);

	emoteCache.set(emoteDetails);

	return emoteDetails;
}

export async function getEmoteSetDetails(setId: string): Promise<EmoteSet | null> {
	const setCache = getCache<EmoteSet>(`emoteSet:${setId}`);

	const cachedData = setCache.get();

	if (cachedData !== null) {
		return cachedData;
	}

	const setDetails = await tla.getEmoteSet(setId);

	if (setDetails) {
		setCache.set(setDetails);
	}

	return setDetails;
}

export async function getUserData(username: string): Promise<User | null> {
	const userCache = getCache<User>(`user:${username}`);

	const cachedData = userCache.get();

	if (cachedData !== null) {
		return cachedData;
	}

	const userData = await tla.getUser(username);

	if (userData) {
		userCache.set(userData);
	}

	return userData;
}

const USAGE_TTL = 5 * 60 * 1000;
const THIRD_PARTY_TTL = 5 * 60 * 1000;

type UsageIndex = { total: number; top: TopEmote[]; counts: Map<string, UsageStat> };

function indexUsage(items: UsageItem[], total: number): UsageIndex {
	const counts = new Map<string, UsageStat>();

	for (const item of items) {
		counts.set(usageKey(item.platform, item.emoteId), [item.useCount, item.lastUsed]);
	}

	const top = items
		.filter((item) => item.emoteActive)
		.sort((a, b) => b.useCount - a.useCount)
		.slice(0, 12)
		.map((item) => ({
			key: usageKey(item.platform, item.emoteId),
			provider: item.platform,
			id: item.emoteId,
			name: item.emoteName,
			image: item.url,
			count: item.useCount
		}));

	return { total, top, counts };
}

function pickUsage(index: UsageIndex | null, keys: string[]): ChannelUsage {
	if (!index) return { available: false, total: 0, top: [], counts: {} };

	const counts: UsageMap = {};

	for (const key of [...keys, ...index.top.map((item) => item.key)]) {
		const stat = index.counts.get(key);

		if (stat) counts[key] = stat;
	}

	return { available: true, total: index.total, top: index.top, counts };
}

export async function fetchThirdPartyChannel(channelId: string): Promise<ThirdPartyChannel> {
	const cache = getCache<ThirdPartyChannel>(`thirdParty:${channelId}`, {
		expirationTime: THIRD_PARTY_TTL
	});
	const cached = cache.get();

	if (cached !== null) return cached;

	const [stv, bttvEmotes, ffzEmotes, jil, cyexChannel] = await Promise.all([
		seventv.getChannel(channelId).catch(() => null),
		bttv.getChannel(channelId).catch(() => []),
		ffz.getChannel(channelId).catch(() => []),
		jiltv.getChannel(channelId).catch(() => null),
		cyex.getChannel(channelId).catch(() => null)
	]);

	const result = { seventv: stv, bttv: bttvEmotes, ffz: ffzEmotes, jiltv: jil, cyex: cyexChannel };

	cache.set(result);

	return result;
}

export async function fetchSevenTvSet(setId: string): Promise<ProviderEmote[]> {
	if (!/^[0-9A-Z]{26}$/.test(setId)) return [];

	const cache = getCache<ProviderEmote[]>(`stvSet:${setId}`, { expirationTime: THIRD_PARTY_TTL });
	const cached = cache.get();

	if (cached !== null) return cached;

	const emotes = (await seventv.getSet(setId).catch(() => null)) ?? [];

	cache.set(emotes);

	return emotes;
}

export async function fetchJilTvSet(setId: string): Promise<ProviderEmote[]> {
	if (!/^[0-9A-Z]{26}$/.test(setId)) return [];

	const cache = getCache<ProviderEmote[]>(`jilSet:${setId}`, { expirationTime: THIRD_PARTY_TTL });
	const cached = cache.get();

	if (cached !== null) return cached;

	const emotes = (await jiltv.getSet(setId).catch(() => null)) ?? [];

	cache.set(emotes);

	return emotes;
}

export async function fetchCyexSet(setId: string): Promise<ProviderEmote[]> {
	if (!/^\d{1,20}$/.test(setId)) return [];

	const cache = getCache<ProviderEmote[]>(`cyexSet:${setId}`, { expirationTime: THIRD_PARTY_TTL });
	const cached = cache.get();

	if (cached !== null) return cached;

	const emotes = (await cyex.getSet(setId).catch(() => null)) ?? [];

	cache.set(emotes);

	return emotes;
}

export async function fetchThirdPartyGlobals(): Promise<ThirdPartyGlobals> {
	const cache = getCache<ThirdPartyGlobals>('thirdPartyGlobals', {
		expirationTime: THIRD_PARTY_TTL
	});
	const cached = cache.get();

	if (cached !== null) return cached;

	const [stv, bttvEmotes, ffzEmotes, jilEmotes, cyexEmotes] = await Promise.all([
		seventv.getGlobal().catch(() => null),
		bttv.getGlobal().catch(() => []),
		ffz.getGlobal().catch(() => []),
		jiltv.getGlobal().catch(() => []),
		cyex.getGlobal().catch(() => [])
	]);

	const result = {
		seventv: stv ?? [],
		bttv: bttvEmotes,
		ffz: ffzEmotes,
		jiltv: jilEmotes,
		cyex: cyexEmotes
	};

	cache.set(result);

	return result;
}

export async function fetchChannelUsage(channelId: string, keys: string[]): Promise<ChannelUsage> {
	const cache = getCache<{ index: UsageIndex | null }>(`usage:${channelId}`, {
		expirationTime: USAGE_TTL
	});
	let entry = cache.get();

	if (entry === null) {
		const response = await susgee.getChannelUsage(channelId).catch(() => null);

		entry = { index: response ? indexUsage(response.items, response.total) : null };
		cache.set(entry);
	}

	return pickUsage(entry.index, keys);
}

export async function fetchGlobalUsage(keys: string[]): Promise<ChannelUsage> {
	const cache = getCache<{ index: UsageIndex | null }>('usage:global', {
		expirationTime: USAGE_TTL
	});
	let entry = cache.get();

	if (entry === null) {
		const response = await susgee.getGlobalUsage().catch(() => null);

		entry = { index: response ? indexUsage(response.items, response.total) : null };
		cache.set(entry);
	}

	return pickUsage(entry.index, keys);
}
